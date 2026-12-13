import { abilityModifier, type AbilityScores } from './abilities';
import { averageDice, parseDice, rollD20, rollDamage, type Rng, type RollMode } from './dice';
import type { FeatureId, Weapon } from '../data/types';

/** Ce dont une attaque a besoin pour être résolue. */
export interface Attacker {
  abilities: AbilityScores;
  proficiencyBonus: number;
  features?: FeatureId[];
}

/** Bonus de dégâts du style de combat Duel. */
export const DUELING_BONUS = 2;

export interface Defender {
  armorClass: number;
}

export function attackBonus(attacker: Attacker, weapon: Weapon): number {
  return abilityModifier(attacker.abilities[weapon.ability]) + attacker.proficiencyBonus;
}

export function damageBonus(attacker: Attacker, weapon: Weapon): number {
  const duel = weapon.kind === 'melee' && attacker.features?.includes('dueling') ? DUELING_BONUS : 0;
  return abilityModifier(attacker.abilities[weapon.ability]) + duel;
}

export interface AttackResult {
  d20: number[];
  natural: number;
  bonus: number;
  total: number;
  targetAc: number;
  mode: RollMode;
  hit: boolean;
  critical: boolean;
  damage: number;
  damageRolls: number[];
}

/**
 * Jet d'attaque : d20 + mod. + maîtrise ≥ CA. 20 naturel = critique
 * (dés de dégâts doublés), 1 naturel = échec automatique.
 */
export function resolveAttack(
  attacker: Attacker,
  weapon: Weapon,
  target: Defender,
  rng: Rng,
  mode: RollMode = 'normal',
): AttackResult {
  const d20 = rollD20(rng, mode);
  const bonus = attackBonus(attacker, weapon);
  const total = d20.natural + bonus;
  const critical = d20.natural === 20;
  const hit = critical || (d20.natural !== 1 && total >= target.armorClass);
  let damage = 0;
  let damageRolls: number[] = [];
  if (hit) {
    const expr = parseDice(weapon.damageDice);
    const roll = rollDamage({ ...expr, bonus: expr.bonus + damageBonus(attacker, weapon) }, rng, critical);
    damage = roll.total;
    damageRolls = roll.rolls;
  }
  return { d20: d20.rolls, natural: d20.natural, bonus, total, targetAc: target.armorClass, mode, hit, critical, damage, damageRolls };
}

/** Probabilité de toucher (entre 0,05 et 0,95), avantage et désavantage compris. */
export function hitChance(attacker: Attacker, weapon: Weapon, target: Defender, mode: RollMode = 'normal'): number {
  // Plus petit d20 naturel qui touche, borné entre 2 (le 1 rate) et 20 (le 20 touche).
  const needed = Math.min(20, Math.max(2, target.armorClass - attackBonus(attacker, weapon)));
  const single = (21 - needed) / 20;
  if (mode === 'advantage') return 1 - (1 - single) ** 2;
  if (mode === 'disadvantage') return single ** 2;
  return single;
}

export interface DamageEstimate {
  min: number;
  max: number;
  average: number;
}

/** Fourchette de dégâts d'un coup normal (hors critique). */
export function estimateDamage(attacker: Attacker, weapon: Weapon): DamageEstimate {
  const expr = parseDice(weapon.damageDice);
  const bonus = expr.bonus + damageBonus(attacker, weapon);
  return {
    min: Math.max(0, expr.count + bonus),
    max: expr.count * expr.sides + bonus,
    average: averageDice({ ...expr, bonus }),
  };
}

/** Combine sources d'avantage et de désavantage : les deux s'annulent. */
export function combineMode(advantage: boolean, disadvantage: boolean): RollMode {
  if (advantage && !disadvantage) return 'advantage';
  if (disadvantage && !advantage) return 'disadvantage';
  return 'normal';
}
