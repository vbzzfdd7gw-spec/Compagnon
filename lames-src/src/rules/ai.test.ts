import { describe, expect, it } from 'vitest';
import { autoplay, nextAiStep } from './ai';
import { combatSetup, newCampaign } from './campaign';
import { createCombat, adjacentHostiles } from './combat';
import { seededRng } from './dice';
import { ENCOUNTERS } from '../data/encounters';
import { arena, heroC, mon } from './testing';
import { performAction } from './actions';

describe('IA des monstres', () => {
  it('un monstre de mêlée attaque la cible au contact', () => {
    const s = arena([[mon('orc'), { x: 1, y: 1 }], [heroC('magicien'), { x: 2, y: 1 }]]);
    expect(nextAiStep(s, s.units[0])).toMatchObject({ type: 'action', actionId: 'attack' });
  });
  it('un orc agressif charge en action bonus', () => {
    const s = arena([[mon('orc'), { x: 0, y: 0 }], [heroC('guerrier'), { x: 7, y: 4 }]], ['........', '........', '........', '........', '........']);
    s.units[0].movementLeft = 0;
    expect(nextAiStep(s, s.units[0])?.type).not.toBe('aggressive');
    s.units[0].movementLeft = 6;
    expect(nextAiStep(s, s.units[0])?.type).toBe('aggressive');
  });
  it('un archer gobelin au contact fuit avec Fuite agile', () => {
    const s = arena([[mon('gobelin-archer'), { x: 3, y: 2 }], [heroC('guerrier'), { x: 4, y: 2 }]]);
    expect(nextAiStep(s, s.units[0])).toMatchObject({ type: 'action', actionId: 'cunningDisengage' });
  });
  it('un mort-vivant repoussé s’enfuit', () => {
    const s = arena([[heroC('clerc', (h) => { h.level = 2; h.resources.channel = 1; }), { x: 0, y: 0 }], [mon('squelette'), { x: 2, y: 0 }]]);
    performAction(s, s.units[0].id, 'turnUndead', {}, () => 0);
    s.turnIndex = 1;
    s.units[1].movementLeft = 6;
    const step = nextAiStep(s, s.units[1]);
    expect(step?.type).toBe('move');
  });
});

describe('IA des héros', () => {
  it('le clerc relève un allié à terre', () => {
    const s = arena([[heroC('clerc'), { x: 0, y: 0 }], [heroC('magicien'), { x: 3, y: 0 }], [mon('gobelin'), { x: 7, y: 4 }]]);
    s.units[1].hp = 0;
    const step = nextAiStep(s, s.units[0]);
    expect(step).toMatchObject({ type: 'action', target: { unitId: s.units[1].id } });
  });
  it('le magicien désengagé ne reste pas au contact', () => {
    const s = arena([[heroC('magicien'), { x: 3, y: 2 }], [mon('orc'), { x: 4, y: 2 }], [heroC('guerrier'), { x: 0, y: 0 }]]);
    s.units[0].hasAction = false;
    s.units[0].disengaged = true;
    const step = nextAiStep(s, s.units[0]);
    expect(step?.type).toBe('move');
    void adjacentHostiles;
  });
});

describe('équilibrage', () => {
  it('l’équipe de niveau 1 gagne la plupart des combats du palier 1', () => {
    let wins = 0;
    let total = 0;
    for (const enc of ENCOUNTERS.filter((e) => e.tier === 1)) {
      for (let g = 0; g < 20; g++) {
        const c = newCampaign(g + 1);
        const s = createCombat(combatSetup(c, { id: 'x', row: 0, x: 0, kind: 'combat', next: [], encounter: enc.id }), seededRng(g * 31 + 7));
        autoplay(s, seededRng(g));
        total++;
        if (s.status === 'victory') wins++;
      }
    }
    expect(wins / total).toBeGreaterThan(0.85);
  });
});
