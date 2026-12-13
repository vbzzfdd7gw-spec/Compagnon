import type { Ability, AbilityScores } from '../rules/abilities';

export type Faction = 'heroes' | 'enemies';

export interface Weapon {
  name: string;
  /** Expression de dégâts SANS le modificateur de caractéristique (ajouté par le moteur). */
  damageDice: string;
  /** Type de dégâts, au pluriel pour le journal : « 8 dégâts tranchants ». */
  damageType: string;
  ability: Ability;
  /** Allonge en cases (1 = corps à corps). */
  reach: number;
}

export interface CreatureTemplate {
  id: string;
  name: string;
  faction: Faction;
  maxHp: number;
  armorClass: number;
  abilities: AbilityScores;
  proficiencyBonus: number;
  /** Vitesse en cases (6 cases = 9 m). */
  speed: number;
  weapon: Weapon;
  /** Couleur du pion (graphismes simples pour l'instant). */
  color: number;
  /** Lettre affichée sur le pion. */
  glyph: string;
}
