import { ACTIONS } from '../data/actions';
import type { ActionDef, ConditionId } from '../data/types';
import { abilityModifier } from './abilities';
import { averageDice, parseDice, rollD20, type Rng } from './dice';
import { gridDistance, hasLineOfSight, inBounds, isWalkable, type Pos } from './grid';
import {
  activeUnit,
  addCondition,
  adjacentHostiles,
  alliesOf,
  applyDamage,
  applyHeal,
  areHostile,
  attackPreview,
  canReact,
  critThreshold,
  getUnit,
  hasCondition,
  hitProbability,
  hostilesOf,
  incapacitated,
  isDown,
  isUp,
  onBoard,
  removeCondition,
  rollAttack,
  rollExpr,
  rollSave,
  saveChance,
  sneakDice,
  speedOf,
  spellAttackBonus,
  spellDC,
  spellMod,
  startConcentration,
  unitAt,
  weaponAttack,
  weaponAttackBonus,
  weaponDamageBonus,
  weaponFor,
  armorClassOf,
  type ActionOutcome,
  type CombatState,
  type HitResult,
  type Unit,
} from './combat';

export interface ActionTarget {
  unitId?: string;
  pos?: Pos;
}

export const POTIONS = ['potion-soins', 'potion-soins-sup'];
const POTION_HEAL: Record<string, string> = { 'potion-soins': '2d4+2', 'potion-soins-sup': '4d4+4' };

export const def = (id: string): ActionDef => ACTIONS[id];

const isWeaponAction = (d: ActionDef) => d.special === 'attack' || d.special === 'maneuver' || d.special === 'warPriest';

/** Niveau d'emplacement utilisé : le plus bas disponible à partir du niveau du sort. */
export function slotLevelFor(unit: Unit, d: ActionDef): number | null {
  if (!d.spellLevel) return 0;
  for (let l = d.spellLevel; l <= unit.slots.length; l++) if (unit.slots[l - 1] > 0) return l;
  return null;
}

export function potionCount(state: CombatState): number {
  return POTIONS.reduce((n, id) => n + (state.inventory[id] ?? 0), 0);
}

/** L'action peut-elle être utilisée maintenant (hors choix de la cible) ? */
export function canUse(state: CombatState, unit: Unit, actionId: string): { ok: boolean; reason?: string } {
  const d = ACTIONS[actionId];
  if (!d) return { ok: false, reason: 'Action inconnue.' };
  if (state.status !== 'ongoing' || unit !== activeUnit(state)) return { ok: false, reason: 'Ce n’est pas votre tour.' };
  if (incapacitated(unit)) return { ok: false, reason: 'Hors de combat.' };
  if (actionId === 'shield') return { ok: false, reason: 'Réaction automatique quand vous êtes touché.' };
  if (d.cost === 'action') {
    if (isWeaponAction(d) && d.special !== 'warPriest') {
      if (!unit.hasAction && unit.attacksLeft <= 0) return { ok: false, reason: 'Action déjà utilisée.' };
    } else if (!unit.hasAction) return { ok: false, reason: 'Action déjà utilisée.' };
  }
  if (d.cost === 'bonus' && !unit.hasBonusAction) return { ok: false, reason: 'Action bonus déjà utilisée.' };
  if (d.resource && (unit.resources[d.resource] ?? 0) <= 0) return { ok: false, reason: 'Plus d’utilisation (repos nécessaire).' };
  if (slotLevelFor(unit, d) === null) return { ok: false, reason: 'Plus d’emplacement de sort.' };
  switch (d.special) {
    case 'actionSurge':
      if (unit.hasAction || unit.attacksLeft > 0) return { ok: false, reason: 'Utilisez d’abord votre action.' };
      break;
    case 'warPriest':
      if (!unit.usedAttackAction) return { ok: false, reason: 'Après l’action Attaque seulement.' };
      break;
    case 'spiritualWeaponAttack':
      if (!hasCondition(unit, 'spiritualWeapon')) return { ok: false, reason: 'Aucune arme spirituelle invoquée.' };
      break;
    case 'spiritualWeapon':
      if (hasCondition(unit, 'spiritualWeapon')) return { ok: false, reason: 'L’arme spirituelle est déjà là.' };
      break;
    case 'potion':
      if (potionCount(state) <= 0) return { ok: false, reason: 'Plus de potion.' };
      break;
    case 'hide': {
      const why = hideBlocker(state, unit);
      if (why) return { ok: false, reason: why };
      break;
    }
    case 'disengage':
      if (unit.disengaged) return { ok: false, reason: 'Déjà désengagé.' };
      break;
    case 'blur':
      if (hasCondition(unit, 'blurred')) return { ok: false, reason: 'Déjà actif.' };
      break;
    case 'spiritGuardians':
      if (hasCondition(unit, 'spiritGuardians')) return { ok: false, reason: 'Déjà actif.' };
      break;
  }
  return { ok: true };
}

function hideBlocker(state: CombatState, unit: Unit): string | null {
  if (hasCondition(unit, 'hidden')) return 'Déjà caché.';
  if (adjacentHostiles(state, unit).length > 0) return 'Un ennemi est au contact.';
  const seen = hostilesOf(state, unit).some((h) => !incapacitated(h) && hasLineOfSight(state.map, h.pos, unit.pos) && !coverFrom(state, h.pos, unit.pos));
  return seen ? 'Il faut un couvert (obstacle bas) ou être hors de vue.' : null;
}

/** Couvert : un obstacle bas ou un mur adjacent à la cible sur la ligne. */
function coverFrom(state: CombatState, from: Pos, to: Pos): boolean {
  const dx = Math.sign(from.x - to.x);
  const dy = Math.sign(from.y - to.y);
  const cell = { x: to.x + dx, y: to.y + dy };
  if (!inBounds(state.map, cell)) return false;
  const t = state.map.tiles[cell.y][cell.x];
  return t === 'low' || t === 'wall';
}

// ------------------------------------------------------------------ portée et cibles

/** Portée effective d'une action (cases). */
export function actionRange(unit: Unit, d: ActionDef): number {
  if (isWeaponAction(d)) return Math.max(...unit.weapons.map((w) => (w.kind === 'melee' ? w.reach ?? 1 : w.range?.long ?? 0)));
  return d.range ?? 0;
}

export function isValidTarget(state: CombatState, unit: Unit, actionId: string, target: ActionTarget, from: Pos = unit.pos): boolean {
  const d = ACTIONS[actionId];
  if (d.target === 'none' || d.target === 'self') return true;
  if (d.target === 'point') {
    if (!target.pos || !inBounds(state.map, target.pos)) return false;
    if (d.area?.shape === 'cone') return gridDistance(from, target.pos) >= 1 && gridDistance(from, target.pos) <= d.range!;
    return gridDistance(from, target.pos) <= (d.range ?? 0) && hasLineOfSight(state.map, from, target.pos) && isWalkable(state.map, target.pos);
  }
  if (!target.unitId) return false;
  const t = state.units.find((u) => u.id === target.unitId);
  if (!t || !onBoard(t)) return false;
  if (d.target === 'enemy') {
    if (!areHostile(unit, t) || !isUp(t)) return false;
    if (d.onlyType && t.type !== d.onlyType) return false;
    if (isWeaponAction(d)) return weaponFor(state, unit, t, from) !== undefined;
    const dist = gridDistance(from, t.pos);
    if (dist > (d.range ?? 1)) return false;
    return dist <= 1 || hasLineOfSight(state.map, from, t.pos);
  }
  if (d.target === 'ally') {
    if (areHostile(unit, t)) return false;
    const dist = gridDistance(from, t.pos);
    if (dist > (d.range ?? 1)) return false;
    if (dist > 1 && !hasLineOfSight(state.map, from, t.pos)) return false;
    if (d.heal || d.special === 'potion') return t.hp < t.maxHp;
    if (d.special === 'mageArmor') return t.unarmored && !hasCondition(t, 'mageArmor') && isUp(t);
    return isUp(t);
  }
  return false;
}

/** Cibles possibles depuis `from`. */
export function validTargets(state: CombatState, unit: Unit, actionId: string, from: Pos = unit.pos): Unit[] {
  return state.units.filter((t) => isValidTarget(state, unit, actionId, { unitId: t.id }, from));
}

/** Cases touchées par une action de zone. */
export function areaCells(state: CombatState, unit: Unit, actionId: string, point: Pos | undefined, from: Pos = unit.pos): Pos[] {
  const d = ACTIONS[actionId];
  if (!d.area) return [];
  const out: Pos[] = [];
  const { shape, size } = d.area;
  for (let y = 0; y < state.map.height; y++) {
    for (let x = 0; x < state.map.width; x++) {
      const c = { x, y };
      if (!isWalkable(state.map, c)) continue;
      if (shape === 'aura') {
        if (gridDistance(from, c) <= size && (x !== from.x || y !== from.y)) out.push(c);
      } else if (shape === 'sphere' && point) {
        const dx = x - point.x;
        const dy = y - point.y;
        if (dx * dx + dy * dy <= (size + 0.5) ** 2 && hasLineOfSight(state.map, point, c)) out.push(c);
      } else if (shape === 'cone' && point) {
        const vx = point.x - from.x;
        const vy = point.y - from.y;
        const cx = x - from.x;
        const cy = y - from.y;
        const len = Math.hypot(cx, cy);
        if (len === 0 || len > size + 0.5) continue;
        const cos = (vx * cx + vy * cy) / (Math.hypot(vx, vy) * len);
        if (cos >= 0.85 && hasLineOfSight(state.map, from, c)) out.push(c);
      }
    }
  }
  return out;
}

/** Créatures dans une zone. */
export function unitsInCells(state: CombatState, cells: Pos[]): Unit[] {
  return cells.map((c) => unitAt(state, c)).filter((u): u is Unit => !!u && isUp(u));
}

// ------------------------------------------------------------------ dés des sorts

function damageExpr(unit: Unit, d: ActionDef, slotLevel: number): { count: number; sides: number; flat: number } {
  const base = parseDice(d.damage!.dice);
  let count = base.count;
  if (d.cantripScaling && unit.level >= 5) count *= 2;
  if (d.upcast && d.spellLevel && slotLevel > d.spellLevel) count += parseDice(d.upcast).count * (slotLevel - d.spellLevel);
  let flat = base.bonus;
  if (d.damage!.addMod) flat += spellMod(unit);
  if (d.damage!.type === 'feu') flat += unit.mods.damageFire;
  if (d.spellLevel === 0) flat += unit.mods.damageCantrip;
  if (d.id === 'sacredFlame') flat += unit.mods.sacredFlameDamage;
  return { count, sides: base.sides, flat };
}

function healExpr(unit: Unit, d: ActionDef, slotLevel: number): { count: number; sides: number; flat: number; d4: number } {
  const base = parseDice(d.heal!.dice);
  let count = base.count;
  if (d.upcast && d.spellLevel && slotLevel > d.spellLevel) count += parseDice(d.upcast).count * (slotLevel - d.spellLevel);
  let flat = base.bonus + (d.heal!.addMod ? spellMod(unit) : 0) + unit.mods.healBonus;
  if (unit.features.includes('discipleOfLife') && d.spellLevel) flat += 2 + slotLevel;
  return { count, sides: base.sides, flat, d4: unit.mods.healDice };
}

const exprText = (e: { count: number; sides: number; flat: number }) => `${e.count}d${e.sides}${e.flat ? (e.flat > 0 ? `+${e.flat}` : `${e.flat}`) : ''}`;

const avg = (e: { count: number; sides: number; flat: number }) => (e.count * (e.sides + 1)) / 2 + e.flat;

function rollE(e: { count: number; sides: number; flat: number }, rng: Rng, crit = false): number {
  return Math.max(0, rollExpr(`${e.count}d${e.sides}`, rng, crit) + e.flat);
}

// ------------------------------------------------------------------ aperçu (infobulles et IA)

export interface TargetPreview {
  unit: Unit;
  ally: boolean;
  /** Probabilité de toucher (attaque) ou que la cible rate sa sauvegarde. */
  chance: number;
  /** Dégâts ou soins attendus. */
  expected: number;
  lines: string[];
}

export interface ActionPreview {
  valid: boolean;
  area: Pos[];
  targets: TargetPreview[];
  title: string;
  lines: string[];
}

export function previewAction(state: CombatState, unit: Unit, actionId: string, target: ActionTarget, from: Pos = unit.pos): ActionPreview {
  const d = ACTIONS[actionId];
  const valid = isValidTarget(state, unit, actionId, target, from);
  const slot = slotLevelFor(unit, d) ?? d.spellLevel ?? 0;
  const out: ActionPreview = { valid, area: [], targets: [], title: d.name, lines: [] };
  if (d.spellLevel && slot > d.spellLevel) out.lines.push(`Emplacement de niveau ${slot}.`);

  let affected: Unit[] = [];
  if (d.area) {
    const point = d.target === 'point' ? target.pos : from;
    out.area = areaCells(state, unit, actionId, point, from);
    affected = unitsInCells(state, out.area);
    if (d.special === 'turnUndead') affected = affected.filter((u) => areHostile(unit, u) && u.type === 'mort-vivant');
    if (d.special === 'preserveLife') affected = [unit, ...affected].filter((u) => !areHostile(unit, u));
    if (d.special === 'spiritGuardians') affected = affected.filter((u) => areHostile(unit, u));
  } else if (target.unitId) {
    const t = state.units.find((u) => u.id === target.unitId);
    if (t) affected = [t];
  } else if (d.target === 'self') affected = [unit];

  for (const t of affected) {
    const ally = !areHostile(unit, t);
    const tp: TargetPreview = { unit: t, ally, chance: 1, expected: 0, lines: [] };
    if (isWeaponAction(d)) {
      const w = weaponFor(state, unit, t, from);
      if (!w) continue;
      const p = attackPreview(state, unit, t, w.kind, from, { weapon: w });
      const bonus = weaponAttackBonus(unit, w);
      tp.chance = hitProbability(bonus, armorClassOf(t), p.mode, critThreshold(unit));
      const e = parseDice(w.damageDice);
      let dmg = averageDice({ ...e, bonus: e.bonus + weaponDamageBonus(unit, w) });
      if (w.extraDamage) dmg += averageDice(w.extraDamage.dice);
      if (unit.features.includes('sneakAttack') && !unit.sneakUsed && (w.finesse || w.kind === 'ranged') && p.mode !== 'disadvantage') {
        const support = p.mode === 'advantage' || alliesOf(state, unit).some((a) => isUp(a) && gridDistance(a.pos, t.pos) <= 1);
        if (support) {
          dmg += sneakDice(unit) * 3.5;
          tp.lines.push('Attaque sournoise');
        }
      }
      if (d.special === 'maneuver') dmg += 4.5;
      tp.expected = dmg * tp.chance;
      tp.lines.unshift(`${w.name} : ${Math.round(tp.chance * 100)} % de toucher (+${bonus} contre CA ${armorClassOf(t)})`, `Dégâts : ${w.damageDice}${fmtBonus(weaponDamageBonus(unit, w))}${w.extraDamage ? ` + ${w.extraDamage.dice}` : ''}`);
      if (p.advantages.length) tp.lines.push(`Avantage : ${p.advantages.join(', ')}`);
      if (p.disadvantages.length) tp.lines.push(`Désavantage : ${p.disadvantages.join(', ')}`);
    } else if (d.attack) {
      const kind = d.attack === 'spell-melee' ? 'melee' : 'ranged';
      const p = attackPreview(state, unit, t, kind, from, { normalRange: d.range });
      const bonus = spellAttackBonus(unit);
      tp.chance = hitProbability(bonus, armorClassOf(t), p.mode);
      const e = damageExpr(unit, d, slot);
      tp.expected = avg(e) * tp.chance * (d.hits ?? 1);
      tp.lines.push(`${Math.round(tp.chance * 100)} % de toucher (+${bonus} contre CA ${armorClassOf(t)})`, `Dégâts : ${d.hits && d.hits > 1 ? `${d.hits} × ` : ''}${exprText(e)} ${d.damage!.type}`);
      if (p.advantages.length) tp.lines.push(`Avantage : ${p.advantages.join(', ')}`);
      if (p.disadvantages.length) tp.lines.push(`Désavantage : ${p.disadvantages.join(', ')}`);
    } else if (d.special === 'magicMissile') {
      const darts = 3 + (slot - 1) + unit.mods.magicMissileDarts;
      tp.expected = darts * 3.5;
      tp.lines.push(`${darts} fléchettes × 1d4+1 force (touchent toujours)`);
    } else if (d.save && d.special !== 'spiritGuardians') {
      const dc = spellDC(unit);
      const sculpted = ally && unit.features.includes('sculptSpells');
      const fail = sculpted ? 0 : 1 - saveChance(t, d.save.ability, dc);
      tp.chance = fail;
      if (d.damage) {
        const e = damageExpr(unit, d, slot);
        tp.expected = avg(e) * (fail + (d.save.half ? (1 - fail) / 2 : 0)) * (sculpted ? 0 : 1);
        tp.lines.push(`Dégâts : ${exprText(e)} ${d.damage.type}${d.save.half ? ' (moitié si réussite)' : ''}`);
      }
      if (d.condition) {
        if (d.onlyType && t.type !== d.onlyType) tp.chance = 0;
        tp.expected += t.hp * 0.8 * tp.chance;
      }
      tp.lines.unshift(sculpted ? 'Épargné (Sculpteur de sorts)' : `Sauvegarde de ${d.save.ability} DD ${dc} : ${Math.round(fail * 100)} % d’échec`);
    } else if (d.heal) {
      const e = healExpr(unit, d, slot);
      tp.expected = Math.min(avg(e) + e.d4 * 2.5, t.maxHp - Math.max(0, t.hp));
      tp.lines.push(`Soins : ${exprText(e)}${e.d4 ? ` + ${e.d4}d4` : ''}`);
    } else if (d.special === 'potion') {
      tp.expected = Math.min(7, t.maxHp - Math.max(0, t.hp));
      tp.lines.push(`Soins : 2d4+2 (${potionCount(state)} potion(s))`);
    } else if (d.special === 'sleep') {
      tp.lines.push(`${t.hp} PV${t.type === 'mort-vivant' ? ' (immunisé)' : ''}`);
    }
    out.targets.push(tp);
  }
  if (d.special === 'sleep') {
    const e = { count: 5 + (slot - 1) * 2, sides: 8, flat: 0 };
    out.lines.push(`${exprText(e)} PV endormis (en moyenne ${avg(e)}).`);
  }
  if (d.special === 'bless') out.lines.push(`Jusqu’à ${3 + unit.mods.blessTargets} alliés à portée.`);
  if (d.concentration) out.lines.push(unit.concentration ? 'Concentration (remplace le sort actuel).' : 'Concentration.');
  return out;
}

const fmtBonus = (n: number) => (n === 0 ? '' : n > 0 ? `+${n}` : `${n}`);

// ------------------------------------------------------------------ exécution

function pay(state: CombatState, unit: Unit, d: ActionDef): number {
  if (d.cost === 'action') {
    if (isWeaponAction(d) && d.special !== 'warPriest') {
      if (unit.attacksLeft > 0) unit.attacksLeft -= 1;
      else {
        unit.hasAction = false;
        unit.usedAttackAction = true;
        unit.attacksLeft = unit.attacksPerAction - 1;
      }
    } else {
      unit.hasAction = false;
      unit.attacksLeft = 0;
    }
  } else if (d.cost === 'bonus') unit.hasBonusAction = false;
  if (d.resource) unit.resources[d.resource] -= 1;
  const slot = slotLevelFor(unit, d) ?? 0;
  if (slot > 0) unit.slots[slot - 1] -= 1;
  void state;
  return slot;
}

/** Effectue une action. Renvoie null si elle est impossible. */
export function performAction(state: CombatState, unitId: string, actionId: string, target: ActionTarget, rng: Rng): ActionOutcome | null {
  const unit = getUnit(state, unitId);
  const d = ACTIONS[actionId];
  if (!d || !canUse(state, unit, actionId).ok || !isValidTarget(state, unit, actionId, target)) return null;
  const targetUnit = target.unitId ? getUnit(state, target.unitId) : undefined;
  const slot = pay(state, unit, d);
  const out: ActionOutcome = { actionId, actorId: unit.id, fx: d.fx, color: d.color, origin: { ...unit.pos }, targetPos: targetUnit ? { ...targetUnit.pos } : target.pos, results: [] };
  if (!isWeaponAction(d) && d.special !== 'potion' && d.special !== 'dash' && d.special !== 'disengage' && d.special !== 'hide') removeCondition(unit, 'hidden');
  const castText = d.spellLevel !== undefined ? (d.spellLevel > 0 ? ` (niveau ${slot})` : '') : '';

  switch (d.special) {
    case 'attack':
    case 'warPriest':
    case 'maneuver': {
      const w = weaponFor(state, unit, targetUnit!)!;
      return weaponAttack(state, unit, targetUnit!, w, rng, { actionId, maneuver: d.rider });
    }
    case 'dash':
      unit.movementLeft += speedOf(unit);
      state.log.push(`${unit.name} fonce (+${speedOf(unit)} cases)${d.cost === 'bonus' ? ' en action bonus' : ''}.`);
      return out;
    case 'disengage':
      unit.disengaged = true;
      state.log.push(unit.features.includes('nimbleEscape') ? `${unit.name} se désengage d’un bond (Fuite agile).` : `${unit.name} se désengage.`);
      return out;
    case 'dodge':
      addCondition(state, unit, { id: 'dodging', expires: { unitId: unit.id, at: 'start', turns: 1 } });
      state.log.push(`${unit.name} se met en garde (Esquiver).`);
      out.results.push({ targetId: unit.id, kind: 'effect', condition: 'dodging' });
      return out;
    case 'hide': {
      const roll = rollD20(rng).natural + abilityModifier(unit.abilities.DEX) + unit.proficiencyBonus * 2;
      const dc = Math.max(...hostilesOf(state, unit).map((h) => 10 + abilityModifier(h.abilities.SAG)), 10);
      if (roll >= dc) {
        addCondition(state, unit, { id: 'hidden', expires: { unitId: unit.id, at: 'end', turns: 2 } });
        state.log.push(`${unit.name} se cache (Discrétion ${roll} contre ${dc}).`);
        out.results.push({ targetId: unit.id, kind: 'effect', condition: 'hidden' });
      } else {
        state.log.push(`${unit.name} tente de se cacher mais est repéré (Discrétion ${roll} contre ${dc}).`);
        out.results.push({ targetId: unit.id, kind: 'effect', note: 'Repéré' });
      }
      return out;
    }
    case 'potion': {
      const id = POTIONS.find((p) => (state.inventory[p] ?? 0) > 0)!;
      state.inventory[id] -= 1;
      const healed = applyHeal(state, targetUnit!, rollExpr(POTION_HEAL[id], rng));
      state.log.push(targetUnit === unit ? `${unit.name} boit une potion : +${healed} PV.` : `${unit.name} fait boire une potion à ${targetUnit!.name} : +${healed} PV.`);
      out.results.push({ targetId: targetUnit!.id, kind: 'heal', healed });
      return out;
    }
    case 'secondWind': {
      const healed = applyHeal(state, unit, rollExpr(`1d10+${unit.level + unit.mods.secondWindBonus}`, rng));
      state.log.push(`${unit.name} utilise Second souffle : +${healed} PV.`);
      out.results.push({ targetId: unit.id, kind: 'heal', healed });
      return out;
    }
    case 'actionSurge':
      unit.hasAction = true;
      unit.usedAttackAction = false;
      state.log.push(`${unit.name} puise dans sa Fougue : une action de plus !`);
      out.results.push({ targetId: unit.id, kind: 'effect' });
      return out;
    case 'magicMissile': {
      const darts = 3 + (slot - 1) + unit.mods.magicMissileDarts;
      let total = 0;
      for (let i = 0; i < darts; i++) total += rollExpr('1d4+1', rng);
      if (hasCondition(targetUnit!, 'shielded')) total = 0;
      const mark = state.log.length;
      const dmg = applyDamage(state, targetUnit!, [{ amount: total, type: 'force' }], rng);
      state.log.splice(mark, 0, `${unit.name} lance Projectile magique${castText} : ${darts} fléchettes sur ${targetUnit!.name}, ${dmg.dealt} dégâts de force.`);
      out.results.push({ targetId: targetUnit!.id, kind: 'auto', hit: true, damage: dmg.dealt, killed: dmg.killed, downed: dmg.downed });
      return out;
    }
    case 'sleep': {
      out.area = areaCells(state, unit, actionId, target.pos);
      let pool = rollExpr(`${5 + (slot - 1) * 2}d8`, rng);
      state.log.push(`${unit.name} lance Sommeil${castText} : ${pool} PV de créatures.`);
      const victims = unitsInCells(state, out.area).filter((u) => u.type !== 'mort-vivant' && !hasCondition(u, 'asleep')).sort((a, b) => a.hp - b.hp);
      for (const v of victims) {
        if (v.hp > pool) break;
        pool -= v.hp;
        addCondition(state, v, { id: 'asleep', sourceId: unit.id, expires: { unitId: unit.id, at: 'start', turns: 10 } });
        if (v.concentration) v.concentration = null;
        state.log.push(`${v.name} s’endort.`);
        out.results.push({ targetId: v.id, kind: 'effect', condition: 'asleep' });
      }
      if (out.results.length === 0) state.log.push('Personne ne s’endort.');
      return out;
    }
    case 'bless': {
      const max = 3 + unit.mods.blessTargets;
      const others = alliesOf(state, unit, true)
        .filter((a) => isUp(a) && a !== targetUnit && gridDistance(unit.pos, a.pos) <= (d.range ?? 6) && !hasCondition(a, 'blessed'))
        .sort((a, b) => gridDistance(unit.pos, a.pos) - gridDistance(unit.pos, b.pos));
      const chosen = [targetUnit!, ...others].slice(0, max);
      startConcentration(state, unit, actionId);
      for (const t of chosen) {
        addCondition(state, t, { id: 'blessed', sourceId: unit.id, concentration: true });
        out.results.push({ targetId: t.id, kind: 'effect', condition: 'blessed' });
      }
      state.log.push(`${unit.name} lance Bénédiction${castText} sur ${chosen.map((c) => c.name).join(', ')}.`);
      return out;
    }
    case 'mageArmor':
      addCondition(state, targetUnit!, { id: 'mageArmor', sourceId: unit.id });
      state.log.push(`${unit.name} lance Armure de mage sur ${targetUnit === unit ? 'lui-même' : targetUnit!.name} (CA ${armorClassOf(targetUnit!)}).`);
      out.results.push({ targetId: targetUnit!.id, kind: 'effect', condition: 'mageArmor' });
      return out;
    case 'blur':
      startConcentration(state, unit, actionId);
      addCondition(state, unit, { id: 'blurred', sourceId: unit.id, concentration: true });
      state.log.push(`${unit.name} lance Flou : sa silhouette devient trouble.`);
      out.results.push({ targetId: unit.id, kind: 'effect', condition: 'blurred' });
      return out;
    case 'spiritGuardians': {
      startConcentration(state, unit, actionId);
      const e = damageExpr(unit, d, slot);
      addCondition(state, unit, { id: 'spiritGuardians', sourceId: unit.id, concentration: true, dice: `${e.count}d${e.sides}`, dc: spellDC(unit) });
      state.log.push(`${unit.name} lance Esprits gardiens${castText} : des esprits tourbillonnent autour de ${unit.name}.`);
      out.area = areaCells(state, unit, actionId, unit.pos);
      out.results.push({ targetId: unit.id, kind: 'effect', condition: 'spiritGuardians' });
      return out;
    }
    case 'spiritualWeapon':
      addCondition(state, unit, { id: 'spiritualWeapon', sourceId: unit.id, expires: { unitId: unit.id, at: 'start', turns: 10 } });
      state.log.push(`${unit.name} invoque une arme spirituelle${castText}.`);
      break;
    case 'turnUndead': {
      out.area = areaCells(state, unit, actionId, unit.pos);
      const dc = spellDC(unit);
      state.log.push(`${unit.name} brandit son symbole sacré : Renvoi des morts-vivants (DD ${dc}).`);
      for (const t of unitsInCells(state, out.area).filter((u) => areHostile(unit, u) && u.type === 'mort-vivant')) {
        const save = rollSave(t, 'SAG', dc, rng);
        if (save.success) {
          out.results.push({ targetId: t.id, kind: 'save', saved: true });
          state.log.push(`${t.name} résiste (${save.total}).`);
        } else if (unit.features.includes('destroyUndead') && t.cr <= 0.5) {
          const dmg = applyDamage(state, t, [{ amount: t.hp + 1000, type: 'radiants' }], rng);
          out.results.push({ targetId: t.id, kind: 'save', saved: false, damage: dmg.dealt, killed: true, note: 'Détruit' });
          state.log.push(`${t.name} est réduit en poussière (Destruction des morts-vivants).`);
        } else {
          addCondition(state, t, { id: 'turned', sourceId: unit.id, expires: { unitId: unit.id, at: 'start', turns: 10 } });
          out.results.push({ targetId: t.id, kind: 'save', saved: false, condition: 'turned' });
          state.log.push(`${t.name} est repoussé et fuit (${save.total}).`);
        }
      }
      return out;
    }
    case 'preserveLife': {
      let pool = 5 * unit.level;
      out.area = areaCells(state, unit, actionId, unit.pos);
      const allies = [unit, ...unitsInCells(state, out.area), ...alliesOf(state, unit).filter((a) => isDown(a) && gridDistance(a.pos, unit.pos) <= 6)]
        .filter((u, i, arr) => !areHostile(unit, u) && arr.indexOf(u) === i)
        .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
      for (const a of allies) {
        const cap = Math.max(0, Math.floor(a.maxHp / 2) - Math.max(0, a.hp));
        const give = Math.min(cap, pool);
        if (give <= 0) continue;
        pool -= give;
        const healed = applyHeal(state, a, give);
        out.results.push({ targetId: a.id, kind: 'heal', healed });
      }
      state.log.push(`${unit.name} invoque Préservation de la vie : ${out.results.map((r) => `${getUnit(state, r.targetId).name} +${r.healed}`).join(', ') || 'personne n’en a besoin'}.`);
      return out;
    }
  }

  // ---------------------------------------------------------------- sorts génériques
  let targets: Unit[] = [];
  if (d.area) {
    out.area = areaCells(state, unit, actionId, d.target === 'point' ? target.pos : unit.pos);
    targets = unitsInCells(state, out.area);
  } else if (targetUnit) targets = [targetUnit];

  state.log.push(`${unit.name} lance ${d.name}${castText}${targets.length === 1 && !d.area ? ` sur ${targets[0].name}` : ''}${targets.length ? ' :' : '.'}`);
  const say = (line: string, mark: number) => state.log.splice(mark, 0, `   ${line}`);
  for (const t of targets) {
    const mark = state.log.length;
    const lines = { push: (line: string) => say(line, mark) };
    if (d.attack) {
      const kind = d.attack === 'spell-melee' ? 'melee' : 'ranged';
      const e = damageExpr(unit, d, slot);
      for (let i = 0; i < (d.hits ?? 1) && isUp(t); i++) {
        const p = attackPreview(state, unit, t, kind, unit.pos, { normalRange: d.range });
        const roll = rollAttack(state, unit, t, spellAttackBonus(unit), p, rng, kind);
        const r: HitResult = { targetId: t.id, kind: 'attack', hit: roll.hit, critical: roll.critical, natural: roll.natural, total: roll.total, vs: roll.ac, mode: roll.mode };
        if (roll.hit) {
          const dmg = applyDamage(state, t, [{ amount: rollE(e, rng, roll.critical), type: d.damage!.type }], rng, roll.critical);
          Object.assign(r, { damage: dmg.dealt, killed: dmg.killed, downed: dmg.downed });
          lines.push(`${t.name} : ${roll.total} contre CA ${roll.ac}, ${roll.critical ? 'critique' : 'touché'} ! ${dmg.dealt} dégâts ${d.damage!.type}.`);
          if (d.condition && isUp(t)) applySpellCondition(state, unit, t, d, r);
        } else {
          if (roll.notes.includes('Bouclier')) r.note = 'Bouclier !';
          lines.push(`${t.name} : ${roll.total} contre CA ${roll.ac}, raté.`);
        }
        out.results.push(r);
      }
    } else if (d.save) {
      const ally = !areHostile(unit, t);
      if (ally && unit.features.includes('sculptSpells')) {
        out.results.push({ targetId: t.id, kind: 'save', saved: true, damage: 0, note: 'Épargné' });
        lines.push(`${t.name} est épargné.`);
        continue;
      }
      if (d.onlyType && t.type !== d.onlyType) continue;
      const dc = spellDC(unit);
      const save = rollSave(t, d.save.ability, dc, rng);
      const r: HitResult = { targetId: t.id, kind: 'save', saved: save.success, natural: save.natural, total: save.total, vs: dc };
      if (d.damage) {
        const raw = rollE(damageExpr(unit, d, slot), rng);
        const amount = save.success ? (d.save.half ? Math.floor(raw / 2) : 0) : raw;
        const dmg = applyDamage(state, t, [{ amount, type: d.damage.type }], rng);
        Object.assign(r, { damage: dmg.dealt, killed: dmg.killed, downed: dmg.downed });
        lines.push(`${t.name} : sauvegarde ${save.auto ? 'ratée automatiquement' : `${save.total} contre DD ${dc}`}${save.success ? ' (réussie)' : ''}, ${dmg.dealt} dégâts ${d.damage.type}.`);
      } else lines.push(`${t.name} : sauvegarde ${save.total} contre DD ${dc}, ${save.success ? 'réussie' : 'ratée'}.`);
      if (!save.success && d.condition && isUp(t)) applySpellCondition(state, unit, t, d, r);
      out.results.push(r);
    } else if (d.heal) {
      const e = healExpr(unit, d, slot);
      const amount = rollE(e, rng) + (e.d4 ? rollExpr(`${e.d4}d4`, rng) : 0);
      const healed = applyHeal(state, t, amount);
      out.results.push({ targetId: t.id, kind: 'heal', healed });
      lines.push(`${t.name} récupère ${healed} PV.`);
    } else if (d.condition) {
      applySpellCondition(state, unit, t, d, { targetId: t.id, kind: 'effect' });
    }
  }
  return out;
}

const DURATION_AT: Partial<Record<ConditionId, 'start' | 'end'>> = { slowed: 'start', shocked: 'start', guided: 'end' };

function applySpellCondition(state: CombatState, caster: Unit, t: Unit, d: ActionDef, r: HitResult): void {
  const id = d.condition!;
  r.condition = id;
  if (d.concentration) {
    if (caster.concentration !== d.id) startConcentration(state, caster, d.id);
    addCondition(state, t, { id, sourceId: caster.id, concentration: true, save: d.save && id === 'paralyzed' ? { ability: d.save.ability, dc: spellDC(caster) } : undefined });
  } else if (id === 'shocked') {
    addCondition(state, t, { id, sourceId: caster.id, expires: { unitId: t.id, at: 'start', turns: 1 } });
  } else if (id === 'guided') {
    addCondition(state, t, { id, sourceId: caster.id, expires: { unitId: caster.id, at: 'end', turns: 2 } });
  } else {
    addCondition(state, t, { id, sourceId: caster.id, expires: { unitId: caster.id, at: DURATION_AT[id] ?? 'start', turns: d.duration ?? 1 } });
  }
  if (id === 'shocked') t.hasReaction = false;
  if (id === 'slowed') t.movementLeft = Math.max(0, t.movementLeft - 2);
  void canReact;
}

/** Actions de l'unité avec leur disponibilité (pour la barre d'actions). */
export function actionList(state: CombatState, unit: Unit): { def: ActionDef; ok: boolean; reason?: string }[] {
  return unit.actions.map((id) => ({ def: ACTIONS[id], ...canUse(state, unit, id) }));
}
