/** Grille carrée, déplacement sur 8 directions (une diagonale coûte 1 case). */

export interface Pos {
  x: number;
  y: number;
}

/**
 * - floor : sol
 * - wall : mur (bloque le passage et la vue)
 * - low : obstacle bas, caisse ou rocher (bloque le passage, donne un couvert partiel)
 * - difficult : terrain difficile, broussailles (coûte 2 cases)
 */
export type Terrain = 'floor' | 'wall' | 'low' | 'difficult';

const TERRAIN_CHARS: Record<string, Terrain> = {
  '.': 'floor',
  '#': 'wall',
  o: 'low',
  '~': 'difficult',
};

export interface BattleMap {
  width: number;
  height: number;
  /** tiles[y][x] */
  tiles: Terrain[][];
}

export const posKey = (p: Pos): string => `${p.x},${p.y}`;

export const samePos = (a: Pos, b: Pos): boolean => a.x === b.x && a.y === b.y;

/** Construit une carte : « # » mur, « o » obstacle bas, « ~ » terrain difficile, « . » sol. */
export function parseMap(rows: string[]): BattleMap {
  const height = rows.length;
  const width = rows[0]?.length ?? 0;
  const tiles = rows.map((row, y) => {
    if (row.length !== width) {
      throw new Error(`Ligne ${y} de la carte : largeur ${row.length} au lieu de ${width}`);
    }
    return [...row].map((c, x): Terrain => {
      const t = TERRAIN_CHARS[c];
      if (!t) throw new Error(`Case inconnue « ${c} » en (${x}, ${y})`);
      return t;
    });
  });
  return { width, height, tiles };
}

export function inBounds(map: BattleMap, p: Pos): boolean {
  return p.x >= 0 && p.y >= 0 && p.x < map.width && p.y < map.height;
}

export function terrainAt(map: BattleMap, p: Pos): Terrain {
  return inBounds(map, p) ? map.tiles[p.y][p.x] : 'wall';
}

export function isWalkable(map: BattleMap, p: Pos): boolean {
  const t = terrainAt(map, p);
  return t === 'floor' || t === 'difficult';
}

/** Coût pour entrer dans une case. */
export function moveCost(map: BattleMap, p: Pos): number {
  return terrainAt(map, p) === 'difficult' ? 2 : 1;
}

/** Distance en cases (diagonales comprises). */
export function gridDistance(a: Pos, b: Pos): number {
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
}

const DIRECTIONS: Pos[] = [
  { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 },
  { x: 1, y: 1 }, { x: 1, y: -1 }, { x: -1, y: 1 }, { x: -1, y: -1 },
];

/** Cases voisines praticables. On ne coupe pas l'angle d'un mur ou d'un obstacle en diagonale. */
export function neighbors(map: BattleMap, p: Pos): Pos[] {
  const result: Pos[] = [];
  for (const d of DIRECTIONS) {
    const next = { x: p.x + d.x, y: p.y + d.y };
    if (!isWalkable(map, next)) continue;
    if (d.x !== 0 && d.y !== 0) {
      if (!isWalkable(map, { x: p.x + d.x, y: p.y }) || !isWalkable(map, { x: p.x, y: p.y + d.y })) {
        continue;
      }
    }
    result.push(next);
  }
  return result;
}

export interface ReachNode {
  pos: Pos;
  cost: number;
  prev: string | null;
  /** Faux si la case est occupée : on peut la traverser mais pas s'y arrêter. */
  canStop: boolean;
}

export interface MoveConstraints {
  /** Cases infranchissables (occupées par un ennemi). */
  blocked: Set<string>;
  /** Cases où l'on ne peut pas s'arrêter (occupées par n'importe qui). */
  occupied: Set<string>;
}

/**
 * Toutes les cases atteignables depuis `start` pour un coût ≤ `maxCost`
 * (algorithme de Dijkstra : le terrain difficile coûte 2).
 * La case de départ est incluse (coût 0). Les cases occupées par un allié
 * peuvent être traversées mais sont marquées `canStop: false`.
 */
export function reachableCells(
  map: BattleMap,
  start: Pos,
  maxCost: number,
  constraints: MoveConstraints,
): Map<string, ReachNode> {
  const best = new Map<string, ReachNode>();
  const done = new Set<string>();
  best.set(posKey(start), { pos: start, cost: 0, prev: null, canStop: true });
  const open: ReachNode[] = [best.get(posKey(start))!];
  while (open.length > 0) {
    // La grille est petite : un tri suffit comme file de priorité.
    open.sort((a, b) => a.cost - b.cost);
    const current = open.shift()!;
    const ck = posKey(current.pos);
    if (done.has(ck)) continue;
    done.add(ck);
    for (const n of neighbors(map, current.pos)) {
      const k = posKey(n);
      if (done.has(k) || constraints.blocked.has(k)) continue;
      const cost = current.cost + moveCost(map, n);
      if (cost > maxCost) continue;
      const known = best.get(k);
      if (known && known.cost <= cost) continue;
      const node = { pos: n, cost, prev: ck, canStop: !constraints.occupied.has(k) };
      best.set(k, node);
      open.push(node);
    }
  }
  return best;
}

/** Reconstruit le chemin (sans la case de départ) jusqu'à `dest`. */
export function pathTo(reach: Map<string, ReachNode>, dest: Pos): Pos[] | null {
  let node = reach.get(posKey(dest));
  if (!node || !node.canStop) return null;
  const path: Pos[] = [];
  while (node && node.prev !== null) {
    path.unshift(node.pos);
    node = reach.get(node.prev);
  }
  return path;
}

/** Cases traversées par la ligne de `a` à `b` (Bresenham), extrémités exclues. */
export function lineCells(a: Pos, b: Pos): Pos[] {
  const cells: Pos[] = [];
  let x = a.x;
  let y = a.y;
  const dx = Math.abs(b.x - a.x);
  const dy = -Math.abs(b.y - a.y);
  const sx = a.x < b.x ? 1 : -1;
  const sy = a.y < b.y ? 1 : -1;
  let err = dx + dy;
  while (!(x === b.x && y === b.y)) {
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
    if (!(x === b.x && y === b.y)) cells.push({ x, y });
  }
  return cells;
}

/** Ligne de vue : aucun mur entre les deux cases (on accepte si la ligne est dégagée dans un des deux sens). */
export function hasLineOfSight(map: BattleMap, a: Pos, b: Pos): boolean {
  const clear = (from: Pos, to: Pos) => lineCells(from, to).every((c) => terrainAt(map, c) !== 'wall');
  return clear(a, b) || clear(b, a);
}

/** Couvert partiel : un obstacle bas juste devant la cible, sur la ligne de tir. */
export function hasCover(map: BattleMap, from: Pos, target: Pos): boolean {
  const covered = (a: Pos, b: Pos) =>
    lineCells(a, b).some((c) => terrainAt(map, c) === 'low' && gridDistance(c, target) === 1);
  return covered(from, target) || covered(target, from);
}
