import { describe, expect, it } from 'vitest';
import {
  activeUnit,
  advanceTurn,
  applyDamage,
  applyHeal,
  armorClassOf,
  attackPreview,
  createCombat,
  hasCondition,
  isDown,
  moveUnit,
  opportunityThreats,
  startCombat,
  weaponAttack,
} from './combat';
import { seededRng } from './dice';
import { arena, face, heroC, mon, sequence, unitNamed } from './testing';

describe('createCombat', () => {
  it('numérote les créatures de même nom et trie par initiative', () => {
    const s = createCombat(
      { title: 'T', map: ['....'], torches: [], combatants: [{ combatant: mon('gobelin'), pos: { x: 0, y: 0 } }, { combatant: mon('gobelin'), pos: { x: 1, y: 0 } }, { combatant: heroC('guerrier'), pos: { x: 3, y: 0 } }] },
      sequence(face(10, 20), face(12, 20), face(20, 20)),
    );
    expect(s.units.map((u) => u.name)).toEqual(['Gobelin 1', 'Gobelin 2', 'Brunhilde']);
    expect(s.order[0]).toBe(unitNamed(s, 'Brunhilde').id);
    expect(s.round).toBe(0);
    startCombat(s, seededRng(1));
    expect(s.round).toBe(1);
    expect(activeUnit(s).name).toBe('Brunhilde');
  });
});

describe('dégâts', () => {
  it('applique résistances, vulnérabilités et immunités', () => {
    const s = arena([[heroC('clerc'), { x: 0, y: 0 }], [mon('squelette'), { x: 1, y: 0 }]]);
    const sk = unitNamed(s, 'Squelette');
    expect(applyDamage(s, sk, [{ amount: 3, type: 'contondants' }], seededRng(1)).dealt).toBe(6);
    expect(applyDamage(s, sk, [{ amount: 5, type: 'poison' }], seededRng(1)).dealt).toBe(0);
    expect(sk.hp).toBe(7);
  });
  it('un héros à 0 PV tombe à terre, puis les dégâts donnent des échecs', () => {
    const s = arena([[mon('gobelin'), { x: 0, y: 0 }], [heroC('magicien'), { x: 1, y: 0 }], [heroC('guerrier'), { x: 4, y: 4 }]]);
    const al = unitNamed(s, 'Aldric');
    const r = applyDamage(s, al, [{ amount: 7, type: 'tranchants' }], seededRng(1));
    expect(r.downed).toBe(true);
    expect(isDown(al)).toBe(true);
    applyDamage(s, al, [{ amount: 1, type: 'tranchants' }], seededRng(1), true);
    expect(al.deathSaves.fail).toBe(2);
    applyDamage(s, al, [{ amount: 1, type: 'tranchants' }], seededRng(1));
    expect(al.dead).toBe(true);
  });
  it('des dégâts massifs tuent sur le coup', () => {
    const s = arena([[mon('ogre'), { x: 0, y: 0 }], [heroC('magicien'), { x: 1, y: 0 }], [heroC('guerrier'), { x: 4, y: 4 }]]);
    const al = unitNamed(s, 'Aldric');
    applyDamage(s, al, [{ amount: 15, type: 'contondants' }], seededRng(1));
    expect(al.dead).toBe(true);
  });
  it('les soins relèvent un héros à terre', () => {
    const s = arena([[heroC('clerc'), { x: 0, y: 0 }], [heroC('magicien'), { x: 1, y: 0 }], [mon('gobelin'), { x: 6, y: 4 }]]);
    const al = unitNamed(s, 'Aldric');
    applyDamage(s, al, [{ amount: 7, type: 'tranchants' }], seededRng(1));
    expect(applyHeal(s, al, 4)).toBe(4);
    expect(al.hp).toBe(4);
    expect(isDown(al)).toBe(false);
  });
  it('robustesse des morts-vivants : le zombie peut rester à 1 PV', () => {
    const s = arena([[heroC('guerrier'), { x: 0, y: 0 }], [mon('zombie'), { x: 1, y: 0 }]]);
    const z = unitNamed(s, 'Zombie');
    z.hp = 5;
    applyDamage(s, z, [{ amount: 6, type: 'tranchants' }], sequence(face(20, 20)));
    expect(z.hp).toBe(1);
    applyDamage(s, z, [{ amount: 5, type: 'radiants' }], sequence(face(20, 20)));
    expect(z.dead).toBe(true);
  });
  it('la défaite survient quand tous les héros sont à terre', () => {
    const s = arena([[mon('gobelin'), { x: 0, y: 0 }], [heroC('magicien'), { x: 1, y: 0 }]]);
    applyDamage(s, unitNamed(s, 'Aldric'), [{ amount: 7, type: 'tranchants' }], seededRng(1));
    expect(s.status).toBe('defeat');
  });
});

describe('attaques', () => {
  it('Duel : +2 dégâts à une main ; 20 naturel double les dés', () => {
    const s = arena([[heroC('guerrier'), { x: 0, y: 0 }], [mon('ogre'), { x: 1, y: 0 }]]);
    const b = unitNamed(s, 'Brunhilde');
    const o = unitNamed(s, 'Ogre');
    // d20 = 20, puis 2d8 = 8 + 8, +3 FOR +2 Duel.
    const out = weaponAttack(s, b, o, b.weapons[0], sequence(face(20, 20), face(8, 8), face(8, 8)));
    expect(out.results[0].critical).toBe(true);
    expect(out.results[0].damage).toBe(21);
  });
  it('attaque sournoise avec un allié au contact de la cible', () => {
    const s = arena([[heroC('roublard'), { x: 0, y: 0 }], [mon('ogre'), { x: 1, y: 0 }], [heroC('guerrier'), { x: 1, y: 1 }]]);
    const v = unitNamed(s, 'Vesper');
    const out = weaponAttack(s, v, unitNamed(s, 'Ogre'), v.weapons[0], sequence(face(15, 20), face(4, 8), face(6, 6)));
    // rapière 4 + DEX 3 + sournoise 6
    expect(out.results[0].damage).toBe(13);
    expect(v.sneakUsed).toBe(true);
  });
  it('tactique de groupe : avantage avec un allié au contact', () => {
    const s = arena([[mon('loup'), { x: 0, y: 1 }], [mon('loup'), { x: 2, y: 2 }], [heroC('guerrier'), { x: 1, y: 1 }]]);
    const [w1] = s.units;
    const p = attackPreview(s, w1, unitNamed(s, 'Brunhilde'), 'melee');
    expect(p.advantages).toContain('tactique de groupe');
  });
  it('tir : désavantage au contact, à couvert et à longue portée', () => {
    const map = ['...............................', '...............o...............'];
    const s = arena([[mon('gobelin-archer'), { x: 0, y: 1 }], [heroC('guerrier'), { x: 16, y: 1 }], [mon('gobelin'), { x: 0, y: 0 }]], [map[0].padEnd(31, '.'), map[1]]);
    const p = attackPreview(s, s.units[0], unitNamed(s, 'Brunhilde'), 'ranged', { x: 0, y: 1 }, { weapon: s.units[0].weapons[0] });
    expect(p.disadvantages).toEqual(['cible à couvert']);
  });
  it('Bouclier : le magicien transforme un coup en raté', () => {
    const s = arena([[mon('gobelin'), { x: 0, y: 0 }], [heroC('magicien'), { x: 1, y: 0 }]]);
    const al = unitNamed(s, 'Aldric');
    const out = weaponAttack(s, s.units[0], al, s.units[0].weapons[0], sequence(face(10, 20)));
    expect(out.results[0].hit).toBe(false);
    expect(al.slots[0]).toBe(1);
    expect(armorClassOf(al)).toBe(17);
  });
  it('cible endormie : avantage, et critique au contact', () => {
    const s = arena([[heroC('guerrier'), { x: 0, y: 0 }], [mon('ogre'), { x: 1, y: 0 }]]);
    const o = unitNamed(s, 'Ogre');
    o.conditions.push({ id: 'asleep' });
    const out = weaponAttack(s, s.units[0], o, s.units[0].weapons[0], sequence(face(12, 20), face(10, 20), face(1, 8)));
    expect(out.results[0].critical).toBe(true);
    expect(hasCondition(o, 'asleep')).toBe(false);
  });
});

describe('déplacement', () => {
  it('quitter le contact provoque une attaque d’opportunité', () => {
    const s = arena([[heroC('magicien'), { x: 1, y: 1 }], [mon('gobelin'), { x: 2, y: 1 }]]);
    const al = s.units[0];
    expect(opportunityThreats(s, al, [{ x: 0, y: 1 }])).toHaveLength(1);
    const ev = moveUnit(s, al.id, { x: 0, y: 1 }, sequence(face(1, 20)))!;
    expect(ev[0].type).toBe('opportunity');
  });
  it('Mobile : pas d’attaque d’opportunité de la créature attaquée', () => {
    const s = arena([[heroC('roublard', (h) => h.feats.push('mobile')), { x: 1, y: 1 }], [mon('gobelin'), { x: 2, y: 1 }]]);
    const v = s.units[0];
    v.meleeTargets.push(s.units[1].id);
    expect(opportunityThreats(s, v, [{ x: 0, y: 1 }])).toHaveLength(0);
  });
});

describe('tours', () => {
  it('jets contre la mort au début du tour du héros à terre', () => {
    const s = arena([[heroC('magicien'), { x: 0, y: 0 }], [heroC('guerrier'), { x: 3, y: 3 }], [mon('gobelin'), { x: 7, y: 4 }]]);
    const al = s.units[0];
    applyDamage(s, al, [{ amount: 7, type: 'tranchants' }], seededRng(1));
    s.turnIndex = 2; // gobelin
    const ev = advanceTurn(s, sequence(face(20, 20)));
    expect(ev[0]).toMatchObject({ type: 'deathSave', result: 'revive' });
    expect(al.hp).toBe(1);
    expect(activeUnit(s)).toBe(al);
  });
  it('une créature à terre se relève avec la moitié de son déplacement', () => {
    const s = arena([[heroC('guerrier'), { x: 0, y: 0 }], [mon('gobelin'), { x: 6, y: 4 }]]);
    s.units[1].conditions.push({ id: 'prone' });
    advanceTurn(s, seededRng(2));
    expect(s.units[1].movementLeft).toBe(3);
  });
  it('les états expirent au début du tour de leur source', () => {
    const s = arena([[heroC('guerrier'), { x: 0, y: 0 }], [mon('gobelin'), { x: 6, y: 4 }]]);
    s.units[1].conditions.push({ id: 'slowed', sourceId: s.units[0].id, expires: { unitId: s.units[0].id, at: 'start', turns: 1 } });
    advanceTurn(s, seededRng(2));
    expect(s.units[1].movementLeft).toBe(4);
    advanceTurn(s, seededRng(2));
    expect(hasCondition(s.units[1], 'slowed')).toBe(false);
  });
});
