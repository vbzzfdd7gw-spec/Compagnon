import { combineMode } from './attack';
import { abilityModifier, type Ability } from './abilities';
import { parseDice, rollD20, rollDamage, rollDice, type Rng, type RollMode } from './dice';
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
import type { ActionFx, ConditionId, DamageType, Weapon } from '../data/types';
import { weaponAbilityMod, type Combatant } from './combatant';

// ------------------------------------------------------------------ types

export interface Condition {
  id: ConditionId;
  sourceId?: string;
  /** Expire au début ou à la fin du tour de `unitId`, après `turns` occurrences. */
  expires?: { unitId: string; at: 'start' | 'end'; turns: number };
  /** Sauvegarde répétée à la fin de chacun des tours de la cible. */
  save?: { ability: Ability; dc: number };
  /** Lié à la concentration de la source. */
  concentration?: boolean;
  /** Dés et DD (Esprits gardiens). */
  dice?: string;
  dc?: number;
}

export interface Unit extends Combatant {
  id: string;
  pos: Pos;
  initiative: number;
  movementLeft: number;
  hasAction: boolean;
  hasBonusAction: boolean;
  hasReaction: boolean;
  disengaged: boolean;
  /** Attaques restantes d'une action Attaque déjà entamée. */
  attacksLeft: number;
  usedAttackAction: boolean;
  sneakUsed: boolean;
  martialUsed: boolean;
  /** A déjà joué un tour dans ce combat (Assassinat). */
  acted: boolean;
  conditions: Condition[];
  concentration: string | null;
  deathSaves: { success: number; fail: number };
  stable: boolean;
  dead: boolean;
  luck: number;
  firstShotUsed: boolean;
  /** Créatures attaquées au contact ce tour-ci (don Mobile). */
  meleeTargets: string[];
}

export type CombatStatus = 'ongoing' | 'victory' | 'defeat';

export interface CombatState {
  title: string;
  map: BattleMap;
  torches: Pos[];
  units: Unit[];
  order: string[];
  turnIndex: number;
  round: number;
  status: CombatStatus;
  log: string[];
  /** Consommables partagés par les héros (identifiant → nombre). */
  inventory: Record<string, number>;
}

export interface HitResult {
  targetId: string;
  kind: 'attack' | 'save' | 'auto' | 'heal' | 'effect';
  hit?: boolean;
  critical?: boolean;
  natural?: number;
  total?: number;
  vs?: number;
  mode?: RollMode;
  saved?: boolean;
  damage?: number;
  healed?: number;
  killed?: boolean;
  downed?: boolean;
  condition?: ConditionId;
  note?: string;
}

export interface ActionOutcome {
  actionId: string;
  actorId: string;
  fx: ActionFx;
  color?: number;
  /** Arme utilisée (pour l'animation : mêlée ou tir). */
  ranged?: boolean;
  origin: Pos;
  targetPos?: Pos;
  area?: Pos[];
  results: HitResult[];
  opportunity?: boolean;
}

export type MoveEvent = { type: 'step'; pos: Pos } | { type: 'opportunity'; outcome: ActionOutcome };

export type TurnEvent =
  | { type: 'deathSave'; unitId: string; natural: number; result: 'success' | 'fail' | 'revive' | 'stable' | 'dead' }
  | { type: 'aura'; outcome: ActionOutcome }
  | { type: 'info'; unitId: string; text: string };

// ------------------------------------------------------------------ création

export interface CombatSetup {
  title: string;
  map: string[];
  torches: Pos[];
  combatants: { combatant: Combatant; pos: Pos }[];
  inventory?: Record<string, number>;
}

export function createCombat(setup: CombatSetup, rng: Rng): CombatState {
  const map = parseMap(setup.map);
  const sameName = new Map<string, number>();
  for (const p of setup.combatants) sameName.set(p.combatant.name, (sameName.get(p.combatant.name) ?? 0) + 1);
  const nameIndex = new Map<string, number>();
  const ids = new Map<string, number>();
  const units: Unit[] = setup.combatants.map(({ combatant: c, pos }) => {
    let name = c.name;
    if ((sameName.get(name) ?? 0) > 1) {
      const i = (nameIndex.get(name) ?? 0) + 1;
      nameIndex.set(name, i);
      name = `${name} ${i}`;
    }
    const n = (ids.get(c.key) ?? 0) + 1;
    ids.set(c.key, n);
    return {
      ...c,
      name,
      abilities: { ...c.abilities },
      resources: { ...c.resources },
      slots: [...c.slots],
      id: `${c.key}-${n}`,
      pos: { ...pos },
      initiative: 0,
      movementLeft: c.speed,
      hasAction: true,
      hasBonusAction: true,
      hasReaction: true,
      disengaged: false,
      attacksLeft: 0,
      usedAttackAction: false,
      sneakUsed: false,
      martialUsed: false,
      acted: false,
      conditions: [],
      concentration: null,
      deathSaves: { success: 0, fail: 0 },
      stable: c.hp <= 0,
      dead: false,
      luck: c.mods.luck,
      firstShotUsed: false,
      meleeTargets: [],
    };
  });

  // Initiative : d20 + DEX (+ bonus). Égalité : meilleure DEX, puis les héros d'abord.
  for (const u of units) u.initiative = rollD20(rng).natural + abilityModifier(u.abilities.DEX) + u.mods.initiative;
  const order = [...units]
    .sort(
      (a, b) =>
        b.initiative - a.initiative ||
        b.abilities.DEX - a.abilities.DEX ||
        (a.faction === 'heroes' ? -1 : 1) - (b.faction === 'heroes' ? -1 : 1),
    )
    .map((u) => u.id);

  const state: CombatState = {
    title: setup.title,
    map,
    torches: setup.torches,
    units,
    order,
    turnIndex: order.length - 1,
    round: 0,
    status: 'ongoing',
    log: [],
    inventory: { ...(setup.inventory ?? {}) },
  };
  state.log.push(`Initiative : ${order.map((id) => `${getUnit(state, id).name} ${getUnit(state, id).initiative}`).join(', ')}.`);
  return state;
}

/** Lance le premier tour (à appeler juste après createCombat). */
export function startCombat(state: CombatState, rng: Rng): TurnEvent[] {
  return advanceTurn(state, rng);
}

// ------------------------------------------------------------------ requêtes

/** Conscient (PV > 0). */
export const isUp = (u: Unit): boolean => !u.dead && u.hp > 0;
/** Héros à terre (0 PV, pas encore mort). */
export const isDown = (u: Unit): boolean => !u.dead && u.hp <= 0;
/** Encore sur le plateau (vivant, même à terre). */
export const onBoard = (u: Unit): boolean => !u.dead;

export const hasCondition = (u: Unit, id: ConditionId): boolean => u.conditions.some((c) => c.id === id);

export function incapacitated(u: Unit): boolean {
  return !isUp(u) || hasCondition(u, 'asleep') || hasCondition(u, 'paralyzed');
}

export function canReact(u: Unit): boolean {
  return u.hasReaction && !incapacitated(u) && !hasCondition(u, 'shocked') && !hasCondition(u, 'turned');
}

export function getUnit(state: CombatState, id: string): Unit {
  const unit = state.units.find((u) => u.id === id);
  if (!unit) throw new Error(`Unité inconnue : ${id}`);
  return unit;
}

export function activeUnit(state: CombatState): Unit {
  return getUnit(state, state.order[Math.max(0, state.turnIndex)]);
}

export function unitAt(state: CombatState, pos: Pos): Unit | undefined {
  return state.units.find((u) => onBoard(u) && samePos(u.pos, pos));
}

export const areHostile = (a: Unit, b: Unit): boolean => a.faction !== b.faction;

/** Ennemis conscients de `unit`. */
export function hostilesOf(state: CombatState, unit: Unit): Unit[] {
  return state.units.filter((u) => isUp(u) && areHostile(unit, u));
}

export function alliesOf(state: CombatState, unit: Unit, includeSelf = false): Unit[] {
  return state.units.filter((u) => onBoard(u) && !areHostile(unit, u) && (includeSelf || u !== unit));
}

export const meleeWeapon = (unit: Unit): Weapon | undefined => unit.weapons.find((w) => w.kind === 'melee');
export const rangedWeapon = (unit: Unit): Weapon | undefined => unit.weapons.find((w) => w.kind === 'ranged');
export const meleeReach = (unit: Unit): number => meleeWeapon(unit)?.reach ?? 0;

/** Ennemis conscients qui menacent la case `at` (allonge de leur arme de mêlée). */
export function adjacentHostiles(state: CombatState, unit: Unit, at: Pos = unit.pos): Unit[] {
  return hostilesOf(state, unit).filter((h) => !incapacitated(h) && gridDistance(at, h.pos) <= Math.max(1, meleeReach(h)));
}

export function speedOf(u: Unit): number {
  if (hasCondition(u, 'immobile')) return 0;
  return Math.max(0, u.speed - (hasCondition(u, 'slowed') ? 2 : 0));
}

export function armorClassOf(u: Unit): number {
  let ac = u.armorClass;
  if (u.unarmored && hasCondition(u, 'mageArmor')) ac += 3;
  if (hasCondition(u, 'shielded')) ac += 5;
  return ac;
}

export const spellMod = (u: Unit): number => (u.spellAbility ? abilityModifier(u.abilities[u.spellAbility]) : 0);
export const spellDC = (u: Unit): number => 8 + u.proficiencyBonus + spellMod(u) + u.mods.spellDC;
export const spellAttackBonus = (u: Unit): number => u.proficiencyBonus + spellMod(u) + u.mods.attackSpell;

export function reachableFor(state: CombatState, unit: Unit, maxCost = unit.movementLeft): Map<string, ReachNode> {
  const blocked = new Set<string>();
  const occupied = new Set<string>();
  for (const other of state.units) {
    if (other === unit || !onBoard(other)) continue;
    occupied.add(posKey(other.pos));
    if (areHostile(unit, other) && isUp(other)) blocked.add(posKey(other.pos));
  }
  return reachableCells(state.map, unit.pos, maxCost, { blocked, occupied });
}

// ------------------------------------------------------------------ jets de sauvegarde

export interface SaveResult {
  natural: number;
  total: number;
  dc: number;
  success: boolean;
  auto?: boolean;
}

export function saveBonus(u: Unit, ability: Ability): number {
  return abilityModifier(u.abilities[ability]) + (u.saveProfs.includes(ability) ? u.proficiencyBonus : 0) + u.mods.saves;
}

export function rollSave(u: Unit, ability: Ability, dc: number, rng: Rng, extra = 0, advantage = false): SaveResult {
  if ((ability === 'FOR' || ability === 'DEX') && incapacitated(u)) return { natural: 0, total: 0, dc, success: false, auto: true };
  const adv = advantage || (ability === 'DEX' && hasCondition(u, 'dodging'));
  const d20 = rollD20(rng, adv ? 'advantage' : 'normal');
  let total = d20.natural + saveBonus(u, ability) + extra;
  if (hasCondition(u, 'blessed')) total += rollDice(1, 4, rng)[0];
  return { natural: d20.natural, total, dc, success: total >= dc };
}

/** Probabilité de réussir une sauvegarde (pour l'IA et les aperçus, sans Bénédiction). */
export function saveChance(u: Unit, ability: Ability, dc: number): number {
  if ((ability === 'FOR' || ability === 'DEX') && incapacitated(u)) return 0;
  const needed = dc - saveBonus(u, ability);
  const p = Math.min(1, Math.max(0, (21 - needed) / 20));
  return ability === 'DEX' && hasCondition(u, 'dodging') ? 1 - (1 - p) ** 2 : p;
}

// ------------------------------------------------------------------ états

export function addCondition(state: CombatState, target: Unit, c: Condition): void {
  if (c.id !== 'blessed' || !hasCondition(target, 'blessed')) {
    target.conditions = target.conditions.filter((x) => x.id !== c.id);
  }
  target.conditions.push(c);
  void state;
}

export function removeCondition(target: Unit, id: ConditionId): void {
  target.conditions = target.conditions.filter((c) => c.id !== id);
}

export function startConcentration(state: CombatState, unit: Unit, actionId: string): void {
  if (unit.concentration) dropConcentration(state, unit, false);
  unit.concentration = actionId;
}

export function dropConcentration(state: CombatState, unit: Unit, log = true): void {
  if (!unit.concentration) return;
  for (const u of state.units) u.conditions = u.conditions.filter((c) => !(c.concentration && c.sourceId === unit.id));
  if (log) state.log.push(`${unit.name} perd sa concentration.`);
  unit.concentration = null;
}

// ------------------------------------------------------------------ dégâts et soins

export interface DamagePart {
  amount: number;
  type: DamageType;
}

export interface DamageResult {
  dealt: number;
  killed: boolean;
  downed: boolean;
  notes: string[];
}

/** Applique des dégâts : immunités, résistances, vulnérabilités, PV temporaires, concentration, mort. */
export function applyDamage(state: CombatState, target: Unit, parts: DamagePart[], rng: Rng, critical = false): DamageResult {
  const notes: string[] = [];
  let total = 0;
  for (const p of parts) {
    if (p.amount <= 0 || target.immunities.includes(p.type)) continue;
    let a = p.amount;
    if (target.resistances.includes(p.type)) a = Math.floor(a / 2);
    if (target.vulnerabilities.includes(p.type)) a *= 2;
    total += a;
  }
  const result: DamageResult = { dealt: total, killed: false, downed: false, notes };
  if (total <= 0 || target.dead) return result;

  // Héros déjà à terre : échec(s) au jet contre la mort.
  if (isDown(target)) {
    target.stable = false;
    target.deathSaves.fail += critical ? 2 : 1;
    if (total >= target.maxHp || target.deathSaves.fail >= 3) {
      killUnit(state, target);
      result.killed = true;
    } else {
      state.log.push(`${target.name}, à terre, est frappé : ${target.deathSaves.fail} échec(s) contre la mort.`);
    }
    return result;
  }

  let rest = total;
  if (target.tempHp > 0) {
    const absorbed = Math.min(target.tempHp, rest);
    target.tempHp -= absorbed;
    rest -= absorbed;
    if (absorbed > 0) notes.push(`${absorbed} absorbés`);
  }
  const overflow = rest - target.hp;
  target.hp = Math.max(0, target.hp - rest);

  if (hasCondition(target, 'asleep')) {
    removeCondition(target, 'asleep');
    if (target.hp > 0) notes.push('réveillé');
  }
  if (hasCondition(target, 'turned')) removeCondition(target, 'turned');

  if (target.hp <= 0 && target.features.includes('undeadFortitude') && !critical && !parts.some((p) => p.type === 'radiants')) {
    const save = rollSave(target, 'CON', 5 + total, rng);
    if (save.success) {
      target.hp = 1;
      notes.push('Robustesse des morts-vivants');
      state.log.push(`${target.name} se relève malgré ses blessures (Robustesse des morts-vivants, ${save.total} contre DD ${save.dc}).`);
    }
  }

  if (target.hp <= 0) {
    if (target.faction === 'heroes' && overflow < target.maxHp) {
      target.deathSaves = { success: 0, fail: 0 };
      target.stable = false;
      target.conditions = target.conditions.filter((c) => c.id === 'mageArmor');
      if (target.concentration) dropConcentration(state, target);
      result.downed = true;
      state.log.push(`${target.name} tombe à terre, inconscient !`);
    } else {
      killUnit(state, target);
      result.killed = true;
    }
  } else if (target.concentration && rest > 0) {
    const dc = Math.max(10, Math.floor(total / 2));
    const save = rollSave(target, 'CON', dc, rng, target.mods.concentration, target.mods.concentrationAdvantage > 0);
    if (!save.success) {
      notes.push('concentration perdue');
      dropConcentration(state, target);
    }
  }
  updateStatus(state);
  return result;
}

function killUnit(state: CombatState, u: Unit): void {
  u.hp = 0;
  u.dead = true;
  u.conditions = [];
  if (u.concentration) dropConcentration(state, u, false);
  state.log.push(u.faction === 'heroes' ? `${u.name} est mort…` : `${u.name} est vaincu.`);
  updateStatus(state);
}

/** Soigne une créature (relève un héros à terre). Renvoie les PV rendus. */
export function applyHeal(state: CombatState, target: Unit, amount: number): number {
  if (target.dead || amount <= 0) return 0;
  const before = target.hp;
  target.hp = Math.min(target.maxHp, target.hp + amount);
  if (before <= 0 && target.hp > 0) {
    target.deathSaves = { success: 0, fail: 0 };
    target.stable = false;
    state.log.push(`${target.name} se relève !`);
  }
  return target.hp - before;
}

// ------------------------------------------------------------------ attaques

export interface AttackPreview {
  mode: RollMode;
  advantages: string[];
  disadvantages: string[];
}

/** Avantage et désavantage d'une attaque, avec leurs raisons. */
export function attackPreview(
  state: CombatState,
  attacker: Unit,
  target: Unit,
  kind: 'melee' | 'ranged',
  from: Pos = attacker.pos,
  opts: { weapon?: Weapon; normalRange?: number } = {},
): AttackPreview {
  const adv: string[] = [];
  const dis: string[] = [];
  const dist = gridDistance(from, target.pos);
  if (kind === 'melee') {
    const opposite = { x: 2 * target.pos.x - from.x, y: 2 * target.pos.y - from.y };
    const flanker = unitAt(state, opposite);
    if (flanker && flanker !== attacker && !areHostile(flanker, attacker) && !incapacitated(flanker) && meleeWeapon(flanker)) adv.push('prise en tenaille');
  } else {
    const threats = hostilesOf(state, attacker).filter((h) => !incapacitated(h) && gridDistance(from, h.pos) <= Math.max(1, meleeReach(h)));
    if (threats.length > 0) dis.push('ennemi au contact');
    const normal = opts.normalRange ?? opts.weapon?.range?.normal ?? Infinity;
    if (dist > normal && !attacker.mods.sharpshooter) dis.push('longue portée');
    if (hasCover(state.map, from, target.pos) && !attacker.mods.sharpshooter) dis.push('cible à couvert');
    if (opts.weapon?.firstShotAdvantage && !attacker.firstShotUsed) adv.push('premier tir');
  }
  if (hasCondition(target, 'asleep')) adv.push('cible endormie');
  if (hasCondition(target, 'paralyzed')) adv.push('cible paralysée');
  if (hasCondition(target, 'prone')) (dist <= 1 ? adv : dis).push('cible à terre');
  if (hasCondition(target, 'guided')) adv.push('éclair traçant');
  if (hasCondition(attacker, 'hidden')) adv.push('caché');
  if (attacker.features.includes('assassinate') && !target.acted) adv.push('assassinat');
  if (attacker.features.includes('packTactics') && alliesOf(state, attacker).some((a) => isUp(a) && !incapacitated(a) && gridDistance(a.pos, target.pos) <= 1)) adv.push('tactique de groupe');
  if (hasCondition(attacker, 'prone')) dis.push('à terre');
  if (hasCondition(attacker, 'frightened')) dis.push('effrayé');
  if (hasCondition(target, 'dodging') && !incapacitated(target)) dis.push('esquive');
  if (hasCondition(target, 'blurred')) dis.push('flou');
  if (hasCondition(target, 'hidden')) dis.push('cible cachée');
  return { mode: combineMode(adv.length > 0, dis.length > 0), advantages: adv, disadvantages: dis };
}

export function modeText(p: AttackPreview): string {
  if (p.mode === 'advantage') return ` (avantage : ${p.advantages.join(', ')})`;
  if (p.mode === 'disadvantage') return ` (désavantage : ${p.disadvantages.join(', ')})`;
  return '';
}

/** L'arme peut-elle atteindre la cible depuis `from` ? */
export function weaponCanReach(state: CombatState, weapon: Weapon, from: Pos, target: Pos): boolean {
  const d = gridDistance(from, target);
  if (weapon.kind === 'melee') return d <= (weapon.reach ?? 1);
  return d > 0 && d <= (weapon.range?.long ?? 0) && hasLineOfSight(state.map, from, target);
}

/** Meilleure arme pour frapper `target` depuis `from` (la mêlée d'abord). */
export function weaponFor(state: CombatState, attacker: Unit, target: Unit, from: Pos = attacker.pos): Weapon | undefined {
  const usable = attacker.weapons.filter((w) => weaponCanReach(state, w, from, target.pos));
  return usable.find((w) => w.kind === 'melee') ?? usable[0];
}

export function weaponAttackBonus(u: Unit, w: Weapon): number {
  return weaponAbilityMod(u.abilities, w) + u.proficiencyBonus + (w.magic ?? 0) + (w.kind === 'melee' ? u.mods.attackMelee : u.mods.attackRanged);
}

export function weaponDamageBonus(u: Unit, w: Weapon): number {
  const duel = w.kind === 'melee' && !w.twoHanded && u.features.includes('dueling') ? 2 : 0;
  return weaponAbilityMod(u.abilities, w) + (w.magic ?? 0) + duel + (w.kind === 'melee' ? u.mods.damageMelee : u.mods.damageRanged);
}

/** Plus petit d20 naturel qui fait un critique. */
export function critThreshold(u: Unit): number {
  return 20 - (u.features.includes('improvedCritical') ? 1 : 0) - u.mods.critRange;
}

/** Probabilité de toucher. */
export function hitProbability(bonus: number, ac: number, mode: RollMode, critMin = 20): number {
  const needed = Math.min(critMin, Math.max(2, ac - bonus));
  const single = (21 - needed) / 20;
  if (mode === 'advantage') return 1 - (1 - single) ** 2;
  if (mode === 'disadvantage') return single ** 2;
  return single;
}

export interface AttackRoll {
  natural: number;
  rolls: number[];
  total: number;
  ac: number;
  hit: boolean;
  critical: boolean;
  mode: RollMode;
  notes: string[];
}

/**
 * Jet d'attaque générique. Applique Bénédiction, Chance, Bouclier (réaction
 * automatique de la cible) et les critiques automatiques au contact contre une
 * cible endormie ou paralysée.
 */
export function rollAttack(state: CombatState, attacker: Unit, target: Unit, bonus: number, preview: AttackPreview, rng: Rng, kind: 'melee' | 'ranged'): AttackRoll {
  const notes: string[] = [];
  const critMin = critThreshold(attacker);
  const roll = () => {
    const d20 = rollD20(rng, preview.mode);
    let total = d20.natural + bonus;
    if (hasCondition(attacker, 'blessed')) total += rollDice(1, 4, rng)[0];
    return { d20, total };
  };
  let { d20, total } = roll();
  const hits = (nat: number, tot: number) => nat >= critMin || (nat !== 1 && tot >= armorClassOf(target));
  if (!hits(d20.natural, total) && attacker.luck > 0) {
    attacker.luck -= 1;
    notes.push('chance');
    ({ d20, total } = roll());
  }
  let critical = d20.natural >= critMin;
  let hit = hits(d20.natural, total);
  // Bouclier : +5 CA en réaction si cela fait rater l'attaque.
  if (hit && !critical && target.actions.includes('shield') && canReact(target) && total < armorClassOf(target) + 5) {
    const slot = target.slots.findIndex((n) => n > 0);
    if (slot >= 0) {
      target.slots[slot] -= 1;
      target.hasReaction = false;
      addCondition(state, target, { id: 'shielded', sourceId: target.id, expires: { unitId: target.id, at: 'start', turns: 1 } });
      notes.push('Bouclier');
      state.log.push(`${target.name} lance Bouclier en réaction (+5 CA).`);
      hit = false;
    }
  }
  if (hit && kind === 'melee' && gridDistance(attacker.pos, target.pos) <= 1 && (hasCondition(target, 'asleep') || hasCondition(target, 'paralyzed'))) critical = true;
  if (hasCondition(target, 'guided')) removeCondition(target, 'guided');
  if (hasCondition(attacker, 'hidden')) removeCondition(attacker, 'hidden');
  return { natural: d20.natural, rolls: d20.rolls, total, ac: armorClassOf(target), hit, critical, mode: preview.mode, notes };
}

/** Lance une expression de dés (« 2d6+1 ») en doublant les dés en cas de critique. */
export function rollExpr(expr: string, rng: Rng, critical = false): number {
  return rollDamage(expr, rng, critical).total;
}

/** Dés d'attaque sournoise du roublard. */
export const sneakDice = (u: Unit): number => Math.ceil(u.level / 2);

function sneakApplies(state: CombatState, attacker: Unit, target: Unit, weapon: Weapon, mode: RollMode): boolean {
  if (!attacker.features.includes('sneakAttack') || attacker.sneakUsed) return false;
  if (!(weapon.finesse || weapon.kind === 'ranged')) return false;
  if (mode === 'advantage') return true;
  if (mode === 'disadvantage') return false;
  return alliesOf(state, attacker).some((a) => isUp(a) && !incapacitated(a) && gridDistance(a.pos, target.pos) <= 1);
}

export interface WeaponAttackOptions {
  opportunity?: boolean;
  /** Manœuvre du Maître de guerre. */
  maneuver?: { save: Ability; condition: ConditionId };
  actionId?: string;
}

/** Attaque avec une arme, dégâts et effets compris. */
export function weaponAttack(state: CombatState, attacker: Unit, target: Unit, weapon: Weapon, rng: Rng, opts: WeaponAttackOptions = {}): ActionOutcome {
  const preview = attackPreview(state, attacker, target, weapon.kind, attacker.pos, { weapon });
  const bonus = weaponAttackBonus(attacker, weapon);
  const roll = rollAttack(state, attacker, target, bonus, preview, rng, weapon.kind);
  if (weapon.kind === 'ranged') attacker.firstShotUsed = true;
  if (weapon.kind === 'melee' && !attacker.meleeTargets.includes(target.id)) attacker.meleeTargets.push(target.id);
  const res: HitResult = { targetId: target.id, kind: 'attack', hit: roll.hit, critical: roll.critical, natural: roll.natural, total: roll.total, vs: roll.ac, mode: roll.mode };
  const verb = opts.opportunity ? 'porte une attaque d’opportunité à' : weapon.kind === 'ranged' ? 'tire sur' : 'attaque';
  const label = opts.maneuver ? ` (${opts.maneuver.condition === 'prone' ? 'Attaque renversante' : 'Attaque menaçante'})` : '';
  const head = `${attacker.name} ${verb} ${target.name}${label}${modeText(preview)} : ${roll.total} contre CA ${roll.ac}`;
  const extraNotes = roll.notes.filter((n) => n !== 'Bouclier').map((n) => ` [${n}]`).join('');
  if (!roll.hit) {
    state.log.push(`${head}${extraNotes}, ${roll.natural === 1 ? 'échec automatique (1 naturel)' : 'raté'}.`);
    if (roll.notes.includes('Bouclier')) res.note = 'Bouclier !';
    return outcomeOf(opts.actionId ?? 'attack', attacker, target, [res], weapon, opts.opportunity);
  }
  const crit = roll.critical;
  const expr = parseDice(weapon.damageDice);
  const parts: DamagePart[] = [{ amount: rollDamage({ ...expr, bonus: expr.bonus + weaponDamageBonus(attacker, weapon) }, rng, crit).total, type: weapon.damageType }];
  const extras: string[] = [];
  if (weapon.extraDamage) parts.push({ amount: rollExpr(weapon.extraDamage.dice, rng, crit), type: weapon.extraDamage.type });
  if (sneakApplies(state, attacker, target, weapon, roll.mode)) {
    attacker.sneakUsed = true;
    let dice = sneakDice(attacker);
    const isolated = !alliesOf(state, target).some((a) => isUp(a) && gridDistance(a.pos, target.pos) <= 1);
    if (isolated) dice += attacker.mods.sneakIsolated;
    parts.push({ amount: rollExpr(`${dice}d6`, rng, crit), type: weapon.damageType });
    if (attacker.mods.sneakPoison > 0) parts.push({ amount: rollExpr(`${attacker.mods.sneakPoison}d4`, rng, crit), type: 'poison' });
    extras.push('attaque sournoise');
  }
  if (attacker.features.includes('martialAdvantage') && !attacker.martialUsed && alliesOf(state, attacker).some((a) => isUp(a) && gridDistance(a.pos, target.pos) <= 1)) {
    attacker.martialUsed = true;
    parts.push({ amount: rollExpr('2d6', rng, crit), type: weapon.damageType });
    extras.push('avantage martial');
  }
  if (opts.maneuver) parts.push({ amount: rollExpr('1d8', rng, crit), type: weapon.damageType });
  if (uncannyDodge(state, target) < 1) {
    for (const p of parts) p.amount = Math.floor(p.amount / 2);
    extras.push('esquive instinctive');
  }
  const mark = state.log.length;
  const dmg = applyDamage(state, target, parts, rng, crit);
  res.damage = dmg.dealt;
  res.killed = dmg.killed;
  res.downed = dmg.downed;
  if (dmg.notes.length) extras.push(...dmg.notes);
  const types = [...new Set(parts.map((p) => p.type))].join(' et ');
  state.log.splice(mark, 0, `${head}${extraNotes}, ${crit ? 'coup critique' : 'touché'} ! ${dmg.dealt} dégâts ${types}${extras.length ? ` (${extras.join(', ')})` : ''}.`);
  if (isUp(target)) {
    if (opts.maneuver) {
      const dc = 8 + attacker.proficiencyBonus + Math.max(abilityModifier(attacker.abilities.FOR), abilityModifier(attacker.abilities.DEX));
      const save = rollSave(target, opts.maneuver.save, dc, rng);
      if (!save.success) applyManeuverCondition(state, attacker, target, opts.maneuver.condition);
      else state.log.push(`${target.name} résiste (${save.total} contre DD ${dc}).`);
    }
    if (attacker.features.includes('knockdown') && !hasCondition(target, 'prone')) {
      const save = rollSave(target, 'FOR', 11, rng);
      if (!save.success) {
        addCondition(state, target, { id: 'prone' });
        state.log.push(`${target.name} est renversé (${save.total} contre DD 11).`);
        res.condition = 'prone';
      }
    }
    if (opts.opportunity && attacker.mods.sentinel > 0) {
      addCondition(state, target, { id: 'immobile', sourceId: attacker.id, expires: { unitId: target.id, at: 'end', turns: 1 } });
      target.movementLeft = 0;
      state.log.push(`${target.name} est stoppé net (Sentinelle).`);
    }
  }
  if (opts.maneuver && hasCondition(target, opts.maneuver.condition)) res.condition = opts.maneuver.condition;
  return outcomeOf(opts.actionId ?? 'attack', attacker, target, [res], weapon, opts.opportunity);
}

function applyManeuverCondition(state: CombatState, attacker: Unit, target: Unit, id: ConditionId): void {
  if (id === 'prone') {
    addCondition(state, target, { id: 'prone' });
    state.log.push(`${target.name} tombe à terre.`);
  } else {
    addCondition(state, target, { id, sourceId: attacker.id, expires: { unitId: attacker.id, at: 'end', turns: 2 } });
    state.log.push(`${target.name} est effrayé.`);
  }
}

function outcomeOf(actionId: string, attacker: Unit, target: Unit, results: HitResult[], weapon: Weapon, opportunity?: boolean): ActionOutcome {
  return {
    actionId,
    actorId: attacker.id,
    fx: weapon.kind === 'ranged' ? 'arrow' : 'slash',
    ranged: weapon.kind === 'ranged',
    origin: { ...attacker.pos },
    targetPos: { ...target.pos },
    results,
    opportunity,
  };
}

/** Esquive instinctive (roublard niv. 5) : réaction qui divise par deux les dégâts d'une attaque. */
export function uncannyDodge(state: CombatState, target: Unit): number {
  if (target.features.includes('uncannyDodge') && canReact(target)) {
    target.hasReaction = false;
    state.log.push(`${target.name} esquive à moitié le coup (Esquive instinctive).`);
    return 0.5;
  }
  return 1;
}

// ------------------------------------------------------------------ déplacement

/** Ennemis qui auront une attaque d'opportunité si `unit` suit ce chemin. */
export function opportunityThreats(state: CombatState, unit: Unit, path: Pos[]): Unit[] {
  if (unit.disengaged) return [];
  const threats: Unit[] = [];
  let from = unit.pos;
  for (const step of path) {
    for (const h of hostilesOf(state, unit)) {
      if (threats.includes(h) || !canProvoke(unit, h)) continue;
      const reach = meleeReach(h);
      if (gridDistance(from, h.pos) <= reach && gridDistance(step, h.pos) > reach) threats.push(h);
    }
    from = step;
  }
  return threats;
}

function canProvoke(mover: Unit, h: Unit): boolean {
  if (!meleeWeapon(h) || !canReact(h)) return false;
  if (mover.mods.mobile > 0 && mover.meleeTargets.includes(h.id)) return false;
  return true;
}

/**
 * Déplace l'unité active jusqu'à `dest`. Quitter l'allonge d'un ennemi sans
 * s'être désengagé provoque une attaque d'opportunité.
 */
export function moveUnit(state: CombatState, unitId: string, dest: Pos, rng: Rng): MoveEvent[] | null {
  if (state.status !== 'ongoing') return null;
  const unit = getUnit(state, unitId);
  if (unit !== activeUnit(state) || incapacitated(unit)) return null;
  const path = pathTo(reachableFor(state, unit), dest);
  if (!path || path.length === 0) return null;

  const events: MoveEvent[] = [];
  for (const step of path) {
    if (!unit.disengaged) {
      for (const h of hostilesOf(state, unit)) {
        const weapon = meleeWeapon(h);
        if (!weapon || !canProvoke(unit, h)) continue;
        const r = weapon.reach ?? 1;
        if (gridDistance(unit.pos, h.pos) <= r && gridDistance(step, h.pos) > r) {
          h.hasReaction = false;
          events.push({ type: 'opportunity', outcome: weaponAttack(state, h, unit, weapon, rng, { opportunity: true }) });
          if (!isUp(unit) || unit.movementLeft <= 0 || state.status !== 'ongoing') return events;
        }
      }
    }
    unit.movementLeft -= moveCost(state.map, step);
    unit.pos = { ...step };
    events.push({ type: 'step', pos: step });
  }
  return events;
}

// ------------------------------------------------------------------ fin de combat

export function updateStatus(state: CombatState): void {
  if (state.status !== 'ongoing') return;
  const heroesUp = state.units.some((u) => u.faction === 'heroes' && isUp(u));
  const enemiesLeft = state.units.some((u) => u.faction === 'enemies' && !u.dead);
  if (!heroesUp) {
    state.status = 'defeat';
    state.log.push('Défaite… L’équipe est terrassée.');
  } else if (!enemiesLeft) {
    state.status = 'victory';
    state.log.push('Victoire !');
  }
}

// ------------------------------------------------------------------ tours

function tickConditions(state: CombatState, unitId: string, at: 'start' | 'end', events: TurnEvent[]): void {
  for (const u of state.units) {
    const kept: Condition[] = [];
    for (const c of u.conditions) {
      if (c.expires && c.expires.unitId === unitId && c.expires.at === at) {
        c.expires.turns -= 1;
        if (c.expires.turns <= 0) {
          if (c.id === 'spiritualWeapon') events.push({ type: 'info', unitId: u.id, text: 'L’arme spirituelle se dissipe.' });
          continue;
        }
      }
      kept.push(c);
    }
    u.conditions = kept;
  }
}

function startOfTurn(state: CombatState, unit: Unit, rng: Rng): { events: TurnEvent[]; canAct: boolean } {
  const events: TurnEvent[] = [];
  for (const u of state.units) {
    u.sneakUsed = false;
    u.martialUsed = false;
  }
  tickConditions(state, unit.id, 'start', events);
  unit.movementLeft = speedOf(unit);
  unit.hasAction = true;
  unit.hasBonusAction = true;
  unit.hasReaction = true;
  unit.disengaged = false;
  unit.attacksLeft = 0;
  unit.usedAttackAction = false;
  unit.meleeTargets = [];
  unit.acted = true;

  if (isDown(unit)) {
    if (unit.stable) return { events, canAct: false };
    const d20 = rollD20(rng).natural;
    let result: 'success' | 'fail' | 'revive' | 'stable' | 'dead';
    if (d20 === 20) {
      unit.hp = 1;
      unit.deathSaves = { success: 0, fail: 0 };
      result = 'revive';
      state.log.push(`${unit.name} fait un 20 naturel et se relève avec 1 PV !`);
    } else {
      if (d20 >= 10) unit.deathSaves.success += 1;
      else unit.deathSaves.fail += d20 === 1 ? 2 : 1;
      result = d20 >= 10 ? 'success' : 'fail';
      state.log.push(`${unit.name} fait un jet contre la mort : ${d20} (${unit.deathSaves.success} réussite(s), ${unit.deathSaves.fail} échec(s)).`);
      if (unit.deathSaves.fail >= 3) {
        killUnit(state, unit);
        result = 'dead';
      } else if (unit.deathSaves.success >= 3) {
        unit.stable = true;
        result = 'stable';
        state.log.push(`${unit.name} est stabilisé.`);
      }
    }
    events.push({ type: 'deathSave', unitId: unit.id, natural: d20, result });
    if (result !== 'revive') return { events, canAct: false };
    unit.movementLeft = speedOf(unit);
  }

  // Esprits gardiens : dégâts radiants au début du tour dans l'aura.
  for (const caster of state.units) {
    const aura = caster.conditions.find((c) => c.id === 'spiritGuardians');
    if (!aura || !isUp(caster) || !areHostile(caster, unit) || !isUp(unit)) continue;
    if (gridDistance(caster.pos, unit.pos) > 3) continue;
    const save = rollSave(unit, 'SAG', aura.dc ?? 13, rng);
    const raw = rollExpr(aura.dice ?? '3d8', rng);
    const amount = save.success ? Math.floor(raw / 2) : raw;
    const dmg = applyDamage(state, unit, [{ amount, type: 'radiants' }], rng);
    state.log.push(`Les esprits gardiens de ${caster.name} frappent ${unit.name} : ${dmg.dealt} dégâts radiants${save.success ? ' (sauvegarde réussie)' : ''}.`);
    unit.movementLeft = Math.floor(unit.movementLeft / 2);
    events.push({
      type: 'aura',
      outcome: { actionId: 'spiritGuardians', actorId: caster.id, fx: 'bolt', color: 0xfff0a0, origin: { ...caster.pos }, targetPos: { ...unit.pos }, results: [{ targetId: unit.id, kind: 'save', saved: save.success, damage: dmg.dealt, killed: dmg.killed }] },
    });
    if (!isUp(unit) || state.status !== 'ongoing') return { events, canAct: false };
  }

  if (incapacitated(unit)) {
    events.push({ type: 'info', unitId: unit.id, text: hasCondition(unit, 'asleep') ? `${unit.name} dort.` : `${unit.name} est paralysé.` });
    state.log.push(hasCondition(unit, 'asleep') ? `${unit.name} dort profondément.` : `${unit.name} est paralysé et ne peut pas agir.`);
    return { events, canAct: false };
  }
  if (hasCondition(unit, 'prone')) {
    removeCondition(unit, 'prone');
    unit.movementLeft = Math.max(0, unit.movementLeft - Math.ceil(unit.speed / 2));
    state.log.push(`${unit.name} se relève (moitié de son déplacement).`);
    events.push({ type: 'info', unitId: unit.id, text: 'Se relève' });
  }
  return { events, canAct: true };
}

function endOfTurn(state: CombatState, unit: Unit, rng: Rng, events: TurnEvent[]): void {
  for (const c of [...unit.conditions]) {
    if (!c.save || !isUp(unit)) continue;
    const save = rollSave(unit, c.save.ability, c.save.dc, rng);
    if (save.success) {
      unit.conditions = unit.conditions.filter((x) => x !== c);
      state.log.push(`${unit.name} se libère (${save.total} contre DD ${save.dc}).`);
      events.push({ type: 'info', unitId: unit.id, text: 'Libéré' });
    }
  }
  tickConditions(state, unit.id, 'end', events);
}

/**
 * Termine le tour de l'unité active et passe aux suivantes jusqu'à une unité
 * capable d'agir (les créatures à terre, endormies ou paralysées passent leur tour).
 */
export function advanceTurn(state: CombatState, rng: Rng): TurnEvent[] {
  const events: TurnEvent[] = [];
  if (state.status !== 'ongoing') return events;
  if (state.round > 0) endOfTurn(state, activeUnit(state), rng, events);
  for (let guard = 0; guard < state.order.length * 3 && state.status === 'ongoing'; guard++) {
    state.turnIndex += 1;
    if (state.turnIndex >= state.order.length) {
      state.turnIndex = 0;
      state.round += 1;
    }
    const next = activeUnit(state);
    if (next.dead) continue;
    state.log.push(state.turnIndex === 0 ? `Round ${state.round} — au tour de ${next.name}.` : `Au tour de ${next.name}.`);
    const start = startOfTurn(state, next, rng);
    events.push(...start.events);
    if (start.canAct) return events;
    if (state.status !== 'ongoing') return events;
    endOfTurn(state, next, rng, events);
  }
  return events;
}

/** Alias historique. */
export const endTurn = advanceTurn;

export { hasLineOfSight };
