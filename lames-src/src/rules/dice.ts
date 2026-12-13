/**
 * Dés. Tous les jets du jeu passent par `rollDice`, avec un générateur
 * aléatoire injectable pour les tests.
 */

/** Générateur aléatoire : renvoie un nombre dans [0, 1). */
export type Rng = () => number;

export const defaultRng: Rng = Math.random;

/** La seule fonction qui lance des dés. Renvoie le résultat de chaque dé. */
export function rollDice(count: number, sides: number, rng: Rng = defaultRng): number[] {
  const results: number[] = [];
  for (let i = 0; i < count; i++) {
    results.push(1 + Math.floor(rng() * sides));
  }
  return results;
}

export interface DiceExpression {
  count: number;
  sides: number;
  bonus: number;
}

/** Lit une expression comme « 1d8+3 », « 2d6 » ou « 1d4-1 ». */
export function parseDice(text: string): DiceExpression {
  const match = /^\s*(\d+)\s*d\s*(\d+)\s*(?:([+-])\s*(\d+))?\s*$/i.exec(text);
  if (!match) {
    throw new Error(`Expression de dés invalide : « ${text} »`);
  }
  const bonus = match[3] ? Number(match[4]) * (match[3] === '-' ? -1 : 1) : 0;
  return { count: Number(match[1]), sides: Number(match[2]), bonus };
}

export interface DamageRoll {
  rolls: number[];
  bonus: number;
  total: number;
}

/**
 * Lance des dégâts. En cas de critique, les dés sont doublés (pas le bonus).
 * Le total ne descend jamais sous 0.
 */
export function rollDamage(
  expression: string | DiceExpression,
  rng: Rng = defaultRng,
  critical = false,
): DamageRoll {
  const expr = typeof expression === 'string' ? parseDice(expression) : expression;
  const count = critical ? expr.count * 2 : expr.count;
  const rolls = rollDice(count, expr.sides, rng);
  const total = Math.max(0, rolls.reduce((sum, r) => sum + r, 0) + expr.bonus);
  return { rolls, bonus: expr.bonus, total };
}

export type RollMode = 'normal' | 'advantage' | 'disadvantage';

export interface D20Roll {
  /** Tous les d20 lancés (2 en cas d'avantage ou de désavantage). */
  rolls: number[];
  /** Le d20 retenu. */
  natural: number;
}

/** Lance un d20, avec avantage (meilleur de 2) ou désavantage (pire de 2). */
export function rollD20(rng: Rng = defaultRng, mode: RollMode = 'normal'): D20Roll {
  if (mode === 'normal') {
    const rolls = rollDice(1, 20, rng);
    return { rolls, natural: rolls[0] };
  }
  const rolls = rollDice(2, 20, rng);
  const natural = mode === 'advantage' ? Math.max(...rolls) : Math.min(...rolls);
  return { rolls, natural };
}

/** Valeur moyenne d'une expression de dés (utile pour l'IA et les estimations). */
export function averageDice(expression: string | DiceExpression): number {
  const expr = typeof expression === 'string' ? parseDice(expression) : expression;
  return (expr.count * (expr.sides + 1)) / 2 + expr.bonus;
}

/** Générateur déterministe (mulberry32), pratique pour rejouer une partie. */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
