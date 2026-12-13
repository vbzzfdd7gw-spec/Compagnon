import { describe, expect, it } from 'vitest';
import { gridDistance, hasCover, hasLineOfSight, lineCells, neighbors, parseMap, pathTo, posKey, reachableCells } from './grid';

const none = { blocked: new Set<string>(), occupied: new Set<string>() };

describe('parseMap', () => {
  it('lit murs et sol', () => {
    const map = parseMap(['#.', '..']);
    expect(map.width).toBe(2);
    expect(map.height).toBe(2);
    expect(map.tiles[0][0]).toBe('wall');
    expect(map.tiles[1][1]).toBe('floor');
  });
  it('refuse des lignes de largeurs différentes', () => {
    expect(() => parseMap(['...', '..'])).toThrow();
  });
});

describe('gridDistance', () => {
  it('compte une diagonale comme une case', () => {
    expect(gridDistance({ x: 0, y: 0 }, { x: 3, y: 2 })).toBe(3);
    expect(gridDistance({ x: 1, y: 1 }, { x: 2, y: 2 })).toBe(1);
  });
});

describe('neighbors', () => {
  it('ne coupe pas l’angle d’un mur', () => {
    const map = parseMap(['..', '#.']);
    const n = neighbors(map, { x: 0, y: 0 }).map(posKey);
    expect(n).toContain('1,0');
    expect(n).not.toContain('1,1'); // diagonale bloquée par le mur en (0,1)
  });
});

describe('reachableCells', () => {
  const open = parseMap(['.........', '.........', '.........', '.........', '.........']);

  it('respecte le déplacement maximal', () => {
    const reach = reachableCells(open, { x: 0, y: 0 }, 2, none);
    expect(reach.get('2,2')?.cost).toBe(2);
    expect(reach.has('3,0')).toBe(false);
  });

  it('contourne les murs', () => {
    const map = parseMap(['.#.', '.#.', '...']);
    const reach = reachableCells(map, { x: 0, y: 0 }, 10, none);
    // Pas de diagonale qui frôle le mur : il faut faire le tour complet.
    expect(reach.get('2,0')?.cost).toBe(6);
    expect(pathTo(reach, { x: 2, y: 0 })?.map(posKey)).toEqual(['0,1', '0,2', '1,2', '2,2', '2,1', '2,0']);
  });

  it('ne traverse pas les ennemis', () => {
    const map = parseMap(['...', '###']);
    const reach = reachableCells(map, { x: 0, y: 0 }, 10, {
      blocked: new Set(['1,0']),
      occupied: new Set(['1,0']),
    });
    expect(reach.has('2,0')).toBe(false);
  });

  it('traverse un allié sans pouvoir s’y arrêter', () => {
    const map = parseMap(['...', '###']);
    const reach = reachableCells(map, { x: 0, y: 0 }, 10, {
      blocked: new Set(),
      occupied: new Set(['1,0']),
    });
    expect(reach.get('1,0')?.canStop).toBe(false);
    expect(pathTo(reach, { x: 1, y: 0 })).toBeNull();
    expect(pathTo(reach, { x: 2, y: 0 })?.map(posKey)).toEqual(['1,0', '2,0']);
  });
});

describe('terrain', () => {
  it('le terrain difficile coûte 2 cases', () => {
    const map = parseMap(['.~.']);
    const reach = reachableCells(map, { x: 0, y: 0 }, 10, none);
    expect(reach.get('1,0')?.cost).toBe(2);
    expect(reach.get('2,0')?.cost).toBe(3);
  });
  it('contourne le terrain difficile si c’est plus court', () => {
    const map = parseMap(['.~.', '...']);
    const reach = reachableCells(map, { x: 0, y: 0 }, 10, none);
    expect(reach.get('2,0')?.cost).toBe(2); // par (1,1)
  });
  it('les obstacles bas bloquent le passage', () => {
    const map = parseMap(['.o.', '###']);
    expect(reachableCells(map, { x: 0, y: 0 }, 10, none).has('2,0')).toBe(false);
  });
  it('refuse un caractère inconnu', () => {
    expect(() => parseMap(['.?.'])).toThrow();
  });
});

describe('lineCells', () => {
  it('donne les cases entre deux points', () => {
    expect(lineCells({ x: 0, y: 0 }, { x: 3, y: 0 }).map(posKey)).toEqual(['1,0', '2,0']);
    expect(lineCells({ x: 0, y: 0 }, { x: 2, y: 2 }).map(posKey)).toEqual(['1,1']);
    expect(lineCells({ x: 0, y: 0 }, { x: 1, y: 0 })).toEqual([]);
  });
});

describe('hasLineOfSight', () => {
  const map = parseMap(['.....', '..#..', '..o..']);
  it('les murs bloquent la vue', () => {
    expect(hasLineOfSight(map, { x: 0, y: 1 }, { x: 4, y: 1 })).toBe(false);
    expect(hasLineOfSight(map, { x: 0, y: 0 }, { x: 4, y: 0 })).toBe(true);
  });
  it('les obstacles bas ne bloquent pas la vue', () => {
    expect(hasLineOfSight(map, { x: 0, y: 2 }, { x: 4, y: 2 })).toBe(true);
  });
});

describe('hasCover', () => {
  const map = parseMap(['......', '...o..']);
  it('un obstacle bas juste devant la cible la couvre', () => {
    expect(hasCover(map, { x: 0, y: 1 }, { x: 4, y: 1 })).toBe(true);
  });
  it('pas de couvert si l’obstacle est loin de la cible', () => {
    expect(hasCover(map, { x: 0, y: 1 }, { x: 5, y: 1 })).toBe(false);
    expect(hasCover(map, { x: 0, y: 0 }, { x: 4, y: 0 })).toBe(false);
  });
});
