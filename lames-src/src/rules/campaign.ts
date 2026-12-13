import { STARTING_PARTY } from '../data/classes';
import { BOSS_NAMES, ENCOUNTERS } from '../data/encounters';
import { EVENTS, type EventDef, type EventOutcome } from '../data/events';
import { ITEMS } from '../data/items';
import { MAPS, MAP_BY_ID } from '../data/maps';
import { monster } from '../data/monsters';
import type { EncounterDef, ItemDef, Rarity } from '../data/types';
import type { Ability } from './abilities';
import { abilityModifier } from './abilities';
import { heroAbilities, heroCombatant, heroMaxHp, createHero, longRest, maxSlots, shortRest, type Hero } from './character';
import { monsterCombatant } from './combatant';
import type { CombatSetup, CombatState } from './combat';
import { rollD20, seededRng, type Rng } from './dice';

export type NodeKind = 'combat' | 'elite' | 'rest' | 'treasure' | 'shop' | 'event' | 'boss';

export interface MapNode {
  id: string;
  row: number;
  /** Position horizontale entre 0 et 1. */
  x: number;
  kind: NodeKind;
  next: string[];
  encounter?: string;
  event?: string;
}

export interface Loot {
  xp: number;
  gold: number;
  items: string[];
  /** Objets proposés au choix (trésor). */
  choices?: string[];
}

export interface Campaign {
  version: 1;
  seed: number;
  heroes: Hero[];
  gold: number;
  /** Objets non équipés et consommables (identifiant → nombre). */
  inventory: Record<string, number>;
  nodes: MapNode[];
  /** Nœud actuel (dernier atteint). */
  current: string | null;
  visited: string[];
  /** Combat en cours (rejoué au rechargement). */
  inCombat: string | null;
  /** Nœud terminé mais dont l'écran de résultat n'a pas été fermé. */
  resolved: string[];
  finished: 'victory' | null;
  fights: number;
}

export const ROWS = 14;
export const NODE_LABEL: Record<NodeKind, string> = {
  combat: 'Combat',
  elite: 'Élite',
  rest: 'Campement',
  treasure: 'Trésor',
  shop: 'Marchand',
  event: 'Événement',
  boss: 'Boss',
};

// ------------------------------------------------------------------ création

export function newCampaign(seed: number): Campaign {
  const heroes = STARTING_PARTY.map((t, i) => createHero(t, `hero-${i + 1}`));
  return {
    version: 1,
    seed,
    heroes,
    gold: 50,
    inventory: { 'potion-soins': 3 },
    nodes: generateMap(seededRng(seed)),
    current: null,
    visited: [],
    inCombat: null,
    resolved: [],
    finished: null,
    fights: 0,
  };
}

/** Palier de difficulté d'une rangée de la carte. */
export function tierOfRow(row: number): 1 | 2 | 3 | 4 {
  if (row <= 2) return 1;
  if (row <= 5) return 2;
  if (row <= 9) return 3;
  return 4;
}

function pick<T>(rng: Rng, list: T[]): T {
  return list[Math.floor(rng() * list.length)];
}

function weighted<T>(rng: Rng, entries: [T, number][]): T {
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let r = rng() * total;
  for (const [v, w] of entries) {
    r -= w;
    if (r < 0) return v;
  }
  return entries[entries.length - 1][0];
}

function pickEncounter(rng: Rng, tier: number, kind: 'combat' | 'elite' | 'boss'): string {
  if (kind === 'boss') return 'ogre';
  for (let t = tier; t >= 1; t--) {
    const pool = ENCOUNTERS.filter((e) => e.tier === t && e.kind === kind);
    if (pool.length) return pick(rng, pool).id;
  }
  return pick(rng, ENCOUNTERS.filter((e) => e.tier === tier && e.kind === 'combat')).id;
}

/** Carte de campagne : rangées de nœuds reliés vers le haut, boss au sommet. */
export function generateMap(rng: Rng): MapNode[] {
  const rows: MapNode[][] = [];
  for (let r = 0; r < ROWS; r++) {
    const count = r === ROWS - 1 ? 1 : r === 0 ? 3 : 2 + Math.floor(rng() * 3);
    const row: MapNode[] = [];
    for (let i = 0; i < count; i++) {
      const x = count === 1 ? 0.5 : 0.12 + (0.76 * i) / (count - 1) + (rng() - 0.5) * 0.08;
      let kind: NodeKind;
      if (r === ROWS - 1) kind = 'boss';
      else if (r === ROWS - 2) kind = 'rest';
      else if (r === 0 || r === 1) kind = 'combat';
      else if (r === 7) kind = 'treasure';
      else
        kind = weighted<NodeKind>(rng, [
          ['combat', 48],
          ['event', 16],
          ['elite', r >= 4 ? 12 : 0],
          ['shop', 9],
          ['rest', r >= 4 ? 9 : 0],
          ['treasure', 4],
        ]);
      const node: MapNode = { id: `n${r}-${i}`, row: r, x, kind, next: [] };
      if (kind === 'combat' || kind === 'elite' || kind === 'boss') node.encounter = pickEncounter(rng, tierOfRow(r), kind);
      if (kind === 'event') node.event = pick(rng, EVENTS).id;
      row.push(node);
    }
    rows.push(row);
  }
  // Liaisons : chaque nœud vers 1 ou 2 voisins de la rangée suivante, sans croisement.
  for (let r = 0; r < ROWS - 1; r++) {
    const a = rows[r];
    const b = rows[r + 1];
    for (let i = 0; i < a.length; i++) {
      const j = Math.round((i * (b.length - 1)) / Math.max(1, a.length - 1));
      a[i].next.push(b[j].id);
      const k = j + (rng() < 0.5 ? -1 : 1);
      if (rng() < 0.5 && k >= 0 && k < b.length) a[i].next.push(b[k].id);
    }
    for (let j = 0; j < b.length; j++) {
      if (a.some((n) => n.next.includes(b[j].id))) continue;
      const i = Math.round((j * (a.length - 1)) / Math.max(1, b.length - 1));
      a[i].next.push(b[j].id);
    }
    // Pas de croisement : on trie les liens par position.
    for (const n of a) n.next.sort((p, q) => b.findIndex((x) => x.id === p) - b.findIndex((x) => x.id === q));
  }
  return rows.flat();
}

export function nodeById(c: Campaign, id: string): MapNode {
  const n = c.nodes.find((x) => x.id === id);
  if (!n) throw new Error(`Nœud inconnu : ${id}`);
  return n;
}

/** Nœuds accessibles maintenant. */
export function availableNodes(c: Campaign): MapNode[] {
  if (c.finished) return [];
  if (!c.current) return c.nodes.filter((n) => n.row === 0);
  return nodeById(c, c.current).next.map((id) => nodeById(c, id));
}

export function enterNode(c: Campaign, id: string): MapNode {
  if (!availableNodes(c).some((n) => n.id === id)) throw new Error('Nœud inaccessible.');
  c.current = id;
  c.visited.push(id);
  const node = nodeById(c, id);
  if (node.encounter) c.inCombat = id;
  return node;
}

// ------------------------------------------------------------------ combat

export const livingHeroes = (c: Campaign): Hero[] => c.heroes.filter((h) => !h.dead);

export function encounterOf(node: MapNode): EncounterDef {
  const e = ENCOUNTERS.find((x) => x.id === node.encounter);
  if (!e) throw new Error(`Rencontre inconnue : ${node.encounter}`);
  return e;
}

/** Prépare le combat d'un nœud : héros vivants et monstres placés sur la carte. */
export function combatSetup(c: Campaign, node: MapNode): CombatSetup {
  const enc = encounterOf(node);
  const map = enc.map ? MAP_BY_ID[enc.map] : MAPS[0];
  const combatants: CombatSetup['combatants'] = [];
  livingHeroes(c).forEach((h, i) => combatants.push({ combatant: heroCombatant(h), pos: map.heroSpawns[i] }));
  enc.monsters.forEach((id, i) => {
    const t = monster(id);
    const name = enc.kind !== 'combat' && i === 0 ? BOSS_NAMES[id] : undefined;
    combatants.push({ combatant: monsterCombatant(t, name), pos: map.enemySpawns[i % map.enemySpawns.length] });
  });
  const inventory: Record<string, number> = {};
  for (const [k, v] of Object.entries(c.inventory)) if (ITEMS[k]?.slot === 'consumable') inventory[k] = v;
  return { title: enc.title, map: map.rows, torches: map.torches, combatants, inventory };
}

/** XP par héros pour un combat. */
export function combatXp(node: MapNode): number {
  const base = [0, 175, 350, 700, 1300][tierOfRow(node.row)];
  if (node.kind === 'elite') return Math.round(base * 1.5);
  if (node.kind === 'boss') return 2000;
  return base;
}

const RARITY_BY_TIER: Record<number, [Rarity, number][]> = {
  1: [['commun', 65], ['peu commun', 35]],
  2: [['commun', 35], ['peu commun', 60], ['rare', 5]],
  3: [['peu commun', 65], ['rare', 35]],
  4: [['peu commun', 35], ['rare', 55], ['très rare', 10]],
};

export function randomItem(rng: Rng, rarity: Rarity): string {
  const pool = Object.values(ITEMS).filter((i) => i.rarity === rarity && i.slot !== 'consumable');
  return pick(rng, pool.length ? pool : Object.values(ITEMS).filter((i) => i.slot !== 'consumable')).id;
}

function nodeRng(c: Campaign, node: MapNode, salt = 0): Rng {
  const idx = c.nodes.indexOf(node);
  return seededRng((c.seed ^ (idx * 7919 + 104729 * (salt + 1))) >>> 0);
}

/** Butin d'un combat gagné (déterministe pour un nœud donné). */
export function combatLoot(c: Campaign, node: MapNode): Loot {
  const rng = nodeRng(c, node);
  const tier = tierOfRow(node.row);
  const loot: Loot = { xp: combatXp(node), gold: tier * 20 + Math.floor(rng() * 25 * tier), items: [] };
  if (node.kind === 'elite') {
    loot.gold *= 2;
    loot.items.push(randomItem(rng, tier <= 2 ? 'peu commun' : 'rare'));
  } else if (node.kind === 'boss') {
    loot.gold *= 3;
    loot.items.push(randomItem(rng, 'rare'), randomItem(rng, 'très rare'));
  } else if (rng() < 0.4) {
    loot.items.push(randomItem(rng, weighted(rng, RARITY_BY_TIER[tier])));
  }
  if (rng() < 0.45) loot.items.push(tier >= 3 && rng() < 0.5 ? 'potion-soins-sup' : 'potion-soins');
  return loot;
}

/** Fin d'un combat gagné : PV et ressources des héros, consommables, butin, repos court. */
export function finishCombat(c: Campaign, node: MapNode, state: CombatState): Loot {
  for (const u of state.units) {
    if (!u.heroId) continue;
    const hero = c.heroes.find((h) => h.id === u.heroId)!;
    hero.hp = Math.max(0, u.hp);
    hero.dead = u.dead;
    hero.slotsLeft = [...u.slots];
    hero.resources = { ...u.resources };
  }
  for (const [k, v] of Object.entries(state.inventory)) {
    if (v > 0) c.inventory[k] = v;
    else delete c.inventory[k];
  }
  const loot = combatLoot(c, node);
  grantLoot(c, loot);
  for (const h of c.heroes) if (!h.dead) shortRest(h);
  c.inCombat = null;
  c.fights += 1;
  if (node.kind === 'boss') c.finished = 'victory';
  return loot;
}

export function grantLoot(c: Campaign, loot: Loot): void {
  c.gold += loot.gold;
  for (const h of c.heroes) h.xp += loot.xp;
  for (const id of loot.items) addItem(c, id);
}

export function addItem(c: Campaign, id: string, n = 1): void {
  c.inventory[id] = (c.inventory[id] ?? 0) + n;
  if (c.inventory[id] <= 0) delete c.inventory[id];
}

export function removeItem(c: Campaign, id: string): boolean {
  if (!c.inventory[id]) return false;
  addItem(c, id, -1);
  return true;
}

// ------------------------------------------------------------------ nœuds hors combat

/** Campement : repos long (soigne tout, ranime les morts) ou entraînement (XP). */
export function campRest(c: Campaign): void {
  for (const h of c.heroes) longRest(h);
}

export function campTrainXp(node: MapNode): number {
  return [0, 120, 250, 500, 900][tierOfRow(node.row)];
}

export function campTrain(c: Campaign, node: MapNode): number {
  const xp = campTrainXp(node);
  for (const h of c.heroes) h.xp += xp;
  // Un peu de repos tout de même : repos court.
  for (const h of c.heroes) if (!h.dead) shortRest(h);
  return xp;
}

/** Trésor : de l'or et trois objets au choix. */
export function treasureLoot(c: Campaign, node: MapNode): Loot {
  const rng = nodeRng(c, node, 1);
  const tier = Math.min(4, tierOfRow(node.row) + 1);
  const choices: string[] = [];
  for (let i = 0; i < 3; i++) {
    let id = randomItem(rng, weighted(rng, RARITY_BY_TIER[tier]));
    for (let k = 0; k < 5 && choices.includes(id); k++) id = randomItem(rng, weighted(rng, RARITY_BY_TIER[tier]));
    choices.push(id);
  }
  return { xp: 0, gold: 30 * tier + Math.floor(rng() * 30), items: [], choices };
}

export function shopStock(c: Campaign, node: MapNode): string[] {
  const rng = nodeRng(c, node, 2);
  const tier = tierOfRow(node.row);
  const stock = new Set<string>(['potion-soins']);
  if (tier >= 2) stock.add('potion-soins-sup');
  for (let i = 0; stock.size < 8 && i < 40; i++) stock.add(randomItem(rng, weighted(rng, RARITY_BY_TIER[Math.min(4, tier + (i % 3 === 0 ? 1 : 0))])));
  return [...stock];
}

export const buyPrice = (item: ItemDef): number => item.price;
export const sellPrice = (item: ItemDef): number => Math.floor(item.price / 2);

export function buy(c: Campaign, id: string): boolean {
  const item = ITEMS[id];
  if (!item || c.gold < buyPrice(item)) return false;
  c.gold -= buyPrice(item);
  addItem(c, id);
  return true;
}

export function sell(c: Campaign, id: string): boolean {
  const item = ITEMS[id];
  if (!item || !removeItem(c, id)) return false;
  c.gold += sellPrice(item);
  return true;
}

// ------------------------------------------------------------------ événements

export function eventOf(node: MapNode): EventDef {
  return EVENTS.find((e) => e.id === node.event) ?? EVENTS[0];
}

export interface EventResult {
  success: boolean;
  text: string;
  roll?: { hero: string; natural: number; total: number; dc: number; ability: Ability };
  effects: string[];
}

/** Meilleur héros vivant pour un test de caractéristique. */
export function bestHeroFor(c: Campaign, ability: Ability): Hero {
  return livingHeroes(c).sort((a, b) => heroAbilities(b)[ability] - heroAbilities(a)[ability])[0];
}

export function resolveEvent(c: Campaign, node: MapNode, choiceIndex: number, rng: Rng): EventResult {
  const ev = eventOf(node);
  const choice = ev.choices[choiceIndex];
  if (!choice) throw new Error('Choix inconnu.');
  if (choice.cost && c.gold < choice.cost) throw new Error('Pas assez d’or.');
  if (choice.cost) c.gold -= choice.cost;
  if (choice.success.outcomes.some((o) => o.type === 'potion' && o.count < 0) && !(c.inventory['potion-soins'] > 0)) throw new Error('Il vous faut une potion de soins.');
  let success = true;
  let roll: EventResult['roll'];
  if (choice.check) {
    const hero = bestHeroFor(c, choice.check.ability);
    const natural = rollD20(rng).natural;
    const total = natural + abilityModifier(heroAbilities(hero)[choice.check.ability]);
    success = total >= choice.check.dc;
    roll = { hero: hero.name, natural, total, dc: choice.check.dc, ability: choice.check.ability };
  }
  const branch = success ? choice.success : choice.failure ?? choice.success;
  const effects = branch.outcomes.map((o) => applyOutcome(c, node, o, rng)).filter((s) => s);
  return { success, text: branch.text, roll, effects };
}

function applyOutcome(c: Campaign, node: MapNode, o: EventOutcome, rng: Rng): string {
  switch (o.type) {
    case 'gold': {
      const before = c.gold;
      c.gold = Math.max(0, c.gold + o.amount);
      return o.amount >= 0 ? `+${o.amount} po` : `−${before - c.gold} po`;
    }
    case 'xp':
      for (const h of c.heroes) h.xp += o.amount;
      return `+${o.amount} XP pour chaque héros`;
    case 'hp':
      for (const h of livingHeroes(c)) {
        const max = heroMaxHp(h);
        h.hp = Math.max(1, Math.min(max, h.hp + Math.round(max * o.fraction)));
      }
      return o.fraction >= 0 ? `Soins : ${Math.round(o.fraction * 100)} % des PV` : `Blessures : ${Math.round(-o.fraction * 100)} % des PV`;
    case 'item': {
      const id = randomItem(rng, o.rarity);
      addItem(c, id);
      return `Objet obtenu : ${ITEMS[id].name}`;
    }
    case 'potion':
      addItem(c, 'potion-soins', o.count);
      return o.count >= 0 ? `+${o.count} potion de soins` : `−${-o.count} potion de soins`;
    case 'slots':
      for (const h of livingHeroes(c)) h.slotsLeft = maxSlots(h);
      return 'Emplacements de sorts restaurés';
    case 'nothing':
      void node;
      return '';
  }
}

// ------------------------------------------------------------------ sauvegarde

const SAVE_KEY = 'lames-de-la-marche:campagne';

export interface Storage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function saveCampaign(c: Campaign, storage: Storage): void {
  storage.setItem(SAVE_KEY, JSON.stringify(c));
}

export function loadCampaign(storage: Storage): Campaign | null {
  const raw = storage.getItem(SAVE_KEY);
  if (!raw) return null;
  try {
    const c = JSON.parse(raw) as Campaign;
    return c.version === 1 && Array.isArray(c.heroes) ? c : null;
  } catch {
    return null;
  }
}

export function clearCampaign(storage: Storage): void {
  storage.removeItem(SAVE_KEY);
}
