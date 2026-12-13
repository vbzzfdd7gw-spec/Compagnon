export type Ability = 'FOR' | 'DEX' | 'CON' | 'INT' | 'SAG' | 'CHA';

export type AbilityScores = Record<Ability, number>;

/** Modificateur = (valeur − 10) / 2, arrondi à l'inférieur. */
export function abilityModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

/** Affiche un modificateur avec son signe : « +3 », « −1 », « +0 ». */
export function formatModifier(mod: number): string {
  return mod < 0 ? `−${Math.abs(mod)}` : `+${mod}`;
}
