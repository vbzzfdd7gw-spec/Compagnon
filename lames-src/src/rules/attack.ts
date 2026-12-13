import { abilityModifier } from './abilities';
import { averageDice, parseDice, rollD20, rollDamage, type Rng, type RollMode } from './dice';
import type { Weapon } from '../data/types';
import type { AbilityScores } from './abilities';

/** Ce dont une attaque a besoin pour être résolue. */
export interface Attacker {
  abilities: AbilityScores;
  proficiencyBonus: number;
  weapon: Weapon;
}

export interface Defender {
  armorClass: number;
}

export function attackBonus(attacker: Attacker): number {
  return abilityModifier(attacker.abilities[attacker.weapon.ability]) + attacker.proficiencyBonus;
}

export function damageBonus(attacker: Attacker): number {
  return abilityModifier(attacker.abilities[attacker.weapon.ability]);
}

export interface AttackResult {
  d20: number[];
  natural: number;
  total: number;
  targetAc: number;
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
  target: Defender,
  rng: Rng,
  mode: RollMode = 'normal',
): AttackResult {
  const d20 = rollD20(rng, mode);
  const total = d20.natural + attackBonus(attacker);
  const critical = d20.natural === 20;
  const hit = critical || (d20.natural !== 1 && total >= target.armorClass);
  let damage = 0;
  let damageRolls: number[] = [];
  if (hit) {
    const expr = parseDice(attacker.weapon.damageDice);
    const roll = rollDamage({ ...expr, bonus: expr.bonus + damageBonus(attacker) }, rng, critical);
    damage = roll.total;
    damageRolls = roll.rolls;
  }
  return {
    d20: d20.rolls,
    natural: d20.natural,
    total,
    targetAc: target.armorClass,
    hit,
    critical,
    damage,
    damageRolls,
  };
}

/** Probabilité de toucher (entre 0,05 et 0,95), avantage et désavantage compris. */
export function hitChance(attacker: Attacker, target: Defender, mode: RollMode = 'normal'): number {
  // Plus petit d20 naturel qui touche, borné entre 2 (le 1 rate) et 20 (le 20 touche).
  const needed = Math.min(20, Math.max(2, target.armorClass - attackBonus(attacker)));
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
export function estimateDamage(attacker: Attacker): DamageEstimate {
  const expr = parseDice(attacker.weapon.damageDice);
  const bonus = expr.bonus + damageBonus(attacker);
  return {
    min: Math.max(0, expr.count + bonus),
    max: expr.count * expr.sides + bonus,
    average: averageDice({ ...expr, bonus }),
  };
}
