import type { Ability, AbilityScores } from '../rules/abilities';
import type { Pos } from '../rules/grid';

export type Faction = 'heroes' | 'enemies';

export type DamageType =
  | 'tranchants' | 'perforants' | 'contondants' | 'feu' | 'froid' | 'foudre'
  | 'radiants' | 'force' | 'poison' | 'nécrotiques' | 'tonnerre';

export type CreatureType = 'humanoïde' | 'mort-vivant' | 'bête' | 'géant';

export interface Weapon {
  name: string;
  /** Expression de dégâts SANS le modificateur de caractéristique (ajouté par le moteur). */
  damageDice: string;
  damageType: DamageType;
  ability: Ability;
  /** Arme de finesse : utilise la meilleure valeur entre FOR et DEX. */
  finesse?: boolean;
  kind: 'melee' | 'ranged';
  /** Corps à corps : allonge en cases (1 = au contact). */
  reach?: number;
  /** Distance : portée normale et longue, en cases (1 case = 1,5 m). */
  range?: { normal: number; long: number };
  category: 'simple' | 'martial';
  twoHanded?: boolean;
  /** Arme magique : bonus à l'attaque et aux dégâts. */
  magic?: number;
  /** Dégâts supplémentaires (arme magique). */
  extraDamage?: { dice: string; type: DamageType };
  /** Avantage au premier tir du combat. */
  firstShotAdvantage?: boolean;
}

/**
 * Modificateurs chiffrés (talents, dons, objets). Le moteur les additionne :
 * ajouter un talent ou un objet ne demande que des données.
 */
export interface Mods {
  speed: number;
  ac: number;
  maxHp: number;
  maxHpPerLevel: number;
  initiative: number;
  attackMelee: number;
  attackRanged: number;
  attackSpell: number;
  damageMelee: number;
  damageRanged: number;
  damageCantrip: number;
  damageFire: number;
  spellDC: number;
  saves: number;
  /** Bonus fixe aux soins prodigués. */
  healBonus: number;
  /** d4 supplémentaires aux soins prodigués. */
  healDice: number;
  concentration: number;
  concentrationAdvantage: number;
  /** Plage de critique élargie : 1 = critique sur 19-20. */
  critRange: number;
  secondWindUses: number;
  secondWindBonus: number;
  extraSlot1: number;
  magicMissileDarts: number;
  /** d6 d'attaque sournoise en plus si la cible est isolée (aucun de ses alliés à côté). */
  sneakIsolated: number;
  /** d4 de poison en plus sur l'attaque sournoise. */
  sneakPoison: number;
  blessTargets: number;
  /** Points de chance : relance automatique d'une attaque ratée. */
  luck: number;
  /** Sentinelle : une attaque d'opportunité réussie immobilise la cible. */
  sentinel: number;
  /** Mobile : pas d'attaque d'opportunité de la part d'une créature qu'on a attaquée. */
  mobile: number;
  /** Tireur d'élite : pas de désavantage à longue portée, ignore le couvert. */
  sharpshooter: number;
  sacredFlameDamage: number;
  /** Utilisations supplémentaires de Conduit divin. */
  channelUses: number;
  /** Dés de supériorité supplémentaires (Maître de guerre). */
  superiorityDice: number;
}

export type ModsInput = Partial<Mods>;

/** Effet commun aux talents, dons et objets. */
export interface Effect {
  mods?: ModsInput;
  /** Bonus de caractéristique (max 20). */
  abilities?: Partial<AbilityScores>;
  /** Caractéristique fixée à une valeur (gantelets, amulette...). */
  setAbilities?: Partial<AbilityScores>;
}

// ------------------------------------------------------------------ actions

export type ActionCost = 'action' | 'bonus' | 'none';
export type TargetKind = 'enemy' | 'ally' | 'any' | 'self' | 'point' | 'none';

export type SpecialAction =
  | 'attack' | 'dash' | 'disengage' | 'dodge' | 'hide' | 'potion'
  | 'secondWind' | 'actionSurge' | 'warPriest' | 'maneuver'
  | 'magicMissile' | 'sleep' | 'bless' | 'mageArmor' | 'holdPerson' | 'blur'
  | 'spiritualWeapon' | 'spiritualWeaponAttack' | 'spiritGuardians' | 'turnUndead'
  | 'preserveLife';

/** Effet visuel d'une action (choisi par la scène). */
export type ActionFx = 'slash' | 'arrow' | 'bolt' | 'burst' | 'heal' | 'buff' | 'debuff' | 'none';

export interface ActionDef {
  id: string;
  name: string;
  icon: string;
  cost: ActionCost;
  /** Niveau de sort (0 = sort mineur). Absent : pas un sort. */
  spellLevel?: number;
  target: TargetKind;
  /** Portée en cases (1 = contact). */
  range?: number;
  area?: { shape: 'cone' | 'sphere' | 'aura'; size: number };
  attack?: 'spell-melee' | 'spell-ranged';
  save?: { ability: Ability; half: boolean };
  damage?: { dice: string; type: DamageType; addMod?: boolean };
  heal?: { dice: string; addMod?: boolean };
  /** Condition appliquée à la cible touchée (ou qui rate sa sauvegarde). */
  condition?: ConditionId;
  concentration?: boolean;
  /** Ressource consommée (Second souffle, Fougue, canalisation...). */
  resource?: string;
  special?: SpecialAction;
  /** Seulement contre ce type de créature (Immobilisation : humanoïdes). */
  onlyType?: CreatureType;
  /** Dés ajoutés par niveau d'emplacement au-dessus du niveau du sort. */
  upcast?: string;
  /** Nombre de rayons ou de projectiles (Rayon ardent, Projectile magique). */
  hits?: number;
  /** Nombre maximal de cibles (Bénédiction). */
  maxTargets?: number;
  /** Manœuvre : dé de supériorité ajouté aux dégâts et effet sur la cible. */
  rider?: { save: Ability; condition: ConditionId };
  /** Sort mineur : dés doublés au niveau 5. */
  cantripScaling?: boolean;
  /** Durée de l'état appliqué, en rounds. */
  duration?: number;
  fx: ActionFx;
  /** Couleur de l'effet visuel. */
  color?: number;
  description: string;
}

export type ConditionId =
  | 'asleep' | 'paralyzed' | 'blessed' | 'hidden' | 'slowed' | 'guided' | 'turned'
  | 'shocked' | 'dodging' | 'shielded' | 'blurred' | 'mageArmor' | 'immobile'
  | 'prone' | 'frightened' | 'spiritualWeapon' | 'spiritGuardians';

// ------------------------------------------------------------------ créatures

export type TraitId =
  | 'nimbleEscape' | 'packTactics' | 'martialAdvantage' | 'aggressive' | 'undeadFortitude' | 'brute'
  | 'knockdown';

/** Capacités lues par le moteur (classes, sous-classes, traits de monstres). */
export type FeatureId =
  | TraitId
  | 'secondWind' | 'actionSurge' | 'extraAttack' | 'dueling' | 'improvedCritical' | 'superiority'
  | 'sneakAttack' | 'cunningAction' | 'uncannyDodge' | 'fastHands' | 'assassinate'
  | 'arcaneWard' | 'sculptSpells' | 'potentCantrip'
  | 'discipleOfLife' | 'warPriest' | 'channelDivinity' | 'destroyUndead';

export type AiProfile = 'melee' | 'archer' | 'hero';

export interface CreatureTemplate {
  id: string;
  name: string;
  title: string;
  faction: Faction;
  type: CreatureType;
  level: number;
  maxHp: number;
  armorClass: number;
  abilities: AbilityScores;
  proficiencyBonus: number;
  speed: number;
  weapons: Weapon[];
  multiattack?: number;
  traits: TraitId[];
  /** Facteur de puissance (Destruction des morts-vivants). */
  cr: number;
  saves?: Ability[];
  resistances?: DamageType[];
  vulnerabilities?: DamageType[];
  immunities?: DamageType[];
  ai: AiProfile;
  token: string;
  color: number;
  xp: number;
  boss?: boolean;
}

// ------------------------------------------------------------------ objets

export type Rarity = 'commun' | 'peu commun' | 'rare' | 'très rare';
export type EquipSlot = 'main' | 'ranged' | 'offhand' | 'armor' | 'accessory';

export interface Armor {
  base: number;
  /** Bonus de DEX maximal (null = sans limite, 0 = aucun). */
  dexMax: number | null;
  weight: 'light' | 'medium' | 'heavy';
}

export interface ItemDef {
  id: string;
  name: string;
  rarity: Rarity;
  slot: EquipSlot | 'consumable';
  price: number;
  description: string;
  weapon?: Weapon;
  armor?: Armor;
  /** Bonus de CA d'un bouclier. */
  shield?: number;
  effect?: Effect;
  /** Potion : soins. */
  heal?: string;
}

// ------------------------------------------------------------------ classes

export type ClassId = 'guerrier' | 'magicien' | 'clerc' | 'roublard';

export interface SubclassDef {
  id: string;
  name: string;
  description: string;
  /** Capacités passives (lues par le moteur). */
  features: FeatureId[];
  /** Actions gagnées. */
  actions?: string[];
  /** Maîtrises supplémentaires. */
  heavyArmor?: boolean;
  martialWeapons?: boolean;
  effect?: Effect;
}

export interface TalentNode {
  id: string;
  name: string;
  row: 1 | 2 | 3;
  description: string;
  effect: Effect;
}

export interface FeatDef {
  id: string;
  name: string;
  description: string;
  effect: Effect;
}

// ------------------------------------------------------------------ cartes et rencontres

export interface MapDef {
  id: string;
  name: string;
  /** « # » mur, « o » obstacle bas, « ~ » terrain difficile, « . » sol. */
  rows: string[];
  torches: Pos[];
  heroSpawns: Pos[];
  enemySpawns: Pos[];
}

/** Groupe de monstres d'une rencontre (identifiants de modèles, placés dans l'ordre des points d'apparition). */
export interface EncounterDef {
  id: string;
  title: string;
  tier: 1 | 2 | 3 | 4;
  kind: 'combat' | 'elite' | 'boss';
  monsters: string[];
  map?: string;
}
