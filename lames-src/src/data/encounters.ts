import type { Encounter } from './types';
import { GOBLIN, GOBLIN_ARCHER, WARRIOR } from './creatures';

export type { Encounter, Placement } from './types';

export const PROTOTYPE_ENCOUNTER: Encounter = {
  id: 'prototype',
  title: 'Embuscade aux ruines de la Marche',
  map: [
    '################',
    '#......~~......#',
    '#..o...~~...o..#',
    '#....##........#',
    '#....##....#...#',
    '#~.........#.o.#',
    '#~~.....o..#...#',
    '#...#..........#',
    '#...#....##..~~#',
    '#.......o.#..~~#',
    '#..............#',
    '################',
  ],
  torches: [
    { x: 0, y: 3 },
    { x: 15, y: 3 },
    { x: 5, y: 3 },
    { x: 0, y: 9 },
    { x: 15, y: 9 },
    { x: 10, y: 8 },
  ],
  placements: [
    { template: WARRIOR, pos: { x: 2, y: 9 } },
    { template: GOBLIN, pos: { x: 12, y: 2 } },
    { template: GOBLIN_ARCHER, pos: { x: 13, y: 7 } },
  ],
};
