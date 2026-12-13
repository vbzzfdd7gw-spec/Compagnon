import { describe, expect, it } from 'vitest';
import { attackBonus, estimateDamage, hitChance, resolveAttack } from './attack';
import { GOBLIN, WARRIOR } from '../data/creatures';
import { face, sequence } from './testing';

describe('attackBonus', () => {
  it('ajoute le modificateur de l’arme et la maîtrise', () => {
    expect(attackBonus(WARRIOR)).toBe(5); // FOR 16 (+3) + 2
    expect(attackBonus(GOBLIN)).toBe(4); // DEX 14 (+2) + 2
  });
});

describe('resolveAttack', () => {
  it('touche si le total atteint la CA', () => {
    const r = resolveAttack(WARRIOR, GOBLIN, sequence(face(10, 20), face(5, 8)));
    expect(r.total).toBe(15);
    expect(r.hit).toBe(true);
    expect(r.damage).toBe(8); // 5 + 3
  });
  it('rate en dessous de la CA', () => {
    const r = resolveAttack(WARRIOR, GOBLIN, sequence(face(9, 20)));
    expect(r.hit).toBe(false);
    expect(r.damage).toBe(0);
  });
  it('un 1 naturel rate toujours', () => {
    const r = resolveAttack(WARRIOR, { armorClass: 2 }, sequence(face(1, 20)));
    expect(r.hit).toBe(false);
  });
  it('un 20 naturel est un critique qui double les dés', () => {
    const r = resolveAttack(WARRIOR, { armorClass: 30 }, sequence(face(20, 20), face(4, 8), face(6, 8)));
    expect(r.hit).toBe(true);
    expect(r.critical).toBe(true);
    expect(r.damage).toBe(13); // 4 + 6 + 3
  });
});

describe('hitChance', () => {
  it('calcule la chance de toucher', () => {
    expect(hitChance(WARRIOR, GOBLIN)).toBeCloseTo(0.55); // 10+ sur le d20
    expect(hitChance(GOBLIN, WARRIOR)).toBeCloseTo(0.45); // 12+
  });
  it('reste entre 5 % et 95 %', () => {
    expect(hitChance(WARRIOR, { armorClass: 40 })).toBeCloseTo(0.05);
    expect(hitChance(WARRIOR, { armorClass: 1 })).toBeCloseTo(0.95);
  });
  it('tient compte de l’avantage et du désavantage', () => {
    expect(hitChance(WARRIOR, GOBLIN, 'advantage')).toBeCloseTo(1 - 0.45 ** 2);
    expect(hitChance(WARRIOR, GOBLIN, 'disadvantage')).toBeCloseTo(0.55 ** 2);
  });
});

describe('estimateDamage', () => {
  it('donne la fourchette', () => {
    expect(estimateDamage(WARRIOR)).toEqual({ min: 4, max: 11, average: 7.5 });
    expect(estimateDamage(GOBLIN)).toEqual({ min: 3, max: 8, average: 5.5 });
  });
});
