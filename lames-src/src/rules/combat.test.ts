import { describe, expect, it } from 'vitest';
import {
  activeUnit,
  canAttack,
  createCombat,
  endTurn,
  getUnit,
  moveUnit,
  performAttack,
  type CombatState,
} from './combat';
import { planMeleeTurn } from './ai';
import { seededRng } from './dice';
import { face, sequence } from './testing';
import { PROTOTYPE_ENCOUNTER, type Encounter } from '../data/encounters';
import { GOBLIN, WARRIOR } from '../data/creatures';

const small: Encounter = {
  id: 'test',
  title: 'Test',
  map: ['.....', '.....', '.....'],
  placements: [
    { template: WARRIOR, pos: { x: 0, y: 1 } },
    { template: GOBLIN, pos: { x: 1, y: 1 }, name: 'Gobelin 1' },
    { template: GOBLIN, pos: { x: 4, y: 1 }, name: 'Gobelin 2' },
  ],
};

describe('createCombat', () => {
  it('place les unités, le héros commence', () => {
    const s = createCombat(PROTOTYPE_ENCOUNTER);
    expect(s.units).toHaveLength(3);
    expect(activeUnit(s).name).toBe('Brunhilde');
    expect(s.map.width).toBe(16);
    expect(s.map.height).toBe(12);
    expect(s.status).toBe('ongoing');
  });
});

describe('moveUnit', () => {
  it('déduit le déplacement et refuse d’aller trop loin', () => {
    const s = createCombat(small);
    const hero = activeUnit(s);
    expect(moveUnit(s, hero.id, { x: 0, y: 0 })).not.toBeNull();
    expect(hero.movementLeft).toBe(5);
    hero.movementLeft = 1;
    expect(moveUnit(s, hero.id, { x: 2, y: 0 })).toBeNull(); // 2 cases, il n'en reste qu'une
    expect(moveUnit(s, hero.id, { x: 1, y: 0 })).not.toBeNull();
    expect(hero.movementLeft).toBe(0);
  });
  it('refuse de déplacer une unité qui n’est pas active', () => {
    const s = createCombat(small);
    expect(moveUnit(s, 'gobelin-1', { x: 2, y: 0 })).toBeNull();
  });
  it('ne permet pas de s’arrêter sur une case occupée', () => {
    const s = createCombat(small);
    expect(moveUnit(s, activeUnit(s).id, { x: 1, y: 1 })).toBeNull();
  });
});

describe('performAttack', () => {
  it('blesse et consomme l’action', () => {
    const s = createCombat(small);
    const hero = activeUnit(s);
    const r = performAttack(s, hero.id, 'gobelin-1', sequence(face(15, 20), face(2, 8)));
    expect(r?.hit).toBe(true);
    expect(getUnit(s, 'gobelin-1').hp).toBe(2); // 7 − (2 + 3)
    expect(hero.hasAction).toBe(false);
    expect(s.log.at(-1)).toBe('Brunhilde attaque Gobelin 1 : 20 contre CA 15, touché ! 5 dégâts tranchants.');
    // Plus d'action : seconde attaque refusée.
    expect(performAttack(s, hero.id, 'gobelin-1', sequence(face(15, 20)))).toBeNull();
  });
  it('refuse une cible hors de portée', () => {
    const s = createCombat(small);
    const hero = activeUnit(s);
    expect(canAttack(s, hero, getUnit(s, 'gobelin-2'))).toBe(false);
  });
  it('déclare la victoire quand tous les ennemis tombent', () => {
    const s = createCombat({ ...small, placements: small.placements.slice(0, 2) });
    performAttack(s, activeUnit(s).id, 'gobelin-1', sequence(face(20, 20), face(8, 8)));
    expect(s.status).toBe('victory');
  });
  it('déclare la défaite quand le héros tombe', () => {
    const s = createCombat({ ...small, placements: small.placements.slice(0, 2) });
    getUnit(s, 'guerrier-1').hp = 1;
    endTurn(s);
    performAttack(s, 'gobelin-1', 'guerrier-1', sequence(face(19, 20), face(1, 6)));
    expect(s.status).toBe('defeat');
  });
});

describe('endTurn', () => {
  it('passe à l’unité suivante, saute les morts et compte les rounds', () => {
    const s = createCombat(small);
    getUnit(s, 'gobelin-1').hp = 0;
    expect(endTurn(s)?.id).toBe('gobelin-2');
    expect(endTurn(s)?.id).toBe('guerrier-1');
    expect(s.round).toBe(2);
  });
  it('rend le déplacement et l’action', () => {
    const s = createCombat(small);
    const hero = activeUnit(s);
    moveUnit(s, hero.id, { x: 0, y: 0 });
    performAttack(s, hero.id, 'gobelin-1', seededRng(1));
    endTurn(s);
    endTurn(s);
    endTurn(s);
    expect(hero.movementLeft).toBe(6);
    expect(hero.hasAction).toBe(true);
  });
});

describe('planMeleeTurn', () => {
  it('attaque directement si la cible est au contact', () => {
    const s = createCombat(small);
    endTurn(s);
    expect(planMeleeTurn(s, activeUnit(s))).toEqual({ attackTargetId: 'guerrier-1' });
  });
  it('se rapproche pour attaquer si possible', () => {
    const s = createCombat(small);
    endTurn(s);
    endTurn(s);
    const plan = planMeleeTurn(s, activeUnit(s));
    expect(plan.attackTargetId).toBe('guerrier-1');
    expect(plan.moveTo).toBeDefined();
  });
  it('avance vers une cible trop lointaine', () => {
    const s = createCombat(PROTOTYPE_ENCOUNTER);
    endTurn(s);
    const goblin = activeUnit(s);
    const plan = planMeleeTurn(s, goblin);
    expect(plan.attackTargetId).toBeUndefined();
    expect(plan.moveTo).toBeDefined();
    expect(moveUnit(s, goblin.id, plan.moveTo!)).not.toBeNull();
  });
});

/** Fait jouer toute la partie par l'IA (y compris le héros). */
function autoplay(s: CombatState, seed: number): void {
  const rng = seededRng(seed);
  for (let guard = 0; s.status === 'ongoing' && guard < 300; guard++) {
    const u = activeUnit(s);
    const plan = planMeleeTurn(s, u);
    if (plan.moveTo) moveUnit(s, u.id, plan.moveTo);
    if (plan.attackTargetId) performAttack(s, u.id, plan.attackTargetId, rng);
    endTurn(s);
  }
}

describe('combat complet (prototype)', () => {
  it('se termine toujours par une victoire ou une défaite, et les deux sont possibles', () => {
    let wins = 0;
    const games = 500;
    for (let seed = 0; seed < games; seed++) {
      const s = createCombat(PROTOTYPE_ENCOUNTER);
      autoplay(s, seed);
      expect(s.status).not.toBe('ongoing');
      if (s.status === 'victory') wins++;
    }
    expect(wins / games).toBeGreaterThan(0.2);
    expect(wins / games).toBeLessThan(0.9);
  });
});
