import type { Rng } from './dice';

/** Outils pour les tests : générateurs aléatoires contrôlés. */

/** Générateur qui renvoie les valeurs dans l'ordre (en boucle). */
export function sequence(...values: number[]): Rng {
  let i = 0;
  return () => values[i++ % values.length];
}

/** Valeur du générateur qui fait sortir `value` sur un dé à `sides` faces. */
export const face = (value: number, sides: number): number => (value - 0.5) / sides;
