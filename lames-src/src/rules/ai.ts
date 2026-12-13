import { gridDistance, pathTo, posKey, type Pos } from './grid';
import { areHostile, isAlive, reachableFor, type CombatState, type Unit } from './combat';

export interface AiPlan {
  /** Case où s'arrêter (absent si l'unité ne bouge pas). */
  moveTo?: Pos;
  /** Cible à attaquer après le déplacement. */
  attackTargetId?: string;
}

/**
 * IA de mêlée simple : attaque l'ennemi le plus faible à portée ;
 * sinon s'approche de la cible la plus faible qu'elle peut atteindre ;
 * sinon avance vers la cible la plus proche.
 */
export function planMeleeTurn(state: CombatState, unit: Unit): AiPlan {
  const targets = state.units.filter((u) => isAlive(u) && areHostile(unit, u));
  if (targets.length === 0) return {};
  const weakestFirst = (a: Unit, b: Unit) => a.hp - b.hp;
  const reach = unit.weapon.reach;

  // 1. Déjà au contact : on frappe le plus faible.
  const adjacent = targets.filter((t) => gridDistance(unit.pos, t.pos) <= reach).sort(weakestFirst);
  if (adjacent.length > 0) return { attackTargetId: adjacent[0].id };

  // 2. Peut-on arriver au contact ce tour-ci ?
  const reachable = reachableFor(state, unit);
  for (const target of [...targets].sort(weakestFirst)) {
    let best: { pos: Pos; cost: number } | null = null;
    for (const node of reachable.values()) {
      if (!node.canStop || gridDistance(node.pos, target.pos) > reach) continue;
      if (!best || node.cost < best.cost) best = { pos: node.pos, cost: node.cost };
    }
    if (best) return { moveTo: best.pos, attackTargetId: target.id };
  }

  // 3. Sinon on avance le plus loin possible vers la cible la plus proche (en chemin réel).
  const fullReach = reachableFor(state, unit, Infinity);
  let goal: { pos: Pos; cost: number } | null = null;
  for (const node of fullReach.values()) {
    if (!node.canStop) continue;
    if (!targets.some((t) => gridDistance(node.pos, t.pos) <= reach)) continue;
    if (!goal || node.cost < goal.cost) goal = { pos: node.pos, cost: node.cost };
  }
  if (!goal) return {};
  const path = pathTo(fullReach, goal.pos) ?? [];
  // Dernière case du chemin atteignable ce tour-ci où l'on peut s'arrêter.
  for (let i = Math.min(path.length, unit.movementLeft) - 1; i >= 0; i--) {
    const node = fullReach.get(posKey(path[i]));
    if (node?.canStop) return { moveTo: path[i] };
  }
  return {};
}
