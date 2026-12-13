/** Grille carrée, déplacement sur 8 directions (une diagonale coûte 1 case). */

export interface Pos {
  x: number;
  y: number;
}

export type Terrain = 'floor' | 'wall';

export interface BattleMap {
  width: number;
  height: number;
  /** tiles[y][x] */
  tiles: Terrain[][];
}

export const posKey = (p: Pos): string => `${p.x},${p.y}`;

export const samePos = (a: Pos, b: Pos): boolean => a.x === b.x && a.y === b.y;

/** Construit une carte à partir de lignes de texte : « # » mur, « . » sol. */
export function parseMap(rows: string[]): BattleMap {
  const height = rows.length;
  const width = rows[0]?.length ?? 0;
  const tiles = rows.map((row, y) => {
    if (row.length !== width) {
      throw new Error(`Ligne ${y} de la carte : largeur ${row.length} au lieu de ${width}`);
    }
    return [...row].map((c): Terrain => (c === '#' ? 'wall' : 'floor'));
  });
  return { width, height, tiles };
}

export function inBounds(map: BattleMap, p: Pos): boolean {
  return p.x >= 0 && p.y >= 0 && p.x < map.width && p.y < map.height;
}

export function isWalkable(map: BattleMap, p: Pos): boolean {
  return inBounds(map, p) && map.tiles[p.y][p.x] !== 'wall';
}

/** Distance en cases (diagonales comprises). */
export function gridDistance(a: Pos, b: Pos): number {
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
}

const DIRECTIONS: Pos[] = [
  { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 },
  { x: 1, y: 1 }, { x: 1, y: -1 }, { x: -1, y: 1 }, { x: -1, y: -1 },
];

/** Cases voisines praticables. On ne coupe pas l'angle d'un mur en diagonale. */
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
 * Toutes les cases atteignables depuis `start` pour un coût ≤ `maxCost`.
 * La case de départ est incluse (coût 0). Les cases occupées par un allié
 * peuvent être traversées mais sont marquées `canStop: false`.
 */
export function reachableCells(
  map: BattleMap,
  start: Pos,
  maxCost: number,
  constraints: MoveConstraints,
): Map<string, ReachNode> {
  const visited = new Map<string, ReachNode>();
  const startKey = posKey(start);
  visited.set(startKey, { pos: start, cost: 0, prev: null, canStop: true });
  // Toutes les cases coûtent 1 : un parcours en largeur suffit.
  let frontier: Pos[] = [start];
  while (frontier.length > 0) {
    const next: Pos[] = [];
    for (const current of frontier) {
      const currentNode = visited.get(posKey(current))!;
      if (currentNode.cost >= maxCost) continue;
      for (const n of neighbors(map, current)) {
        const k = posKey(n);
        if (visited.has(k) || constraints.blocked.has(k)) continue;
        visited.set(k, {
          pos: n,
          cost: currentNode.cost + 1,
          prev: posKey(current),
          canStop: !constraints.occupied.has(k),
        });
        next.push(n);
      }
    }
    frontier = next;
  }
  return visited;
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
