import type { CombatState } from '../rules/combat';
import type { Rng } from '../rules/dice';

/**
 * Partie en cours, conservée quand le jeu est recréé (par exemple quand on
 * tourne le téléphone et que la mise en page change).
 */
export const session: { state: CombatState | null; rng: Rng | null } = { state: null, rng: null };
