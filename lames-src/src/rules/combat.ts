import { resolveAttack, type AttackResult } from './attack';
import type { Rng } from './dice';
import {
  gridDistance,
  parseMap,
  pathTo,
  posKey,
  reachableCells,
  type BattleMap,
  type Pos,
  type ReachNode,
} from './grid';
import type { AbilityScores } from './abilities';
import type { Faction, Weapon } from '../data/types';
import type { Encounter } from '../data/encounters';

export interface Unit {
  id: string;
  templateId: string;
  name: string;
  faction: Faction;
  hp: number;
  maxHp: number;
  armorClass: number;
  abilities: AbilityScores;
  proficiencyBonus: number;
  speed: number;
  weapon: Weapon;
  color: number;
  glyph: string;
  pos: Pos;
  /** Cases de déplacement restantes ce tour-ci. */
  movementLeft: number;
  hasAction: boolean;
}

export type CombatStatus = 'ongoing' | 'victory' | 'defeat';

export interface CombatState {
  map: BattleMap;
  units: Unit[];
  /** Ordre de jeu (identifiants). Étape 1 : héros puis ennemis. */
  order: string[];
  turnIndex: number;
  round: number;
  status: CombatStatus;
  log: string[];
}

export function createCombat(encounter: Encounter): CombatState {
  const map = parseMap(encounter.map);
  const counters = new Map<string, number>();
  const units: Unit[] = encounter.placements.map((p) => {
    const n = (counters.get(p.template.id) ?? 0) + 1;
    counters.set(p.template.id, n);
    return {
      id: `${p.template.id}-${n}`,
      templateId: p.template.id,
      name: p.name ?? p.template.name,
      faction: p.template.faction,
      hp: p.template.maxHp,
      maxHp: p.template.maxHp,
      armorClass: p.template.armorClass,
      abilities: { ...p.template.abilities },
      proficiencyBonus: p.template.proficiencyBonus,
      speed: p.template.speed,
      weapon: p.template.weapon,
      color: p.template.color,
      glyph: p.template.glyph,
      pos: { ...p.pos },
      movementLeft: p.template.speed,
      hasAction: true,
    };
  });
  // L'initiative arrive à l'étape 2 : pour l'instant, les héros jouent d'abord.
  const order = [
    ...units.filter((u) => u.faction === 'heroes'),
    ...units.filter((u) => u.faction === 'enemies'),
  ].map((u) => u.id);
  const state: CombatState = { map, units, order, turnIndex: 0, round: 1, status: 'ongoing', log: [] };
  state.log.push(`Round 1 — au tour de ${activeUnit(state).name}.`);
  return state;
}

export const isAlive = (u: Unit): boolean => u.hp > 0;

export function getUnit(state: CombatState, id: string): Unit {
  const unit = state.units.find((u) => u.id === id);
  if (!unit) throw new Error(`Unité inconnue : ${id}`);
  return unit;
}

export function activeUnit(state: CombatState): Unit {
  return getUnit(state, state.order[state.turnIndex]);
}

export function unitAt(state: CombatState, pos: Pos): Unit | undefined {
  return state.units.find((u) => isAlive(u) && u.pos.x === pos.x && u.pos.y === pos.y);
}

export function areHostile(a: Unit, b: Unit): boolean {
  return a.faction !== b.faction;
}

/** Cases que `unit` peut atteindre avec son déplacement restant (ou `maxCost`). */
export function reachableFor(state: CombatState, unit: Unit, maxCost = unit.movementLeft): Map<string, ReachNode> {
  const blocked = new Set<string>();
  const occupied = new Set<string>();
  for (const other of state.units) {
    if (other === unit || !isAlive(other)) continue;
    occupied.add(posKey(other.pos));
    if (areHostile(unit, other)) blocked.add(posKey(other.pos));
  }
  return reachableCells(state.map, unit.pos, maxCost, { blocked, occupied });
}

/** Déplace l'unité active. Renvoie le chemin suivi, ou null si impossible. */
export function moveUnit(state: CombatState, unitId: string, dest: Pos): Pos[] | null {
  if (state.status !== 'ongoing') return null;
  const unit = getUnit(state, unitId);
  if (unit !== activeUnit(state)) return null;
  const reach = reachableFor(state, unit);
  const path = pathTo(reach, dest);
  if (!path || path.length === 0) return null;
  unit.movementLeft -= reach.get(posKey(dest))!.cost;
  unit.pos = { ...dest };
  return path;
}

export function canAttack(state: CombatState, attacker: Unit, target: Unit): boolean {
  return (
    state.status === 'ongoing' &&
    attacker === activeUnit(state) &&
    attacker.hasAction &&
    isAlive(attacker) &&
    isAlive(target) &&
    areHostile(attacker, target) &&
    gridDistance(attacker.pos, target.pos) <= attacker.weapon.reach
  );
}

/** Message du journal, par exemple : « Brunhilde attaque Gobelin 1 : 17 contre CA 15, touché ! 8 dégâts tranchants. » */
export function describeAttack(attacker: Unit, target: Unit, r: AttackResult): string {
  const head = `${attacker.name} attaque ${target.name} : ${r.total} contre CA ${r.targetAc}`;
  if (r.critical) return `${head}, coup critique ! ${r.damage} dégâts ${attacker.weapon.damageType}.`;
  if (r.hit) return `${head}, touché ! ${r.damage} dégâts ${attacker.weapon.damageType}.`;
  if (r.natural === 1) return `${head}, échec automatique (1 naturel).`;
  return `${head}, raté.`;
}

export function performAttack(state: CombatState, attackerId: string, targetId: string, rng: Rng): AttackResult | null {
  const attacker = getUnit(state, attackerId);
  const target = getUnit(state, targetId);
  if (!canAttack(state, attacker, target)) return null;
  const result = resolveAttack(attacker, target, rng);
  attacker.hasAction = false;
  target.hp = Math.max(0, target.hp - result.damage);
  state.log.push(describeAttack(attacker, target, result));
  if (!isAlive(target)) {
    state.log.push(target.faction === 'heroes' ? `${target.name} tombe à terre !` : `${target.name} est vaincu.`);
  }
  updateStatus(state);
  return result;
}

function updateStatus(state: CombatState): void {
  const heroesAlive = state.units.some((u) => u.faction === 'heroes' && isAlive(u));
  const enemiesAlive = state.units.some((u) => u.faction === 'enemies' && isAlive(u));
  // Étape 1 : un héros à 0 PV met fin au combat (les jets contre la mort viendront avec l'équipe).
  if (!heroesAlive) {
    state.status = 'defeat';
    state.log.push('Défaite… Les gobelins l’emportent.');
  } else if (!enemiesAlive) {
    state.status = 'victory';
    state.log.push('Victoire ! La route est dégagée.');
  }
}

/** Termine le tour de l'unité active et passe à la suivante encore en vie. */
export function endTurn(state: CombatState): Unit | null {
  if (state.status !== 'ongoing') return null;
  for (let i = 0; i < state.order.length; i++) {
    state.turnIndex += 1;
    if (state.turnIndex >= state.order.length) {
      state.turnIndex = 0;
      state.round += 1;
    }
    const next = activeUnit(state);
    if (isAlive(next)) {
      next.movementLeft = next.speed;
      next.hasAction = true;
      state.log.push(
        state.turnIndex === 0 || next.faction === 'heroes'
          ? `Round ${state.round} — au tour de ${next.name}.`
          : `Au tour de ${next.name}.`,
      );
      return next;
    }
  }
  return null;
}
