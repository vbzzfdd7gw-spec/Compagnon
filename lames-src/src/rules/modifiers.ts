import type { Effect, Mods, ModsInput } from '../data/types';
import type { AbilityScores } from './abilities';

export function emptyMods(): Mods {
  return {
    speed: 0, ac: 0, maxHp: 0, maxHpPerLevel: 0, initiative: 0,
    attackMelee: 0, attackRanged: 0, attackSpell: 0,
    damageMelee: 0, damageRanged: 0, damageCantrip: 0, damageFire: 0,
    spellDC: 0, saves: 0, healBonus: 0, healDice: 0,
    concentration: 0, concentrationAdvantage: 0, critRange: 0,
    secondWindUses: 0, secondWindBonus: 0, extraSlot1: 0, magicMissileDarts: 0,
    sneakIsolated: 0, sneakPoison: 0, blessTargets: 0, luck: 0,
    sentinel: 0, mobile: 0, sharpshooter: 0, sacredFlameDamage: 0,
    channelUses: 0, superiorityDice: 0,
  };
}

export function addMods(target: Mods, extra: ModsInput | undefined): Mods {
  if (!extra) return target;
  for (const [k, v] of Object.entries(extra)) {
    target[k as keyof Mods] += v ?? 0;
  }
  return target;
}

/** Additionne les modificateurs d'une liste d'effets. */
export function sumMods(effects: (Effect | undefined)[]): Mods {
  const mods = emptyMods();
  for (const e of effects) addMods(mods, e?.mods);
  return mods;
}

/**
 * Applique les effets aux caractéristiques : les bonus s'additionnent (max 20),
 * puis les objets qui fixent une valeur (gantelets...) l'emportent s'ils sont meilleurs.
 */
export function applyAbilityEffects(base: AbilityScores, effects: (Effect | undefined)[]): AbilityScores {
  const out = { ...base };
  for (const e of effects) {
    for (const [k, v] of Object.entries(e?.abilities ?? {})) {
      const key = k as keyof AbilityScores;
      out[key] = Math.min(20, out[key] + (v ?? 0));
    }
  }
  for (const e of effects) {
    for (const [k, v] of Object.entries(e?.setAbilities ?? {})) {
      const key = k as keyof AbilityScores;
      out[key] = Math.max(out[key], v ?? 0);
    }
  }
  return out;
}
