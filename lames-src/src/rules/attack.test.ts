import { describe, expect, it } from 'vitest';
import { attackBonus, combineMode, damageBonus, estimateDamage, hitChance, resolveAttack } from './attack';
import { GOBLIN, GOBLIN_ARCHER, WARRIOR } from '../data/creatures';
import { face, sequence } from './testing';

const sword = WARRIOR.weapons[0];
const scimitar = GOBLIN.weapons[0];
const bow = GOBLIN_ARCHER.weapons[0];

describe('attackBonus', () => {
  it('ajoute le modificateur de l’arme et la maîtrise', () => {
    expect(attackBonus(WARRIOR, sword)).toBe(5); // FOR 16 (+3) + 2
    expect(attackBonus(GOBLIN, scimitar)).toBe(4); // DEX 14 (+2) + 2
    expect(attackBonus(GOBLIN_ARCHER, bow)).toBe(4);
  });
});

describe('resolveAttack', () => {
  it('touche si le total atteint la CA', () => {
    const r = resolveAttack(WARRIOR, sword, GOBLIN, sequence(face(10, 20), face(5, 8)));
    expect(r.total).toBe(15);
    expect(r.hit).toBe(true);
    expect(r.damage).toBe(10); // 5 + 3 (FOR) + 2 (Duel)
  });
  it('rate en dessous de la CA', () => {
    const r = resolveAttack(WARRIOR, sword, GOBLIN, sequence(face(9, 20)));
    expect(r.hit).toBe(false);
    expect(r.damage).toBe(0);
  });
  it('un 1 naturel rate toujours', () => {
    expect(resolveAttack(WARRIOR, sword, { armorClass: 2 }, sequence(face(1, 20))).hit).toBe(false);
  });
  it('un 20 naturel est un critique qui double les dés', () => {
    const r = resolveAttack(WARRIOR, sword, { armorClass: 30 }, sequence(face(20, 20), face(4, 8), face(6, 8)));
    expect(r.critical).toBe(true);
    expect(r.damage).toBe(15); // 4 + 6 + 3 + 2
  });
  it('lance 2d20 avec avantage et garde le meilleur', () => {
    const r = resolveAttack(WARRIOR, sword, GOBLIN, sequence(face(3, 20), face(16, 20), face(1, 8)), 'advantage');
    expect(r.d20).toEqual([3, 16]);
    expect(r.natural).toBe(16);
    expect(r.hit).toBe(true);
  });
});

describe('hitChance', () => {
  it('calcule la chance de toucher', () => {
    expect(hitChance(WARRIOR, sword, GOBLIN)).toBeCloseTo(0.55); // 10+ sur le d20
    expect(hitChance(GOBLIN, scimitar, WARRIOR)).toBeCloseTo(0.45); // 12+
  });
  it('reste entre 5 % et 95 %', () => {
    expect(hitChance(WARRIOR, sword, { armorClass: 40 })).toBeCloseTo(0.05);
    expect(hitChance(WARRIOR, sword, { armorClass: 1 })).toBeCloseTo(0.95);
  });
  it('tient compte de l’avantage et du désavantage', () => {
    expect(hitChance(WARRIOR, sword, GOBLIN, 'advantage')).toBeCloseTo(1 - 0.45 ** 2);
    expect(hitChance(WARRIOR, sword, GOBLIN, 'disadvantage')).toBeCloseTo(0.55 ** 2);
  });
});

describe('estimateDamage', () => {
  it('donne la fourchette', () => {
    expect(estimateDamage(WARRIOR, sword)).toEqual({ min: 6, max: 13, average: 9.5 });
    expect(estimateDamage(GOBLIN, scimitar)).toEqual({ min: 3, max: 8, average: 5.5 });
  });
});

describe('style de combat Duel', () => {
  it('ajoute 2 aux dégâts de mêlée seulement', () => {
    expect(damageBonus(WARRIOR, sword)).toBe(5);
    expect(damageBonus({ ...WARRIOR, features: [] }, sword)).toBe(3);
    expect(damageBonus(WARRIOR, bow)).toBe(1); // DEX 12 : pas de Duel à distance
  });
});

describe('combineMode', () => {
  it('avantage et désavantage s’annulent', () => {
    expect(combineMode(true, false)).toBe('advantage');
    expect(combineMode(false, true)).toBe('disadvantage');
    expect(combineMode(true, true)).toBe('normal');
    expect(combineMode(false, false)).toBe('normal');
  });
});
