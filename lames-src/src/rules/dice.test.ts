import { describe, expect, it } from 'vitest';
import { averageDice, parseDice, rollD20, rollDamage, rollDice, seededRng } from './dice';
import { face, sequence } from './testing';

describe('rollDice', () => {
  it('reste entre 1 et le nombre de faces', () => {
    const rng = seededRng(42);
    for (const r of rollDice(1000, 6, rng)) {
      expect(r).toBeGreaterThanOrEqual(1);
      expect(r).toBeLessThanOrEqual(6);
    }
  });
  it('utilise le générateur injecté', () => {
    expect(rollDice(3, 20, sequence(0, 0.999, face(7, 20)))).toEqual([1, 20, 7]);
  });
});

describe('parseDice', () => {
  it('lit les expressions usuelles', () => {
    expect(parseDice('1d8+3')).toEqual({ count: 1, sides: 8, bonus: 3 });
    expect(parseDice('2d6')).toEqual({ count: 2, sides: 6, bonus: 0 });
    expect(parseDice('1d4-1')).toEqual({ count: 1, sides: 4, bonus: -1 });
  });
  it('refuse une expression invalide', () => {
    expect(() => parseDice('d8')).toThrow();
  });
});

describe('rollDamage', () => {
  it('additionne les dés et le bonus', () => {
    expect(rollDamage('1d8+3', sequence(face(5, 8))).total).toBe(8);
  });
  it('double les dés (pas le bonus) en cas de critique', () => {
    const r = rollDamage('1d8+3', sequence(face(5, 8), face(2, 8)), true);
    expect(r.rolls).toEqual([5, 2]);
    expect(r.total).toBe(10);
  });
  it('ne descend pas sous 0', () => {
    expect(rollDamage('1d4-5', sequence(0)).total).toBe(0);
  });
});

describe('rollD20', () => {
  it('garde le meilleur avec avantage et le pire avec désavantage', () => {
    const rng = () => sequence(face(4, 20), face(17, 20));
    expect(rollD20(rng(), 'advantage').natural).toBe(17);
    expect(rollD20(rng(), 'disadvantage').natural).toBe(4);
    expect(rollD20(rng(), 'normal')).toEqual({ rolls: [4], natural: 4 });
  });
});

describe('averageDice', () => {
  it('calcule la moyenne', () => {
    expect(averageDice('1d8+3')).toBe(7.5);
    expect(averageDice('2d6')).toBe(7);
  });
});

describe('seededRng', () => {
  it('est reproductible', () => {
    const a = seededRng(7);
    const b = seededRng(7);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});
