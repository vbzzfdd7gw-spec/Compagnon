import { gridDistance, hasCover, pathTo, posKey, type Pos, type ReachNode } from './grid';
import type { Rng } from './dice';
import {
  activeUnit,
  adjacentHostiles,
  dash,
  disengage,
  endTurn,
  moveUnit,
  performAttack,
  useSecondWind,
  attackPreview,
  canUseSecondWind,
  hostilesOf,
  meleeWeapon,
  reachableFor,
  weaponCanReach,
  weaponFor,
  type CombatState,
  type Unit,
} from './combat';

/** Une étape du tour d'une IA. La scène exécute les étapes une à une, en les animant. */
export type AiStep =
  | { type: 'move'; to: Pos }
  | { type: 'attack'; targetId: string }
  | { type: 'disengage'; asBonus: boolean }
  | { type: 'dash' }
  | { type: 'secondWind' };

const weakestFirst = (a: Unit, b: Unit) => a.hp - b.hp || a.armorClass - b.armorClass;

/** Prochaine étape du tour de `unit`, ou null quand il a fini. */
export function nextAiStep(state: CombatState, unit: Unit): AiStep | null {
  if (state.status !== 'ongoing' || hostilesOf(state, unit).length === 0) return null;
  return unit.ai === 'archer' ? archerStep(state, unit) : meleeStep(state, unit);
}

/** Cases où l'unité peut s'arrêter ce tour-ci (hors case actuelle). */
function stops(reach: Map<string, ReachNode>): ReachNode[] {
  return [...reach.values()].filter((n) => n.canStop && n.cost > 0);
}

// ------------------------------------------------------------------ mêlée

function meleeStep(state: CombatState, unit: Unit): AiStep | null {
  // Second souffle quand la situation devient critique.
  if (canUseSecondWind(state, unit) && unit.hp <= unit.maxHp / 2) return { type: 'secondWind' };

  const weapon = meleeWeapon(unit);
  if (!weapon) return null;
  const reachLen = weapon.reach ?? 1;
  const targets = hostilesOf(state, unit).sort(weakestFirst);

  // 1. Au contact : on frappe le plus faible.
  if (unit.hasAction) {
    const inReach = targets.filter((t) => gridDistance(unit.pos, t.pos) <= reachLen);
    if (inReach.length > 0) return { type: 'attack', targetId: inReach[0].id };
  }
  if (!unit.hasAction || unit.movementLeft <= 0) return null;
  // Déjà au contact d'un ennemi, sans action : on reste (pas d'attaque d'opportunité gratuite).
  if (adjacentHostiles(state, unit).length > 0) return null;

  // 2. Peut-on arriver au contact ce tour-ci ? On préfère la prise en tenaille.
  const reach = reachableFor(state, unit);
  for (const target of targets) {
    let best: { node: ReachNode; score: number } | null = null;
    for (const node of stops(reach)) {
      if (gridDistance(node.pos, target.pos) > reachLen) continue;
      const flank = attackPreview(state, unit, weapon, target, node.pos).mode === 'advantage' ? 10 : 0;
      const score = flank - node.cost;
      if (!best || score > best.score) best = { node, score };
    }
    if (best) return { type: 'move', to: best.node.pos };
  }

  // 3. Trop loin : on avance au plus près, et on fonce si ça ne suffit pas.
  const advance = advanceToward(state, unit, (p) => targets.some((t) => gridDistance(p, t.pos) <= reachLen));
  if (advance) return { type: 'move', to: advance };
  if (unit.hasAction && unit.movementLeft < unit.speed) return { type: 'dash' };
  return null;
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
  const bow = unit.weapons.find((w) => w.kind === 'ranged');
  if (!bow) return meleeStep(state, unit);
  const targets = hostilesOf(state, unit).sort(weakestFirst);
  const threatened = adjacentHostiles(state, unit).length > 0;

  // 1. Au contact : Fuite agile (action bonus) puis on recule.
  if (threatened && unit.movementLeft > 0) {
    if (!unit.disengaged && unit.hasBonusAction && unit.features.includes('nimbleEscape')) {
      return { type: 'disengage', asBonus: true };
    }
    if (unit.disengaged) {
      const spot = bestFiringSpot(state, unit, targets, true);
      if (spot) return { type: 'move', to: spot };
    }
  }

  if (!unit.hasAction) return null;

  // 2. Tir possible d'ici dans de bonnes conditions ?
  const goodShot = (from: Pos) =>
    targets.find((t) => weaponCanReach(state, bow, from, t.pos) && attackPreview(state, unit, bow, t, from).mode !== 'disadvantage');
  const here = goodShot(unit.pos);
  if (here) return { type: 'attack', targetId: here.id };

  // 3. Se placer pour tirer.
  if (unit.movementLeft > 0) {
    const spot = bestFiringSpot(state, unit, targets, false);
    if (spot) return { type: 'move', to: spot };
  }

  // 4. Sinon, tirer quand même (même avec désavantage) ou frapper au contact.
  const any = targets.find((t) => weaponFor(state, unit, t) !== undefined);
  if (any) return { type: 'attack', targetId: any.id };

  // 5. Aucune ligne de vue : on avance pour en trouver une.
  if (unit.movementLeft > 0) {
    const advance = advanceToward(state, unit, (p) => targets.some((t) => weaponCanReach(state, bow, p, t.pos)));
    if (advance) return { type: 'move', to: advance };
  }
  return null;
}

/**
 * Case d'où tirer : ligne de vue, pas d'ennemi au contact, portée normale,
 * à bonne distance (3 à 5 cases) et si possible derrière un obstacle bas.
 */
function bestFiringSpot(state: CombatState, unit: Unit, targets: Unit[], fleeing: boolean): Pos | null {
  const bow = unit.weapons.find((w) => w.kind === 'ranged')!;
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
    if (!best || score > best.score) best = { pos: node.pos, score };
  }
  return best?.pos ?? null;
}

/** Fait jouer toute une partie par l'IA, héros compris (simulations d'équilibrage et tests). */
export function autoplay(state: CombatState, rng: Rng, maxTurns = 200): void {
  for (let turn = 0; state.status === 'ongoing' && turn < maxTurns; turn++) {
    const unit = activeUnit(state);
    for (let i = 0; i < 10; i++) {
      const step = nextAiStep(state, unit);
      if (!step || !applyAiStep(state, unit, step, rng)) break;
    }
    endTurn(state);
  }
}

/** Applique une étape d'IA aux règles (sans animation). Renvoie faux si elle a échoué. */
export function applyAiStep(state: CombatState, unit: Unit, step: AiStep, rng: Rng): boolean {
  switch (step.type) {
    case 'move':
      return moveUnit(state, unit.id, step.to, rng) !== null;
    case 'attack':
      return performAttack(state, unit.id, step.targetId, rng) !== null;
    case 'disengage':
      return disengage(state, unit.id, step.asBonus);
    case 'dash':
      return dash(state, unit.id);
    case 'secondWind':
      return useSecondWind(state, unit.id, rng) !== null;
  }
}
