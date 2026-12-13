import { describe, expect, it } from 'vitest';
import { availableNodes, buy, combatLoot, combatSetup, enterNode, finishCombat, loadCampaign, newCampaign, resolveEvent, ROWS, saveCampaign, sell, treasureLoot } from './campaign';
import { createCombat } from './combat';
import { seededRng } from './dice';
import { MAPS } from '../data/maps';
import { ENCOUNTERS } from '../data/encounters';
import { parseMap, isWalkable } from './grid';
import { EVENTS } from '../data/events';

describe('carte de campagne', () => {
  it('toutes les rangées sont reliées jusqu’au boss', () => {
    for (let seed = 1; seed < 30; seed++) {
      const c = newCampaign(seed);
      const byId = new Map(c.nodes.map((n) => [n.id, n]));
      for (const n of c.nodes) {
        if (n.row < ROWS - 1) expect(n.next.length).toBeGreaterThan(0);
        if (n.row > 0) expect(c.nodes.some((m) => m.next.includes(n.id))).toBe(true);
        for (const id of n.next) expect(byId.get(id)!.row).toBe(n.row + 1);
      }
      expect(c.nodes.filter((n) => n.kind === 'boss')).toHaveLength(1);
      expect(c.nodes.filter((n) => n.row === 0).every((n) => n.kind === 'combat')).toBe(true);
    }
  });
  it('on avance de rangée en rangée', () => {
    const c = newCampaign(3);
    const first = availableNodes(c)[0];
    enterNode(c, first.id);
    expect(c.inCombat).toBe(first.id);
    expect(availableNodes(c).every((n) => n.row === 1)).toBe(true);
    expect(() => enterNode(c, first.id)).toThrow();
  });
});

describe('données', () => {
  it('cartes valides : points d’apparition sur le sol et distincts', () => {
    for (const m of MAPS) {
      const map = parseMap(m.rows);
      expect(map.width).toBe(16);
      expect(map.height).toBe(12);
      const all = [...m.heroSpawns, ...m.enemySpawns].map((p) => `${p.x},${p.y}`);
      expect(new Set(all).size).toBe(all.length);
      for (const p of [...m.heroSpawns, ...m.enemySpawns]) expect(isWalkable(map, p)).toBe(true);
    }
  });
  it('chaque rencontre tient sur sa carte', () => {
    for (const e of ENCOUNTERS) {
      const m = MAPS.find((x) => x.id === e.map)!;
      expect(e.monsters.length).toBeLessThanOrEqual(m.enemySpawns.length);
    }
  });
  it('événements : chaque choix a une issue', () => {
    for (const e of EVENTS) for (const ch of e.choices) expect(ch.success.outcomes.length).toBeGreaterThan(0);
  });
});

describe('déroulement', () => {
  it('combat → butin → XP et repos court', () => {
    const c = newCampaign(7);
    const node = enterNode(c, availableNodes(c)[0].id);
    const state = createCombat(combatSetup(c, node), seededRng(1));
    expect(state.units.filter((u) => u.faction === 'heroes')).toHaveLength(4);
    state.status = 'victory';
    const hero = state.units.find((u) => u.heroId)!;
    hero.hp = 1;
    const loot = finishCombat(c, node, state);
    expect(loot).toEqual(combatLoot(c, node));
    expect(c.heroes[0].xp).toBe(175);
    expect(c.heroes[0].hp).toBeGreaterThan(1);
    expect(c.inCombat).toBeNull();
  });
  it('boutique : acheter et revendre', () => {
    const c = newCampaign(1);
    c.gold = 60;
    expect(buy(c, 'potion-soins')).toBe(true);
    expect(c.gold).toBe(10);
    expect(buy(c, 'potion-soins')).toBe(false);
    expect(sell(c, 'potion-soins')).toBe(true);
    expect(c.gold).toBe(35);
  });
  it('trésor : trois objets au choix', () => {
    const c = newCampaign(1);
    const node = c.nodes.find((n) => n.kind === 'treasure')!;
    expect(treasureLoot(c, node).choices).toHaveLength(3);
  });
  it('événement : test de caractéristique', () => {
    const c = newCampaign(1);
    const node = { ...c.nodes[5], kind: 'event' as const, event: 'pont' };
    const r = resolveEvent(c, node, 0, () => 0.99);
    expect(r.success).toBe(true);
    expect(c.heroes[0].xp).toBe(100);
  });
  it('sauvegarde et chargement', () => {
    const store = new Map<string, string>();
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
    const c = newCampaign(11);
    saveCampaign(c, storage);
    expect(loadCampaign(storage)).toEqual(c);
  });
});
