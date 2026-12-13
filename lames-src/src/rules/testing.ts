import type { Rng } from './dice';
import { STARTING_PARTY } from '../data/classes';
import { monster } from '../data/monsters';
import { createHero, type Hero } from './character';
import { heroCombatant } from './character';
import { monsterCombatant, type Combatant } from './combatant';
import { createCombat, getUnit, type CombatState } from './combat';
import type { Pos } from './grid';
import type { ClassId } from '../data/types';

/** Outils pour les tests : générateurs aléatoires contrôlés. */

/** Générateur qui renvoie les valeurs dans l'ordre (en boucle). */
export function sequence(...values: number[]): Rng {
  let i = 0;
  return () => values[i++ % values.length];
}

/** Valeur du générateur qui fait sortir `value` sur un dé à `sides` faces. */
export const face = (value: number, sides: number): number => (value - 0.5) / sides;

/** Héros de départ d'une classe. */
export function hero(classId: ClassId): Hero {
  const t = STARTING_PARTY.find((p) => p.classId === classId)!;
  return createHero(t, `hero-${classId}`);
}

export const heroC = (classId: ClassId, edit?: (h: Hero) => void): Combatant => {
  const h = hero(classId);
  edit?.(h);
  return heroCombatant(h);
};

export const mon = (id: string, name?: string): Combatant => monsterCombatant(monster(id), name);

/** Petite arène vide. */
export const OPEN = ['........', '........', '........', '........', '........'];

/**
 * Crée un combat et donne la main à la première unité de la liste,
 * comme au début de son tour.
 */
export function arena(entries: [Combatant, Pos][], map: string[] = OPEN, inventory: Record<string, number> = {}): CombatState {
  const s = createCombat({ title: 'Test', map, torches: [], combatants: entries.map(([combatant, pos]) => ({ combatant, pos })), inventory }, sequence(0.5));
  s.order = s.units.map((u) => u.id);
  s.turnIndex = 0;
  s.round = 1;
  for (const u of s.units) u.acted = true;
  return s;
}

export const unitNamed = (s: CombatState, name: string) => s.units.find((u) => u.name === name)!;
export { getUnit };
