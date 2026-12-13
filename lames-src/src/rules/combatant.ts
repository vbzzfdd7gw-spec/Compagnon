import type { Ability, AbilityScores } from './abilities';
import { abilityModifier } from './abilities';
import type { AiProfile, ClassId, CreatureTemplate, CreatureType, DamageType, Faction, FeatureId, Mods, Weapon } from '../data/types';
import { emptyMods } from './modifiers';

/** Tout ce qu'il faut pour faire entrer une créature dans un combat. */
export interface Combatant {
  key: string;
  name: string;
  title: string;
  faction: Faction;
  type: CreatureType;
  level: number;
  cr: number;
  hp: number;
  maxHp: number;
  tempHp: number;
  armorClass: number;
  /** Sans armure (Armure de mage possible). */
  unarmored: boolean;
  abilities: AbilityScores;
  proficiencyBonus: number;
  speed: number;
  weapons: Weapon[];
  attacksPerAction: number;
  features: FeatureId[];
  saveProfs: Ability[];
  resistances: DamageType[];
  vulnerabilities: DamageType[];
  immunities: DamageType[];
  ai: AiProfile;
  token: string;
  color: number;
  spellAbility?: Ability;
  /** Actions disponibles (identifiants de data/actions). */
  actions: string[];
  /** Emplacements de sorts restants par niveau (index 0 = niveau 1). */
  slots: number[];
  maxSlots: number[];
  /** Ressources restantes (secondWind, actionSurge, channel, superiority, warPriest). */
  resources: Record<string, number>;
  mods: Mods;
  xp: number;
  boss: boolean;
  heroId?: string;
  classId?: ClassId;
}

export function monsterCombatant(t: CreatureTemplate, name?: string): Combatant {
  const features: FeatureId[] = [...t.traits];
  return {
    key: t.id,
    name: name ?? t.name,
    title: t.title,
    faction: t.faction,
    type: t.type,
    level: t.level,
    cr: t.cr,
    hp: t.maxHp,
    maxHp: t.maxHp,
    tempHp: 0,
    armorClass: t.armorClass,
    unarmored: false,
    abilities: { ...t.abilities },
    proficiencyBonus: t.proficiencyBonus,
    speed: t.speed,
    weapons: t.weapons,
    attacksPerAction: t.multiattack ?? 1,
    features,
    saveProfs: t.saves ?? [],
    resistances: t.resistances ?? [],
    vulnerabilities: t.vulnerabilities ?? [],
    immunities: t.immunities ?? [],
    ai: t.ai,
    token: t.token,
    color: t.color,
    actions: ['attack', 'dash', 'disengage', 'dodge', ...(t.traits.includes('nimbleEscape') ? ['cunningDisengage'] : [])],
    slots: [],
    maxSlots: [],
    resources: {},
    mods: emptyMods(),
    xp: t.xp,
    boss: t.boss ?? false,
  };
}

/** Modificateur d'attaque et de dégâts d'une arme (finesse : meilleure valeur entre FOR et DEX). */
export function weaponAbilityMod(abilities: AbilityScores, weapon: Weapon): number {
  const base = abilityModifier(abilities[weapon.ability]);
  if (weapon.finesse) return Math.max(base, abilityModifier(abilities.FOR), abilityModifier(abilities.DEX));
  return base;
}
