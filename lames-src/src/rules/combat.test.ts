import { describe, expect, it } from 'vitest';
import {
  activeUnit,
  attackPreview,
  canAttack,
  createCombat,
  dash,
  disengage,
  endTurn,
  getUnit,
  moveUnit,
  opportunityThreats,
  performAttack,
  useSecondWind,
  type CombatState,
} from './combat';
import { autoplay, nextAiStep } from './ai';
import { seededRng, type Rng } from './dice';
import { face, sequence } from './testing';
import { PROTOTYPE_ENCOUNTER } from '../data/encounters';
import { GOBLIN, GOBLIN_ARCHER, WARRIOR } from '../data/creatures';
import type { Encounter } from '../data/types';

/** Initiative fixée : le héros (d20 = 20) joue avant les gobelins (d20 = 1). */
const heroFirst = (): Rng => sequence(face(20, 20), face(1, 20), face(1, 20));

function encounter(map: string[], placements: Encounter['placements']): Encounter {
  return { id: 'test', title: 'Test', map, torches: [], placements };
}

const small = encounter(['.....', '.....', '.....'], [
  { template: WARRIOR, pos: { x: 0, y: 1 } },
  { template: GOBLIN, pos: { x: 1, y: 1 }, name: 'Gobelin 1' },
  { template: GOBLIN, pos: { x: 4, y: 1 }, name: 'Gobelin 2' },
]);

/** Passe les tours jusqu'à celui de l'unité `id`. */
function turnOf(s: CombatState, id: string): void {
  for (let i = 0; i < 10 && activeUnit(s).id !== id; i++) endTurn(s);
}

describe('createCombat', () => {
  it('place les unités et suit l’initiative', () => {
    const s = createCombat(PROTOTYPE_ENCOUNTER, heroFirst());
    expect(s.units).toHaveLength(3);
    expect(activeUnit(s).name).toBe('Brunhilde');
    expect(s.map.width).toBe(16);
    expect(s.map.height).toBe(12);
    expect(s.log[0]).toMatch(/^Initiative : Brunhilde 21/);
  });
  it('les gobelins peuvent jouer en premier', () => {
    const s = createCombat(PROTOTYPE_ENCOUNTER, sequence(face(1, 20), face(20, 20), face(10, 20)));
    expect(activeUnit(s).name).toBe('Gobelin');
    expect(s.order.map((id) => getUnit(s, id).name)).toEqual(['Gobelin', 'Gobelin archer', 'Brunhilde']);
  });
  it('numérote les créatures de même nom', () => {
    const s = createCombat(encounter(['....'], [
      { template: GOBLIN, pos: { x: 0, y: 0 } },
      { template: GOBLIN, pos: { x: 1, y: 0 } },
    ]), seededRng(1));
    expect(s.units.map((u) => u.name)).toEqual(['Gobelin 1', 'Gobelin 2']);
  });
});

describe('moveUnit', () => {
  it('déduit le déplacement et refuse d’aller trop loin', () => {
    const s = createCombat(small, heroFirst());
    const hero = activeUnit(s);
    expect(moveUnit(s, hero.id, { x: 0, y: 2 }, seededRng(1))).not.toBeNull();
    expect(hero.movementLeft).toBe(5);
  });
  it('refuse de déplacer une unité qui n’est pas active', () => {
    const s = createCombat(small, heroFirst());
    expect(moveUnit(s, 'gobelin-1', { x: 2, y: 0 }, seededRng(1))).toBeNull();
  });
  it('ne permet pas de s’arrêter sur une case occupée', () => {
    const s = createCombat(small, heroFirst());
    expect(moveUnit(s, activeUnit(s).id, { x: 1, y: 1 }, seededRng(1))).toBeNull();
  });
  it('le terrain difficile coûte double', () => {
    const s = createCombat(encounter(['.~...'], [{ template: WARRIOR, pos: { x: 0, y: 0 } }, { template: GOBLIN, pos: { x: 4, y: 0 } }]), heroFirst());
    moveUnit(s, 'guerrier-1', { x: 2, y: 0 }, seededRng(1));
    expect(activeUnit(s).movementLeft).toBe(3);
  });
});

describe('attaque d’opportunité', () => {
  it('se déplacer en restant au contact ne provoque rien', () => {
    const s = createCombat(small, heroFirst());
    const hero = activeUnit(s);
    // De (0,1) à (0,2) : on reste au contact du gobelin en (1,1).
    expect(opportunityThreats(s, hero, [{ x: 0, y: 2 }])).toEqual([]);
    const events = moveUnit(s, hero.id, { x: 0, y: 2 }, seededRng(1))!;
    expect(events.every((e) => e.type === 'step')).toBe(true);
  });
  it('se déclenche en sortant de la portée, une seule fois (réaction)', () => {
    const s = createCombat(encounter(['......'], [
      { template: WARRIOR, pos: { x: 1, y: 0 } },
      { template: GOBLIN, pos: { x: 0, y: 0 } },
    ]), heroFirst());
    const hero = activeUnit(s);
    const goblin = getUnit(s, 'gobelin-1');
    expect(opportunityThreats(s, hero, [{ x: 2, y: 0 }, { x: 3, y: 0 }]).map((u) => u.id)).toEqual(['gobelin-1']);
    const events = moveUnit(s, hero.id, { x: 4, y: 0 }, sequence(face(15, 20), face(3, 6)))!;
    const opp = events.filter((e) => e.type === 'opportunity');
    expect(opp).toHaveLength(1);
    expect(goblin.hasReaction).toBe(false);
    expect(hero.hp).toBe(12 - 5); // 3 + 2
    expect(s.log.at(-1)).toMatch(/attaque d’opportunité/);
  });
  it('Se désengager l’évite', () => {
    const s = createCombat(encounter(['......'], [
      { template: WARRIOR, pos: { x: 1, y: 0 } },
      { template: GOBLIN, pos: { x: 0, y: 0 } },
    ]), heroFirst());
    const hero = activeUnit(s);
    expect(disengage(s, hero.id)).toBe(true);
    expect(hero.hasAction).toBe(false);
    const events = moveUnit(s, hero.id, { x: 4, y: 0 }, seededRng(3))!;
    expect(events.every((e) => e.type === 'step')).toBe(true);
    expect(hero.hp).toBe(12);
  });
  it('une attaque d’opportunité peut tuer et arrêter le déplacement', () => {
    const s = createCombat(encounter(['......'], [
      { template: WARRIOR, pos: { x: 1, y: 0 } },
      { template: GOBLIN, pos: { x: 0, y: 0 } },
    ]), heroFirst());
    const hero = activeUnit(s);
    hero.hp = 1;
    moveUnit(s, hero.id, { x: 4, y: 0 }, sequence(face(15, 20), face(3, 6)));
    expect(hero.pos).toEqual({ x: 1, y: 0 });
    expect(s.status).toBe('defeat');
  });
});

describe('performAttack', () => {
  it('blesse et consomme l’action', () => {
    const s = createCombat(small, heroFirst());
    const hero = activeUnit(s);
    const o = performAttack(s, hero.id, 'gobelin-1', sequence(face(15, 20), face(1, 8)));
    expect(o?.result.hit).toBe(true);
    expect(getUnit(s, 'gobelin-1').hp).toBe(1); // 7 − (1 + 3 + 2)
    expect(hero.hasAction).toBe(false);
    expect(s.log.at(-1)).toBe('Brunhilde attaque Gobelin 1 : 20 contre CA 15, touché ! 6 dégâts tranchants.');
    expect(performAttack(s, hero.id, 'gobelin-1', sequence(face(15, 20)))).toBeNull();
  });
  it('refuse une cible hors de portée', () => {
    const s = createCombat(small, heroFirst());
    expect(canAttack(s, activeUnit(s), getUnit(s, 'gobelin-2'))).toBe(false);
  });
  it('déclare la victoire quand tous les ennemis tombent', () => {
    const s = createCombat({ ...small, placements: small.placements.slice(0, 2) }, heroFirst());
    performAttack(s, activeUnit(s).id, 'gobelin-1', sequence(face(20, 20), face(8, 8)));
    expect(s.status).toBe('victory');
  });
  it('déclare la défaite quand le héros tombe', () => {
    const s = createCombat({ ...small, placements: small.placements.slice(0, 2) }, heroFirst());
    getUnit(s, 'guerrier-1').hp = 1;
    endTurn(s);
    performAttack(s, 'gobelin-1', 'guerrier-1', sequence(face(19, 20), face(1, 6)));
    expect(s.status).toBe('defeat');
  });
});

describe('attaques à distance', () => {
  const range = encounter(['..........', '....#.....', '..........'], [
    { template: WARRIOR, pos: { x: 0, y: 1 } },
    { template: GOBLIN_ARCHER, pos: { x: 8, y: 0 } },
  ]);
  it('l’archer tire de loin s’il voit sa cible', () => {
    const s = createCombat(range, heroFirst());
    turnOf(s, 'gobelin-archer-1');
    const archer = activeUnit(s);
    expect(canAttack(s, archer, getUnit(s, 'guerrier-1'))).toBe(true);
    const o = performAttack(s, archer.id, 'guerrier-1', sequence(face(15, 20), face(3, 6)))!;
    expect(o.weapon.name).toBe('Arc court');
    expect(s.log.at(-1)).toMatch(/tire sur Brunhilde/);
  });
  it('un mur bloque le tir', () => {
    const s = createCombat(range, heroFirst());
    turnOf(s, 'gobelin-archer-1');
    const archer = activeUnit(s);
    archer.pos = { x: 8, y: 1 };
    expect(canAttack(s, archer, getUnit(s, 'guerrier-1'))).toBe(false);
  });
  it('désavantage si un ennemi est au contact de l’archer', () => {
    const s = createCombat(range, heroFirst());
    const archer = getUnit(s, 'gobelin-archer-1');
    const hero = getUnit(s, 'guerrier-1');
    hero.pos = { x: 7, y: 0 };
    const p = attackPreview(s, archer, archer.weapons[0], hero);
    expect(p.mode).toBe('disadvantage');
    expect(p.disadvantages).toContain('ennemi au contact');
  });
});

describe('prise en tenaille', () => {
  it('donne l’avantage en mêlée', () => {
    const s = createCombat(encounter(['.....'], [
      { template: WARRIOR, pos: { x: 2, y: 0 } },
      { template: GOBLIN, pos: { x: 1, y: 0 } },
      { template: GOBLIN, pos: { x: 3, y: 0 } },
    ]), heroFirst());
    const g1 = getUnit(s, 'gobelin-1');
    const p = attackPreview(s, g1, g1.weapons[0], getUnit(s, 'guerrier-1'));
    expect(p.mode).toBe('advantage');
    expect(p.advantages).toEqual(['prise en tenaille']);
  });
});

describe('actions', () => {
  it('Foncer double le déplacement et consomme l’action', () => {
    const s = createCombat(small, heroFirst());
    const hero = activeUnit(s);
    expect(dash(s, hero.id)).toBe(true);
    expect(hero.movementLeft).toBe(12);
    expect(hero.hasAction).toBe(false);
    expect(dash(s, hero.id)).toBe(false);
  });
  it('Second souffle soigne une fois, en action bonus', () => {
    const s = createCombat(small, heroFirst());
    const hero = activeUnit(s);
    hero.hp = 3;
    expect(useSecondWind(s, hero.id, sequence(face(6, 10)))).toBe(7); // 6 + niveau 1
    expect(hero.hp).toBe(10);
    expect(hero.hasBonusAction).toBe(false);
    expect(hero.hasAction).toBe(true);
    endTurn(s); endTurn(s); endTurn(s);
    expect(useSecondWind(s, hero.id, sequence(face(6, 10)))).toBeNull(); // déjà utilisé
  });
  it('les soins ne dépassent pas le maximum', () => {
    const s = createCombat(small, heroFirst());
    const hero = activeUnit(s);
    hero.hp = 11;
    expect(useSecondWind(s, hero.id, sequence(face(10, 10)))).toBe(1);
  });
  it('Fuite agile : le gobelin se désengage en action bonus', () => {
    const s = createCombat(small, heroFirst());
    turnOf(s, 'gobelin-1');
    expect(disengage(s, 'gobelin-1', true)).toBe(true);
    expect(getUnit(s, 'gobelin-1').hasAction).toBe(true);
    expect(disengage(s, 'guerrier-1', true)).toBe(false);
  });
});

describe('endTurn', () => {
  it('passe à l’unité suivante, saute les morts et compte les rounds', () => {
    const s = createCombat(small, heroFirst());
    getUnit(s, 'gobelin-1').hp = 0;
    expect(endTurn(s)?.id).toBe('gobelin-2');
    expect(endTurn(s)?.id).toBe('guerrier-1');
    expect(s.round).toBe(2);
  });
  it('rend déplacement, action, action bonus et réaction', () => {
    const s = createCombat(small, heroFirst());
    const hero = activeUnit(s);
    dash(s, hero.id);
    hero.hasBonusAction = false;
    hero.hasReaction = false;
    endTurn(s); endTurn(s); endTurn(s);
    expect(hero.movementLeft).toBe(6);
    expect(hero.hasAction && hero.hasBonusAction && hero.hasReaction).toBe(true);
  });
});

describe('IA', () => {
  it('le gobelin attaque directement si sa cible est au contact', () => {
    const s = createCombat(small, heroFirst());
    turnOf(s, 'gobelin-1');
    expect(nextAiStep(s, activeUnit(s))).toEqual({ type: 'attack', targetId: 'guerrier-1' });
  });
  it('le gobelin se rapproche pour attaquer', () => {
    const s = createCombat(small, heroFirst());
    turnOf(s, 'gobelin-2');
    expect(nextAiStep(s, activeUnit(s))?.type).toBe('move');
  });
  it('l’archer au contact se désengage puis recule avant de tirer', () => {
    const s = createCombat(encounter(['..........', '..........', '..........'], [
      { template: WARRIOR, pos: { x: 4, y: 1 } },
      { template: GOBLIN_ARCHER, pos: { x: 5, y: 1 } },
    ]), heroFirst());
    turnOf(s, 'gobelin-archer-1');
    const archer = activeUnit(s);
    expect(nextAiStep(s, archer)).toEqual({ type: 'disengage', asBonus: true });
    disengage(s, archer.id, true);
    const step = nextAiStep(s, archer);
    expect(step?.type).toBe('move');
    moveUnit(s, archer.id, (step as { to: { x: number; y: number } }).to, seededRng(1));
    expect(archer.hp).toBe(7); // pas d'attaque d'opportunité
    expect(nextAiStep(s, archer)).toEqual({ type: 'attack', targetId: 'guerrier-1' });
  });
});

describe('combat complet (prototype)', () => {
  it('se termine toujours, et la victoire comme la défaite sont possibles', () => {
    let wins = 0;
    const games = 300;
    for (let seed = 0; seed < games; seed++) {
      const rng = seededRng(seed);
      const s = createCombat(PROTOTYPE_ENCOUNTER, rng);
      autoplay(s, rng);
      expect(s.status).not.toBe('ongoing');
      if (s.status === 'victory') wins++;
    }
    expect(wins / games).toBeGreaterThan(0.35);
    expect(wins / games).toBeLessThan(0.85);
  });
});
