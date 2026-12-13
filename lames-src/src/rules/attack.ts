import type { RollMode } from './dice';

/** Combine sources d'avantage et de désavantage : les deux s'annulent. */
export function combineMode(advantage: boolean, disadvantage: boolean): RollMode {
  if (advantage && !disadvantage) return 'advantage';
  if (disadvantage && !advantage) return 'disadvantage';
  return 'normal';
}
