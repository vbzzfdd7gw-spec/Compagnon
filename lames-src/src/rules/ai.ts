import { ACTIONS } from '../data/actions';
import type { Rng } from './dice';
import { gridDistance, hasCover, pathTo, posKey, type Pos, type ReachNode } from './grid';
import {
  activeUnit,
  adjacentHostiles,
  advanceTurn,
  alliesOf,
  attackPreview,
  hasCondition,
  hostilesOf,
  incapacitated,
  isDown,
  isUp,
  meleeWeapon,
  moveUnit,
  opportunityThreats,
  rangedWeapon,
  reachableFor,
  weaponCanReach,
  getUnit,
  type CombatState,
  type Unit,
} from './combat';
import { canUse, isValidTarget, performAction, previewAction, slotLevelFor, type ActionTarget } from './actions';

/** Une étape du tour d'une IA. La scène exécute les étapes une à une, en les animant. */
export type AiStep =
  | { type: 'move'; to: Pos }
  | { type: 'action'; actionId: string; target: ActionTarget }
  | { type: 'aggressive' };

const weakestFirst = (a: Unit, b: Unit) => a.hp - b.hp || a.armorClass - b.armorClass;

/** Prochaine étape du tour de `unit`, ou null quand il a fini. */
export function nextAiStep(state: CombatState, unit: Unit): AiStep | null {
  if (state.status !== 'ongoing' || incapacitated(unit) || hostilesOf(state, unit).length === 0) return null;
  if (hasCondition(unit, 'turned')) return fleeStep(state, unit);
  if (unit.ai === 'hero') return heroStep(state, unit);
  return unit.ai === 'archer' ? archerStep(state, unit) : meleeStep(state, unit);
}

function stops(reach: Map<string, ReachNode>): ReachNode[] {
  return [...reach.values()].filter((n) => n.canStop && n.cost > 0);
}

const attackStep = (target: Unit): AiStep => ({ type: 'action', actionId: 'attack', target: { unitId: target.id } });
const canAttackNow = (state: CombatState, unit: Unit) => canUse(state, unit, 'attack').ok;

// ------------------------------------------------------------------ fuite (Renvoi des morts-vivants)

function fleeStep(state: CombatState, unit: Unit): AiStep | null {
  const source = unit.conditions.find((c) => c.id === 'turned')?.sourceId;
  const from = source ? getUnit(state, source).pos : unit.pos;
  if (unit.movementLeft > 0) {
    let best: ReachNode | null = null;
    for (const n of stops(reachableFor(state, unit))) if (!best || gridDistance(n.pos, from) > gridDistance(best.pos, from)) best = n;
    if (best && gridDistance(best.pos, from) > gridDistance(unit.pos, from)) return { type: 'move', to: best.pos };
  }
  if (canUse(state, unit, 'dash').ok) return { type: 'action', actionId: 'dash', target: {} };
  return null;
}

// ------------------------------------------------------------------ mêlée

function meleeStep(state: CombatState, unit: Unit): AiStep | null {
  const weapon = meleeWeapon(unit);
  if (!weapon) return null;
  const reachLen = weapon.reach ?? 1;
  const targets = hostilesOf(state, unit).sort(weakestFirst);

  if (canAttackNow(state, unit)) {
    const inReach = targets.filter((t) => gridDistance(unit.pos, t.pos) <= reachLen);
    if (inReach.length > 0) return attackStep(inReach[0]);
  }
  if (!canAttackNow(state, unit) || unit.movementLeft <= 0) {
    if (!canAttackNow(state, unit)) return null;
    const shot = rangedFallback(state, unit, targets);
    if (shot) return shot;
    if (adjacentHostiles(state, unit).length === 0 && canUse(state, unit, 'dash').ok) return { type: 'action', actionId: 'dash', target: {} };
    return null;
  }
  if (adjacentHostiles(state, unit).length > 0) return null;

  // Agressif (orc) : déplacement supplémentaire en action bonus.
  if (unit.features.includes('aggressive') && unit.hasBonusAction) return { type: 'aggressive' };

  const reach = reachableFor(state, unit);
  for (const target of targets) {
    let best: { node: ReachNode; score: number } | null = null;
    for (const node of stops(reach)) {
      if (gridDistance(node.pos, target.pos) > reachLen) continue;
      const flank = attackPreview(state, unit, target, 'melee', node.pos).mode === 'advantage' ? 10 : 0;
      const risk = opportunityThreats(state, unit, pathTo(reach, node.pos) ?? []).length * 6;
      const score = flank - node.cost - risk;
      if (!best || score > best.score) best = { node, score };
    }
    if (best) return { type: 'move', to: best.node.pos };
  }

  // Trop loin : une arme de jet si une cible est à portée, sinon avancer et foncer.
  const thrown = rangedFallback(state, unit, targets, true);
  if (thrown) return thrown;
  const advance = advanceToward(state, unit, (p) => targets.some((t) => gridDistance(p, t.pos) <= reachLen));
  if (advance) return { type: 'move', to: advance };
  if (canUse(state, unit, 'dash').ok && unit.movementLeft < unit.speed) return { type: 'action', actionId: 'dash', target: {} };
  return null;
}

function rangedFallback(state: CombatState, unit: Unit, targets: Unit[], onlyNormalRange = false): AiStep | null {
  const ranged = rangedWeapon(unit);
  if (!ranged || !canAttackNow(state, unit)) return null;
  const t = targets.find((x) => weaponCanReach(state, ranged, unit.pos, x.pos) && (!onlyNormalRange || gridDistance(unit.pos, x.pos) <= (ranged.range?.normal ?? 0)));
  return t ? attackStep(t) : null;
}

/** Case la plus avancée vers le premier endroit qui satisfait `goal`, en suivant le vrai chemin. */
function advanceToward(state: CombatState, unit: Unit, goal: (p: Pos) => boolean): Pos | null {
  const full = reachableFor(state, unit, Infinity);
  let target: ReachNode | null = null;
  for (const node of full.values()) {
    if (!node.canStop || !goal(node.pos)) continue;
    if (!target || node.cost < target.cost) target = node;
  }
  if (!target) return null;
  const path = pathTo(full, target.pos) ?? [];
  for (let i = path.length - 1; i >= 0; i--) {
    const node = full.get(posKey(path[i]))!;
    if (node.cost <= unit.movementLeft && node.canStop) return path[i];
  }
  return null;
}

// ------------------------------------------------------------------ archer

function archerStep(state: CombatState, unit: Unit): AiStep | null {
  const bow = rangedWeapon(unit);
  if (!bow) return meleeStep(state, unit);
  const targets = hostilesOf(state, unit).sort(weakestFirst);
  const threatened = adjacentHostiles(state, unit).length > 0;

  if (threatened && unit.movementLeft > 0) {
    if (!unit.disengaged && canUse(state, unit, 'cunningDisengage').ok) return { type: 'action', actionId: 'cunningDisengage', target: {} };
    if (unit.disengaged) {
      const spot = bestFiringSpot(state, unit, targets, true);
      if (spot) return { type: 'move', to: spot };
    }
  }
  if (!canAttackNow(state, unit)) return null;

  const goodShot = (from: Pos) =>
    targets.find((t) => weaponCanReach(state, bow, from, t.pos) && attackPreview(state, unit, t, 'ranged', from, { weapon: bow }).mode !== 'disadvantage');
  const here = goodShot(unit.pos);
  if (here) return attackStep(here);

  if (unit.movementLeft > 0) {
    const spot = bestFiringSpot(state, unit, targets, false);
    if (spot) return { type: 'move', to: spot };
  }
  const melee = meleeWeapon(unit);
  const adjacent = melee ? targets.find((t) => weaponCanReach(state, melee, unit.pos, t.pos)) : undefined;
  if (adjacent) return attackStep(adjacent);
  const any = targets.find((t) => weaponCanReach(state, bow, unit.pos, t.pos));
  if (any) return attackStep(any);
  if (unit.movementLeft > 0) {
    const advance = advanceToward(state, unit, (p) => targets.some((t) => weaponCanReach(state, bow, p, t.pos)));
    if (advance) return { type: 'move', to: advance };
  }
  return null;
}

function bestFiringSpot(state: CombatState, unit: Unit, targets: Unit[], fleeing: boolean): Pos | null {
  const bow = rangedWeapon(unit)!;
  const reach = reachableFor(state, unit);
  let best: { pos: Pos; score: number } | null = null;
  for (const node of stops(reach)) {
    if (adjacentHostiles(state, unit, node.pos).length > 0) continue;
    const visible = targets.filter((t) => weaponCanReach(state, bow, node.pos, t.pos) && gridDistance(node.pos, t.pos) <= (bow.range?.normal ?? 0));
    if (visible.length === 0) continue;
    const nearest = Math.min(...targets.map((t) => gridDistance(node.pos, t.pos)));
    let score = -Math.abs(nearest - 4) * 3 - node.cost * 0.5;
    if (targets.every((t) => hasCover(state.map, t.pos, node.pos))) score += 4;
    if (!fleeing && nearest < 2) score -= 10;
    if (!unit.disengaged) score -= opportunityThreats(state, unit, pathTo(reach, node.pos) ?? []).length * 8;
    if (!best || score > best.score) best = { pos: node.pos, score };
  }
  return best?.pos ?? null;
}

// ------------------------------------------------------------------ héros (simulation et tour automatique)

interface Plan {
  actionId: string;
  target: ActionTarget;
  pos: Pos;
  score: number;
}

const FRAGILE = new Set(['magicien']);

/** Valeur d'une action ciblée depuis `from` : dégâts attendus, soins utiles, contrôle. */
function scoreAction(state: CombatState, unit: Unit, actionId: string, target: ActionTarget, from: Pos): number {
  const d = ACTIONS[actionId];
  const p = previewAction(state, unit, actionId, target, from);
  if (!p.valid) return -Infinity;
  let score = 0;
  for (const t of p.targets) {
    if (d.heal || d.special === 'potion' || d.special === 'preserveLife') {
      if (!t.ally) continue;
      const missing = t.unit.maxHp - Math.max(0, t.unit.hp);
      const urgency = isDown(t.unit) ? 3 : t.unit.hp / t.unit.maxHp < 0.35 ? 1.5 : 0.6;
      if (missing < 4 && !isDown(t.unit)) continue;
      score += t.expected * urgency + (isDown(t.unit) ? 15 : 0);
    } else if (t.ally) {
      score -= t.expected * 1.6 + (t.chance > 0 && ACTIONS[actionId].condition ? 8 : 0);
    } else {
      const kill = t.expected >= t.unit.hp ? 4 : 0;
      score += Math.min(t.expected, t.unit.hp + 3) + kill * t.chance;
    }
  }
  if (d.special === 'sleep') {
    const pool = 22.5 + ((slotLevelFor(unit, d) ?? 1) - 1) * 9;
    let left = pool;
    for (const t of p.targets.map((x) => x.unit).filter((u) => u.type !== 'mort-vivant').sort((a, b) => a.hp - b.hp)) {
      if (t.hp > left) break;
      left -= t.hp;
      score += areHostileTo(unit, t) ? t.hp + 6 : -20;
    }
  }
  if (d.special === 'bless') score = state.round <= 2 && !unit.concentration ? 9 : 0;
  if (d.special === 'spiritGuardians') score = unit.concentration ? 0 : hostilesOf(state, unit).filter((h) => gridDistance(h.pos, from) <= 4).length * 9;
  if (d.special === 'mageArmor') score = state.round <= 1 ? 5 : 0;
  if (d.special === 'blur') score = adjacentHostiles(state, unit, from).length > 0 && !unit.concentration ? 6 : 0;
  if (d.special === 'turnUndead') score = p.targets.filter((t) => !t.ally).length * 8;
  if (d.special === 'spiritualWeapon') score += 6;
  if (d.concentration && unit.concentration && d.special !== 'bless') score -= 5;
  // Coût des emplacements et des ressources.
  const slot = slotLevelFor(unit, d) ?? 0;
  score -= slot * 5;
  if (d.resource && d.special !== 'maneuver') score -= 2;
  if (d.special === 'maneuver') score += 0.5;
  return score;
}

const areHostileTo = (a: Unit, b: Unit) => a.faction !== b.faction;

function candidateTargets(state: CombatState, unit: Unit, actionId: string): ActionTarget[] {
  const d = ACTIONS[actionId];
  if (d.target === 'none' || d.target === 'self') return [{}];
  if (d.target === 'point') {
    const pts: ActionTarget[] = hostilesOf(state, unit).map((h) => ({ pos: h.pos }));
    if (d.area?.shape === 'cone') {
      return hostilesOf(state, unit).filter((h) => gridDistance(h.pos, unit.pos) <= d.range!).map((h) => ({ pos: h.pos }));
    }
    return pts;
  }
  return state.units.filter((u) => !u.dead && (d.target === 'enemy' ? areHostileTo(unit, u) && isUp(u) : !areHostileTo(unit, u))).map((u) => ({ unitId: u.id }));
}

function positionRisk(state: CombatState, unit: Unit, pos: Pos): number {
  const adj = adjacentHostiles(state, unit, pos).length;
  const fragile = FRAGILE.has(unit.classId ?? '') || unit.classId === 'roublard';
  return adj * (fragile ? 4 : 0.5);
}

function bestPlan(state: CombatState, unit: Unit, cost: 'action' | 'bonus'): Plan | null {
  const reach = unit.movementLeft > 0 ? reachableFor(state, unit) : new Map<string, ReachNode>();
  const positions: { pos: Pos; cost: number; threats: number }[] = [{ pos: unit.pos, cost: 0, threats: 0 }];
  for (const n of stops(reach)) positions.push({ pos: n.pos, cost: n.cost, threats: -1 });
  let best: Plan | null = null;
  for (const actionId of unit.actions) {
    const d = ACTIONS[actionId];
    if (d.cost !== cost && !(cost === 'action' && d.cost === 'none' && d.special !== 'actionSurge')) continue;
    if (!canUse(state, unit, actionId).ok) continue;
    if (['dash', 'disengage', 'cunningDash', 'cunningDisengage', 'hide', 'dodge', 'actionSurge', 'secondWind'].includes(actionId)) continue;
    for (const target of candidateTargets(state, unit, actionId)) {
      // Position : d'ici si possible, sinon la meilleure case atteignable.
      let chosen: { pos: Pos; score: number } | null = null;
      for (const p of positions) {
        if (!isValidTarget(state, unit, actionId, target, p.pos)) continue;
        if (p.threats < 0) p.threats = opportunityThreats(state, unit, pathTo(reach, p.pos) ?? []).length;
        const s = -p.cost * 0.05 - positionRisk(state, unit, p.pos) - p.threats * 5;
        if (!chosen || s > chosen.score) chosen = { pos: p.pos, score: s };
        if (p.cost === 0) break;
      }
      if (!chosen) continue;
      const score = scoreAction(state, unit, actionId, target, chosen.pos) + chosen.score;
      if (score > 0.5 && (!best || score > best.score)) best = { actionId, target, pos: chosen.pos, score };
    }
  }
  return best;
}

function heroStep(state: CombatState, unit: Unit): AiStep | null {
  const hostiles = hostilesOf(state, unit);
  // Second souffle en danger.
  if (canUse(state, unit, 'secondWind').ok && unit.hp <= unit.maxHp / 2) return { type: 'action', actionId: 'secondWind', target: {} };
  // Bonus : soins d'urgence, arme spirituelle, prêtre de guerre.
  if (unit.hasBonusAction) {
    const plan = bestPlan(state, unit, 'bonus');
    if (plan && plan.score > 3 && (plan.pos.x === unit.pos.x && plan.pos.y === unit.pos.y)) return { type: 'action', actionId: plan.actionId, target: plan.target };
  }
  if (unit.hasAction || unit.attacksLeft > 0) {
    const plan = bestPlan(state, unit, 'action');
    if (plan) {
      if (plan.pos.x !== unit.pos.x || plan.pos.y !== unit.pos.y) return { type: 'move', to: plan.pos };
      return { type: 'action', actionId: plan.actionId, target: plan.target };
    }
    // Rien à portée : on avance vers l'ennemi le plus proche (les fragiles restent en retrait).
    if (unit.movementLeft > 0 && adjacentHostiles(state, unit).length === 0) {
      const melee = meleeWeapon(unit);
      const range = FRAGILE.has(unit.classId ?? '') ? 8 : melee?.reach ?? 1;
      const adv = advanceToward(state, unit, (p) => hostiles.some((h) => gridDistance(p, h.pos) <= range));
      if (adv) return { type: 'move', to: adv };
    }
    if (canUse(state, unit, 'actionSurge').ok) return null;
    if (unit.hasAction && adjacentHostiles(state, unit).length > 0 && canUse(state, unit, 'dodge').ok && unit.hp < unit.maxHp / 3) return { type: 'action', actionId: 'dodge', target: {} };
  }
  // Fougue quand des ennemis sont à portée.
  if (canUse(state, unit, 'actionSurge').ok && bestPlan(state, { ...unit, hasAction: true } as Unit, 'action')) return { type: 'action', actionId: 'actionSurge', target: {} };
  if (unit.hasBonusAction) {
    const plan = bestPlan(state, unit, 'bonus');
    if (plan && plan.score > 1) {
      if (plan.pos.x !== unit.pos.x || plan.pos.y !== unit.pos.y) return { type: 'move', to: plan.pos };
      return { type: 'action', actionId: plan.actionId, target: plan.target };
    }
  }
  // Combattants de mêlée : après l'action, on avance au contact pour le tour suivant.
  if ((unit.classId === 'guerrier' || unit.classId === 'clerc') && !unit.hasAction && unit.attacksLeft === 0 && unit.movementLeft > 0 && adjacentHostiles(state, unit).length === 0) {
    const adv = advanceToward(state, unit, (p) => hostiles.some((h) => gridDistance(p, h.pos) <= 1));
    if (adv && (adv.x !== unit.pos.x || adv.y !== unit.pos.y) && opportunityThreats(state, unit, pathTo(reachableFor(state, unit), adv) ?? []).length === 0) return { type: 'move', to: adv };
  }
  // Roublard : se désengager puis s'éloigner, ou se cacher.
  if (unit.classId === 'roublard' && unit.hasBonusAction) {
    if (adjacentHostiles(state, unit).length > 0 && canUse(state, unit, 'cunningDisengage').ok && unit.movementLeft > 0) return { type: 'action', actionId: 'cunningDisengage', target: {} };
    if (canUse(state, unit, 'hide').ok) return { type: 'action', actionId: 'hide', target: {} };
  }
  // Repli des fragiles hors de portée de mêlée.
  if (unit.movementLeft > 0 && adjacentHostiles(state, unit).length > 0 && (unit.disengaged || FRAGILE.has(unit.classId ?? ''))) {
    const reach = reachableFor(state, unit);
    let best: ReachNode | null = null;
    for (const n of stops(reach)) {
      if (adjacentHostiles(state, unit, n.pos).length > 0) continue;
      if (!unit.disengaged && opportunityThreats(state, unit, pathTo(reach, n.pos) ?? []).length > 0) continue;
      if (!best || n.cost < best.cost) best = n;
    }
    if (best) return { type: 'move', to: best.pos };
  }
  return null;
}

// ------------------------------------------------------------------ exécution

/** Applique une étape d'IA aux règles (sans animation). Renvoie faux si elle a échoué. */
export function applyAiStep(state: CombatState, unit: Unit, step: AiStep, rng: Rng): boolean {
  switch (step.type) {
    case 'move':
      return moveUnit(state, unit.id, step.to, rng) !== null;
    case 'action':
      return performAction(state, unit.id, step.actionId, step.target, rng) !== null;
    case 'aggressive':
      if (!unit.hasBonusAction) return false;
      unit.hasBonusAction = false;
      unit.movementLeft += unit.speed;
      state.log.push(`${unit.name} charge, agressif (+${unit.speed} cases).`);
      return true;
  }
}

/** Joue le tour complet de l'unité active par l'IA. */
export function playAiTurn(state: CombatState, rng: Rng, maxSteps = 16): void {
  const unit = activeUnit(state);
  for (let i = 0; i < maxSteps && state.status === 'ongoing'; i++) {
    const step = nextAiStep(state, unit);
    if (!step || !applyAiStep(state, unit, step, rng)) break;
  }
}

/** Fait jouer tout le combat par l'IA, héros compris (simulations d'équilibrage et tests). */
export function autoplay(state: CombatState, rng: Rng, maxTurns = 400): void {
  if (state.round === 0) advanceTurn(state, rng);
  for (let turn = 0; state.status === 'ongoing' && turn < maxTurns; turn++) {
    playAiTurn(state, rng);
    advanceTurn(state, rng);
  }
}

export { alliesOf };
