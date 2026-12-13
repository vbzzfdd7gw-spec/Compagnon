import type { Ability, AbilityScores } from '../rules/abilities';
import type { Pos } from '../rules/grid';

export type Faction = 'heroes' | 'enemies';

export interface Weapon {
  name: string;
  /** Expression de dégâts SANS le modificateur de caractéristique (ajouté par le moteur). */
  damageDice: string;
  /** Type de dégâts, au pluriel pour le journal : « 8 dégâts tranchants ». */
  damageType: string;
  ability: Ability;
  kind: 'melee' | 'ranged';
  /** Corps à corps : allonge en cases (1 = au contact). */
  reach?: number;
  /** Distance : portée normale et longue, en cases (1 case = 1,5 m). */
  range?: { normal: number; long: number };
}

/**
 * Capacités spéciales, définies dans le moteur.
 * - secondWind : Second souffle (action bonus, 1d10 + niveau PV, 1 fois par repos)
 * - nimbleEscape : Fuite agile (action bonus : Se désengager)
 * - dueling : style de combat Duel (+2 aux dégâts en mêlée avec une arme à une main)
 */
export type FeatureId = 'secondWind' | 'nimbleEscape' | 'dueling';

/** Comportement de l'IA. */
export type AiProfile = 'melee' | 'archer';

export interface CreatureTemplate {
  id: string;
  name: string;
  /** Sous-titre affiché (classe ou type de créature). */
  title: string;
  faction: Faction;
  level: number;
  maxHp: number;
  armorClass: number;
  abilities: AbilityScores;
  proficiencyBonus: number;
  /** Vitesse en cases (6 cases = 9 m). */
  speed: number;
  /** Armes, la première est l'arme principale. */
  weapons: Weapon[];
  features: FeatureId[];
  ai: AiProfile;
  /** Image du jeton (clé de texture). */
  token: string;
  /** Couleur de repli et des barres. */
  color: number;
}

export interface Placement {
  template: CreatureTemplate;
  pos: Pos;
  name?: string;
}

export interface Encounter {
  id: string;
  title: string;
  /** « # » mur, « o » obstacle bas, « ~ » terrain difficile, « . » sol. 16 × 12 cases. */
  map: string[];
  /** Torches (décor) : cases de mur où brille une lumière. */
  torches: Pos[];
  placements: Placement[];
}
