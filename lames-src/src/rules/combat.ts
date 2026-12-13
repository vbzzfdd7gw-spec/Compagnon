import { combineMode, resolveAttack, type AttackResult } from './attack';
import { abilityModifier, type AbilityScores } from './abilities';
import { rollD20, rollDamage, type Rng, type RollMode } from './dice';
import {
  gridDistance,
  hasCover,
  hasLineOfSight,
  moveCost,
  parseMap,
  pathTo,
  posKey,
  reachableCells,
  samePos,
  type BattleMap,
  type Pos,
  type ReachNode,
} from './grid';
import type { AiProfile, Encounter, Faction, FeatureId, Weapon } from '../data/types';

export interface Unit {
  id: string;
  templateId: string;
  name: string;
  title: string;
  faction: Faction;
  level: number;
  hp: number;
  maxHp: number;
  armorClass: number;
  abilities: AbilityScores;
  proficiencyBonus: number;
  speed: number;
  weapons: Weapon[];
  features: FeatureId[];
  ai: AiProfile;
  token: string;
  color: number;
  pos: Pos;
  initiative: number;
  /** Cases de déplacement restantes ce tour-ci. */
  movementLeft: number;
  hasAction: boolean;
  hasBonusAction: boolean;
  hasReaction: boolean;
  /** S'est désengagé ce tour-ci : pas d'attaque d'opportunité. */
  disengaged: boolean;
  /** Utilisations restantes du Second souffle. */
  secondWindUses: number;
}

export type CombatStatus = 'ongoing' | 'victory' | 'defeat';

export interface CombatState {
  map: BattleMap;
  units: Unit[];
  /** Ordre d'initiative (identifiants). */
  order: string[];
  turnIndex: number;
  round: number;
  status: CombatStatus;
  log: string[];
}

// ------------------------------------------------------------------ création

export function createCombat(encounter: Encounter, rng: Rng): CombatState {
  const map = parseMap(encounter.map);
  const counters = new Map<string, number>();
  const sameName = new Map<string, number>();
  for (const p of encounter.placements) {
    const n = p.name ?? p.template.name;
    sameName.set(n, (sameName.get(n) ?? 0) + 1);
  }
  const nameIndex = new Map<string, number>();
  const units: Unit[] = encounter.placements.map((p) => {
    const n = (counters.get(p.template.id) ?? 0) + 1;
    counters.set(p.template.id, n);
    let name = p.name ?? p.template.name;
    if ((sameName.get(name) ?? 0) > 1) {
      const i = (nameIndex.get(name) ?? 0) + 1;
      nameIndex.set(name, i);
      name = `${name} ${i}`;
    }
    const t = p.template;
    return {
      id: `${t.id}-${n}`,
      templateId: t.id,
      name,
      title: t.title,
      faction: t.faction,
      level: t.level,
      hp: t.maxHp,
      maxHp: t.maxHp,
      armorClass: t.armorClass,
      abilities: { ...t.abilities },
      proficiencyBonus: t.proficiencyBonus,
      speed: t.speed,
      weapons: t.weapons,
      features: t.features,
      ai: t.ai,
      token: t.token,
      color: t.color,
      pos: { ...p.pos },
      initiative: 0,
      movementLeft: t.speed,
      hasAction: true,
      hasBonusAction: true,
      hasReaction: true,
      disengaged: false,
      secondWindUses: t.features.includes('secondWind') ? 1 : 0,
    };
  });

  // Initiative : d20 + mod. DEX. Égalité : meilleure DEX, puis les héros d'abord.
  for (const u of units) u.initiative = rollD20(rng).natural + abilityModifier(u.abilities.DEX);
  const order = [...units]
    .sort(
      (a, b) =>
        b.initiative - a.initiative ||
        b.abilities.DEX - a.abilities.DEX ||
        (a.faction === 'heroes' ? -1 : 1) - (b.faction === 'heroes' ? -1 : 1),
    )
    .map((u) => u.id);

  const state: CombatState = { map, units, order, turnIndex: 0, round: 1, status: 'ongoing', log: [] };
  state.log.push(`Initiative : ${order.map((id) => `${getUnit(state, id).name} ${getUnit(state, id).initiative}`).join(', ')}.`);
  state.log.push(`Round 1 — au tour de ${activeUnit(state).name}.`);
  return state;
}

// ------------------------------------------------------------------ requêtes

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
  return state.units.find((u) => isAlive(u) && samePos(u.pos, pos));
}

export function areHostile(a: Unit, b: Unit): boolean {
  return a.faction !== b.faction;
}

export function hostilesOf(state: CombatState, unit: Unit): Unit[] {
  return state.units.filter((u) => isAlive(u) && areHostile(unit, u));
}

export function meleeWeapon(unit: Unit): Weapon | undefined {
  return unit.weapons.find((w) => w.kind === 'melee');
}

export function meleeReach(unit: Unit): number {
  return meleeWeapon(unit)?.reach ?? 0;
}

/** Ennemis au contact (à portée de mêlée de `unit` ou qui menacent `unit`). */
export function adjacentHostiles(state: CombatState, unit: Unit, at: Pos = unit.pos): Unit[] {
  return hostilesOf(state, unit).filter((h) => gridDistance(at, h.pos) <= Math.max(1, meleeReach(h)));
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

// ------------------------------------------------------------------ attaques

/** L'arme peut-elle atteindre la cible depuis `from` ? */
export function weaponCanReach(state: CombatState, weapon: Weapon, from: Pos, target: Pos): boolean {
  const d = gridDistance(from, target);
  if (weapon.kind === 'melee') return d <= (weapon.reach ?? 1);
  return d <= (weapon.range?.long ?? 0) && hasLineOfSight(state.map, from, target);
}

export interface AttackPreview {
  mode: RollMode;
  advantages: string[];
  disadvantages: string[];
}

/** Avantage et désavantage d'une attaque, avec leurs raisons (pour l'infobulle et le journal). */
export function attackPreview(state: CombatState, attacker: Unit, weapon: Weapon, target: Unit, from: Pos = attacker.pos): AttackPreview {
  const advantages: string[] = [];
  const disadvantages: string[] = [];
  if (weapon.kind === 'melee') {
    // Prise en tenaille : un allié de l'attaquant de l'autre côté de la cible.
    const opposite = { x: 2 * target.pos.x - from.x, y: 2 * target.pos.y - from.y };
    const flanker = unitAt(state, opposite);
    if (flanker && flanker !== attacker && !areHostile(flanker, attacker) && meleeWeapon(flanker)) {
      advantages.push('prise en tenaille');
    }
  } else {
    const threats = hostilesOf(state, attacker).filter((h) => gridDistance(from, h.pos) <= Math.max(1, meleeReach(h)));
    if (threats.length > 0) disadvantages.push('ennemi au contact');
    if (gridDistance(from, target.pos) > (weapon.range?.normal ?? 0)) disadvantages.push('longue portée');
    if (hasCover(state.map, from, target.pos)) disadvantages.push('cible à couvert');
  }
  return { mode: combineMode(advantages.length > 0, disadvantages.length > 0), advantages, disadvantages };
}

/** Meilleure arme pour frapper `target` depuis `from` (la mêlée d'abord). */
export function weaponFor(state: CombatState, attacker: Unit, target: Unit, from: Pos = attacker.pos): Weapon | undefined {
  const usable = attacker.weapons.filter((w) => weaponCanReach(state, w, from, target.pos));
  return usable.find((w) => w.kind === 'melee') ?? usable[0];
}

export function canAttack(state: CombatState, attacker: Unit, target: Unit): boolean {
  return (
    state.status === 'ongoing' &&
    attacker === activeUnit(state) &&
    attacker.hasAction &&
    isAlive(attacker) &&
    isAlive(target) &&
    areHostile(attacker, target) &&
    weaponFor(state, attacker, target) !== undefined
  );
}

export interface AttackOutcome {
  attackerId: string;
  targetId: string;
  weapon: Weapon;
  preview: AttackPreview;
  result: AttackResult;
  opportunity: boolean;
  killed: boolean;
}

function modeText(p: AttackPreview): string {
  if (p.mode === 'advantage') return ` (avantage : ${p.advantages.join(', ')})`;
  if (p.mode === 'disadvantage') return ` (désavantage : ${p.disadvantages.join(', ')})`;
  return '';
}

/** Message du journal, par exemple : « Brunhilde attaque Gobelin : 17 contre CA 15, touché ! 8 dégâts tranchants. » */
export function describeAttack(attacker: Unit, target: Unit, o: Omit<AttackOutcome, 'killed'>): string {
  const r = o.result;
  const verb = o.opportunity ? 'porte une attaque d’opportunité à' : o.weapon.kind === 'ranged' ? 'tire sur' : 'attaque';
  const head = `${attacker.name} ${verb} ${target.name}${modeText(o.preview)} : ${r.total} contre CA ${r.targetAc}`;
  if (r.critical) return `${head}, coup critique ! ${r.damage} dégâts ${o.weapon.damageType}.`;
  if (r.hit) return `${head}, touché ! ${r.damage} dégâts ${o.weapon.damageType}.`;
  if (r.natural === 1) return `${head}, échec automatique (1 naturel).`;
  return `${head}, raté.`;
}

function resolveAndApply(
  state: CombatState,
  attacker: Unit,
  target: Unit,
  weapon: Weapon,
  rng: Rng,
  opportunity: boolean,
): AttackOutcome {
  const preview = attackPreview(state, attacker, weapon, target);
  const result = resolveAttack(attacker, weapon, target, rng, preview.mode);
  target.hp = Math.max(0, target.hp - result.damage);
  const outcome = { attackerId: attacker.id, targetId: target.id, weapon, preview, result, opportunity };
  state.log.push(describeAttack(attacker, target, outcome));
  const killed = !isAlive(target);
  if (killed) {
    state.log.push(target.faction === 'heroes' ? `${target.name} tombe à terre !` : `${target.name} est vaincu.`);
  }
  updateStatus(state);
  return { ...outcome, killed };
}

export function performAttack(state: CombatState, attackerId: string, targetId: string, rng: Rng): AttackOutcome | null {
  const attacker = getUnit(state, attackerId);
  const target = getUnit(state, targetId);
  if (!canAttack(state, attacker, target)) return null;
  const weapon = weaponFor(state, attacker, target)!;
  attacker.hasAction = false;
  return resolveAndApply(state, attacker, target, weapon, rng, false);
}

// ------------------------------------------------------------------ déplacement

export type MoveEvent =
  | { type: 'step'; pos: Pos }
  | { type: 'opportunity'; outcome: AttackOutcome };

/** Ennemis qui auront une attaque d'opportunité si `unit` suit ce chemin. */
export function opportunityThreats(state: CombatState, unit: Unit, path: Pos[]): Unit[] {
  if (unit.disengaged) return [];
  const threats: Unit[] = [];
  let from = unit.pos;
  for (const step of path) {
    for (const h of hostilesOf(state, unit)) {
      if (!h.hasReaction || threats.includes(h) || !meleeWeapon(h)) continue;
      const reach = meleeReach(h);
      if (gridDistance(from, h.pos) <= reach && gridDistance(step, h.pos) > reach) threats.push(h);
    }
    from = step;
  }
  return threats;
}

/**
 * Déplace l'unité active jusqu'à `dest`. Quitter le contact d'un ennemi sans
 * s'être désengagé provoque une attaque d'opportunité (sa réaction).
 * Renvoie la suite d'événements à animer, ou null si le déplacement est impossible.
 */
export function moveUnit(state: CombatState, unitId: string, dest: Pos, rng: Rng): MoveEvent[] | null {
  if (state.status !== 'ongoing') return null;
  const unit = getUnit(state, unitId);
  if (unit !== activeUnit(state)) return null;
  const reach = reachableFor(state, unit);
  const path = pathTo(reach, dest);
  if (!path || path.length === 0) return null;

  const events: MoveEvent[] = [];
  for (const step of path) {
    if (!unit.disengaged) {
      for (const h of hostilesOf(state, unit)) {
        const weapon = meleeWeapon(h);
        if (!weapon || !h.hasReaction) continue;
        const r = weapon.reach ?? 1;
        if (gridDistance(unit.pos, h.pos) <= r && gridDistance(step, h.pos) > r) {
          h.hasReaction = false;
          events.push({ type: 'opportunity', outcome: resolveAndApply(state, h, unit, weapon, rng, true) });
          if (!isAlive(unit)) return events;
        }
      }
    }
    unit.movementLeft -= moveCost(state.map, step);
    unit.pos = { ...step };
    events.push({ type: 'step', pos: step });
  }
  return events;
}

// ------------------------------------------------------------------ actions

/** Foncer : l'action donne un déplacement supplémentaire égal à la vitesse. */
export function dash(state: CombatState, unitId: string): boolean {
  const unit = getUnit(state, unitId);
  if (state.status !== 'ongoing' || unit !== activeUnit(state) || !unit.hasAction) return false;
  unit.hasAction = false;
  unit.movementLeft += unit.speed;
  state.log.push(`${unit.name} fonce (+${unit.speed} cases de déplacement).`);
  return true;
}

/** Se désengager (action, ou action bonus avec Fuite agile) : pas d'attaque d'opportunité ce tour-ci. */
export function disengage(state: CombatState, unitId: string, asBonus = false): boolean {
  const unit = getUnit(state, unitId);
  if (state.status !== 'ongoing' || unit !== activeUnit(state) || unit.disengaged) return false;
  if (asBonus) {
    if (!unit.hasBonusAction || !unit.features.includes('nimbleEscape')) return false;
    unit.hasBonusAction = false;
    state.log.push(`${unit.name} se désengage d’un bond (Fuite agile).`);
  } else {
    if (!unit.hasAction) return false;
    unit.hasAction = false;
    state.log.push(`${unit.name} se désengage.`);
  }
  unit.disengaged = true;
  return true;
}

export function canUseSecondWind(state: CombatState, unit: Unit): boolean {
  return (
    state.status === 'ongoing' &&
    unit === activeUnit(state) &&
    unit.features.includes('secondWind') &&
    unit.secondWindUses > 0 &&
    unit.hasBonusAction
  );
}

/** Second souffle : action bonus, récupère 1d10 + niveau PV, une fois par repos. */
export function useSecondWind(state: CombatState, unitId: string, rng: Rng): number | null {
  const unit = getUnit(state, unitId);
  if (!canUseSecondWind(state, unit)) return null;
  unit.hasBonusAction = false;
  unit.secondWindUses -= 1;
  const roll = rollDamage({ count: 1, sides: 10, bonus: unit.level }, rng);
  const healed = Math.min(roll.total, unit.maxHp - unit.hp);
  unit.hp += healed;
  state.log.push(`${unit.name} utilise Second souffle : +${healed} PV (${roll.rolls[0]} + ${unit.level}).`);
  return healed;
}

// ------------------------------------------------------------------ tours

function updateStatus(state: CombatState): void {
  if (state.status !== 'ongoing') return;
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
      next.hasBonusAction = true;
      next.hasReaction = true;
      next.disengaged = false;
      state.log.push(
        state.turnIndex === 0 ? `Round ${state.round} — au tour de ${next.name}.` : `Au tour de ${next.name}.`,
      );
      return next;
    }
  }
  return null;
}
