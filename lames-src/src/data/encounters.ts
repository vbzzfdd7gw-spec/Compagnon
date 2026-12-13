import type { Pos } from '../rules/grid';
import type { CreatureTemplate } from './types';
import { GOBLIN, WARRIOR } from './creatures';

export interface Placement {
  template: CreatureTemplate;
  pos: Pos;
  name?: string;
}

export interface Encounter {
  id: string;
  title: string;
  /** « # » mur, « . » sol. 16 × 12 cases. */
  map: string[];
  placements: Placement[];
}

export const PROTOTYPE_ENCOUNTER: Encounter = {
  id: 'prototype',
  title: 'Embuscade sur la route de la Marche',
  map: [
    '################',
    '#..............#',
    '#..............#',
    '#....##........#',
    '#....##....#...#',
    '#..........#...#',
    '#..........#...#',
    '#...#..........#',
    '#...#....##....#',
    '#.........#....#',
    '#..............#',
    '################',
  ],
  placements: [
    { template: WARRIOR, pos: { x: 2, y: 9 } },
    { template: GOBLIN, pos: { x: 12, y: 2 }, name: 'Gobelin 1' },
    { template: GOBLIN, pos: { x: 13, y: 8 }, name: 'Gobelin 2' },
  ],
};
