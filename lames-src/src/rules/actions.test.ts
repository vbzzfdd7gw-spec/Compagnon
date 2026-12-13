import { describe, expect, it } from 'vitest';
import { areaCells, canUse, performAction, previewAction, slotLevelFor, validTargets } from './actions';
import { ACTIONS } from '../data/actions';
import { applyDamage, hasCondition, isDown } from './combat';
import { seededRng } from './dice';
import { arena, face, heroC, mon, sequence, unitNamed } from './testing';

describe('économie d’actions', () => {
  it('Attaque supplémentaire : deux attaques pour une action', () => {
    const s = arena([[heroC('guerrier', (h) => { h.level = 5; }), { x: 0, y: 0 }], [mon('ogre'), { x: 1, y: 0 }]]);
    const b = s.units[0];
    expect(b.attacksPerAction).toBe(2);
    expect(performAction(s, b.id, 'attack', { unitId: s.units[1].id }, seededRng(1))).not.toBeNull();
    expect(b.hasAction).toBe(false);
    expect(canUse(s, b, 'attack').ok).toBe(true);
    performAction(s, b.id, 'attack', { unitId: s.units[1].id }, seededRng(2));
    expect(canUse(s, b, 'attack').ok).toBe(false);
  });
  it('Fougue rend une action une fois par repos', () => {
    const s = arena([[heroC('guerrier', (h) => { h.level = 2; h.resources.actionSurge = 1; }), { x: 0, y: 0 }], [mon('ogre'), { x: 1, y: 0 }]]);
    const b = s.units[0];
    expect(canUse(s, b, 'actionSurge').ok).toBe(false);
    performAction(s, b.id, 'attack', { unitId: s.units[1].id }, seededRng(1));
    expect(performAction(s, b.id, 'actionSurge', {}, seededRng(1))).not.toBeNull();
    expect(b.hasAction).toBe(true);
    expect(canUse(s, b, 'actionSurge').ok).toBe(false);
  });
  it('Second souffle : action bonus, 1d10 + niveau', () => {
    const s = arena([[heroC('guerrier'), { x: 0, y: 0 }], [mon('ogre'), { x: 5, y: 0 }]]);
    const b = s.units[0];
    b.hp = 2;
    const out = performAction(s, b.id, 'secondWind', {}, sequence(face(5, 10)))!;
    expect(out.results[0].healed).toBe(6);
    expect(b.hasBonusAction).toBe(false);
    expect(canUse(s, b, 'secondWind').ok).toBe(false);
  });
  it('potion partagée : relève un allié à terre au contact', () => {
    const s = arena([[heroC('roublard'), { x: 0, y: 0 }], [heroC('magicien'), { x: 1, y: 0 }], [mon('gobelin'), { x: 6, y: 4 }]], undefined, { 'potion-soins': 1 });
    const al = unitNamed(s, 'Aldric');
    applyDamage(s, al, [{ amount: 7, type: 'tranchants' }], seededRng(1));
    expect(isDown(al)).toBe(true);
    performAction(s, s.units[0].id, 'potion', { unitId: al.id }, seededRng(1));
    expect(al.hp).toBeGreaterThan(0);
    expect(s.inventory['potion-soins']).toBe(0);
    expect(canUse(s, s.units[0], 'potion').ok).toBe(false);
  });
});

describe('sorts', () => {
  it('consomme le plus petit emplacement disponible', () => {
    const s = arena([[heroC('magicien'), { x: 0, y: 0 }], [mon('ogre'), { x: 5, y: 0 }]]);
    const al = s.units[0];
    expect(slotLevelFor(al, ACTIONS.magicMissile)).toBe(1);
    const out = performAction(s, al.id, 'magicMissile', { unitId: s.units[1].id }, sequence(face(3, 4)))!;
    expect(out.results[0].damage).toBe(12);
    expect(al.slots).toEqual([1]);
  });
  it('sans emplacement, le sort est indisponible ; les sorts mineurs restent', () => {
    const s = arena([[heroC('magicien'), { x: 0, y: 0 }], [mon('ogre'), { x: 5, y: 0 }]]);
    s.units[0].slots = [0];
    expect(canUse(s, s.units[0], 'magicMissile').ok).toBe(false);
    expect(canUse(s, s.units[0], 'fireBolt').ok).toBe(true);
  });
  it('les sorts mineurs doublent leurs dés au niveau 5', () => {
    const s = arena([[heroC('magicien', (h) => { h.level = 5; }), { x: 0, y: 0 }], [mon('ogre'), { x: 5, y: 0 }]]);
    const p = previewAction(s, s.units[0], 'fireBolt', { unitId: s.units[1].id });
    expect(p.targets[0].lines.join(' ')).toContain('2d10');
  });
  it('Mains brûlantes : un cône, sauvegarde de DEX pour moitié, alliés compris', () => {
    const s = arena([[heroC('magicien'), { x: 0, y: 2 }], [mon('gobelin'), { x: 2, y: 2 }], [mon('gobelin'), { x: 3, y: 2 }], [heroC('guerrier'), { x: 1, y: 2 }]]);
    const cells = areaCells(s, s.units[0], 'burningHands', { x: 3, y: 2 });
    expect(cells).toContainEqual({ x: 1, y: 2 });
    expect(cells).toContainEqual({ x: 3, y: 2 });
    expect(cells).not.toContainEqual({ x: 0, y: 0 });
    const out = performAction(s, s.units[0].id, 'burningHands', { pos: { x: 3, y: 2 } }, seededRng(4))!;
    expect(out.results.map((r) => r.targetId)).toContain(unitNamed(s, 'Brunhilde').id);
  });
  it('Sculpteur de sorts : les alliés sont épargnés', () => {
    const s = arena([[heroC('magicien', (h) => { h.level = 3; h.subclass = 'evocation'; }), { x: 0, y: 2 }], [mon('gobelin'), { x: 2, y: 2 }], [heroC('guerrier'), { x: 1, y: 2 }]]);
    const b = unitNamed(s, 'Brunhilde');
    const hp = b.hp;
    performAction(s, s.units[0].id, 'burningHands', { pos: { x: 2, y: 2 } }, seededRng(4));
    expect(b.hp).toBe(hp);
  });
  it('Sommeil endort les plus faibles d’abord, pas les morts-vivants', () => {
    const s = arena([[heroC('magicien'), { x: 0, y: 0 }], [mon('kobold'), { x: 5, y: 2 }], [mon('gobelin'), { x: 6, y: 2 }], [mon('squelette'), { x: 5, y: 3 }], [mon('ogre'), { x: 6, y: 3 }]]);
    // 5d8 = 5 × 4 = 20 PV : kobold (5) puis gobelin (7), le squelette est immunisé, l'ogre est trop robuste.
    performAction(s, s.units[0].id, 'sleep', { pos: { x: 5, y: 2 } }, sequence(face(4, 8)));
    expect(s.units.filter((u) => hasCondition(u, 'asleep')).map((u) => u.name)).toEqual(['Kobold', 'Gobelin']);
  });
  it('Immobilisation de personne : humanoïdes seulement, concentration', () => {
    const s = arena([[heroC('magicien', (h) => { h.level = 3; h.spells.push('holdPerson'); h.slotsLeft = [4, 2]; }), { x: 0, y: 0 }], [mon('orc'), { x: 4, y: 0 }], [mon('loup'), { x: 4, y: 2 }]]);
    const al = s.units[0];
    expect(validTargets(s, al, 'holdPerson').map((u) => u.name)).toEqual(['Orc']);
    performAction(s, al.id, 'holdPerson', { unitId: s.units[1].id }, sequence(face(1, 20)));
    expect(hasCondition(s.units[1], 'paralyzed')).toBe(true);
    expect(al.concentration).toBe('holdPerson');
    // Concentration perdue : l'état disparaît.
    applyDamage(s, al, [{ amount: 3, type: 'tranchants' }], sequence(face(1, 20)));
    expect(hasCondition(s.units[1], 'paralyzed')).toBe(false);
  });
  it('Bénédiction : jusqu’à trois alliés', () => {
    const s = arena([[heroC('clerc'), { x: 0, y: 0 }], [heroC('guerrier'), { x: 1, y: 0 }], [heroC('roublard'), { x: 2, y: 0 }], [heroC('magicien'), { x: 3, y: 0 }], [mon('ogre'), { x: 7, y: 4 }]]);
    performAction(s, s.units[0].id, 'bless', { unitId: s.units[1].id }, seededRng(1));
    expect(s.units.filter((u) => hasCondition(u, 'blessed'))).toHaveLength(3);
  });
  it('Renvoi des morts-vivants et Destruction au niveau 5', () => {
    const s = arena([[heroC('clerc', (h) => { h.level = 5; h.resources.channel = 1; }), { x: 0, y: 0 }], [mon('zombie'), { x: 2, y: 0 }], [mon('gobelin'), { x: 2, y: 1 }]]);
    performAction(s, s.units[0].id, 'turnUndead', {}, sequence(face(1, 20)));
    expect(s.units[1].dead).toBe(true);
    expect(s.units[2].dead).toBe(false);
  });
  it('Mot de guérison relève un allié à distance', () => {
    const s = arena([[heroC('clerc'), { x: 0, y: 0 }], [heroC('magicien'), { x: 6, y: 0 }], [mon('gobelin'), { x: 7, y: 4 }]]);
    const al = unitNamed(s, 'Aldric');
    applyDamage(s, al, [{ amount: 7, type: 'tranchants' }], seededRng(1));
    performAction(s, s.units[0].id, 'healingWord', { unitId: al.id }, seededRng(1));
    expect(al.hp).toBeGreaterThanOrEqual(4);
  });
  it('Esprits gardiens blessent les ennemis qui commencent leur tour dans l’aura', async () => {
    const { advanceTurn } = await import('./combat');
    const s = arena([[heroC('clerc', (h) => { h.level = 5; h.slotsLeft = [4, 3, 2]; }), { x: 0, y: 0 }], [mon('ogre'), { x: 2, y: 0 }]]);
    performAction(s, s.units[0].id, 'spiritGuardians', {}, seededRng(1));
    const ev = advanceTurn(s, seededRng(3));
    expect(ev.some((e) => e.type === 'aura')).toBe(true);
    expect(s.units[1].hp).toBeLessThan(59);
  });
  it('Se cacher demande un couvert', () => {
    const s = arena([[heroC('roublard', (h) => { h.level = 2; }), { x: 0, y: 0 }], [mon('gobelin'), { x: 6, y: 0 }]]);
    expect(canUse(s, s.units[0], 'hide').ok).toBe(false);
    const s2 = arena([[heroC('roublard', (h) => { h.level = 2; }), { x: 0, y: 0 }], [mon('gobelin'), { x: 6, y: 0 }]], ['.o......', '........']);
    expect(canUse(s2, s2.units[0], 'hide').ok).toBe(true);
  });
});
