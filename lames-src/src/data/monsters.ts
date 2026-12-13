import { W } from './items';
import type { CreatureTemplate, Weapon } from './types';

/** Monstres du SRD 5.1. Vitesse en cases (9 m = 6 cases). */

const bite: Weapon = { name: 'Morsure', damageDice: '2d4', damageType: 'perforants', ability: 'DEX', kind: 'melee', reach: 1, category: 'simple' };
const slam: Weapon = { name: 'Coup', damageDice: '1d6', damageType: 'contondants', ability: 'FOR', kind: 'melee', reach: 1, category: 'simple' };
const ogreClub: Weapon = { ...W.greatclub, name: 'Massue', damageDice: '2d8' };
const ogreJavelin: Weapon = { ...W.javelin, damageDice: '2d6' };
const bugbearStar: Weapon = { ...W.morningstar, damageDice: '2d8' };

const list: CreatureTemplate[] = [
  {
    id: 'gobelin', name: 'Gobelin', title: 'Humanoïde (gobelinoïde) · FP 1/4', faction: 'enemies', type: 'humanoïde', level: 1, cr: 0.25,
    maxHp: 7, armorClass: 15, abilities: { FOR: 8, DEX: 14, CON: 10, INT: 10, SAG: 8, CHA: 8 }, proficiencyBonus: 2, speed: 6,
    weapons: [W.scimitar, W.shortbow], traits: ['nimbleEscape'], ai: 'melee', token: 'goblin', color: 0x7fa03a, xp: 50,
  },
  {
    id: 'gobelin-archer', name: 'Archer gobelin', title: 'Humanoïde (gobelinoïde) · FP 1/4', faction: 'enemies', type: 'humanoïde', level: 1, cr: 0.25,
    maxHp: 7, armorClass: 13, abilities: { FOR: 8, DEX: 14, CON: 10, INT: 10, SAG: 8, CHA: 8 }, proficiencyBonus: 2, speed: 6,
    weapons: [W.shortbow, W.scimitar], traits: ['nimbleEscape'], ai: 'archer', token: 'goblin-archer', color: 0x9a7a3a, xp: 50,
  },
  {
    id: 'chef-gobelin', name: 'Chef gobelin', title: 'Humanoïde (gobelinoïde) · FP 1', faction: 'enemies', type: 'humanoïde', level: 3, cr: 1,
    maxHp: 21, armorClass: 17, abilities: { FOR: 10, DEX: 14, CON: 10, INT: 10, SAG: 8, CHA: 10 }, proficiencyBonus: 2, speed: 6,
    weapons: [W.scimitar, W.javelin], multiattack: 2, traits: ['nimbleEscape'], ai: 'melee', token: 'goblin-boss', color: 0xb0c040, xp: 200,
  },
  {
    id: 'loup', name: 'Loup', title: 'Bête · FP 1/4', faction: 'enemies', type: 'bête', level: 1, cr: 0.25,
    maxHp: 11, armorClass: 13, abilities: { FOR: 12, DEX: 15, CON: 12, INT: 3, SAG: 12, CHA: 6 }, proficiencyBonus: 2, speed: 8,
    weapons: [bite], traits: ['packTactics', 'knockdown'], ai: 'melee', token: 'wolf', color: 0x8a8a90, xp: 50,
  },
  {
    id: 'kobold', name: 'Kobold', title: 'Humanoïde (kobold) · FP 1/8', faction: 'enemies', type: 'humanoïde', level: 1, cr: 0.125,
    maxHp: 5, armorClass: 12, abilities: { FOR: 7, DEX: 15, CON: 9, INT: 8, SAG: 7, CHA: 8 }, proficiencyBonus: 2, speed: 6,
    weapons: [W.dagger, W.sling], traits: ['packTactics'], ai: 'melee', token: 'kobold', color: 0xc0603a, xp: 25,
  },
  {
    id: 'kobold-frondeur', name: 'Kobold frondeur', title: 'Humanoïde (kobold) · FP 1/8', faction: 'enemies', type: 'humanoïde', level: 1, cr: 0.125,
    maxHp: 5, armorClass: 12, abilities: { FOR: 7, DEX: 15, CON: 9, INT: 8, SAG: 7, CHA: 8 }, proficiencyBonus: 2, speed: 6,
    weapons: [W.sling, W.dagger], traits: ['packTactics'], ai: 'archer', token: 'kobold-slinger', color: 0xd08040, xp: 25,
  },
  {
    id: 'squelette', name: 'Squelette', title: 'Mort-vivant · FP 1/4', faction: 'enemies', type: 'mort-vivant', level: 1, cr: 0.25,
    maxHp: 13, armorClass: 13, abilities: { FOR: 10, DEX: 14, CON: 15, INT: 6, SAG: 8, CHA: 5 }, proficiencyBonus: 2, speed: 6,
    weapons: [W.shortsword, W.shortbow], traits: [], vulnerabilities: ['contondants'], immunities: ['poison'], ai: 'melee', token: 'skeleton', color: 0xd8d0b8, xp: 50,
  },
  {
    id: 'squelette-archer', name: 'Squelette archer', title: 'Mort-vivant · FP 1/4', faction: 'enemies', type: 'mort-vivant', level: 1, cr: 0.25,
    maxHp: 13, armorClass: 13, abilities: { FOR: 10, DEX: 14, CON: 15, INT: 6, SAG: 8, CHA: 5 }, proficiencyBonus: 2, speed: 6,
    weapons: [W.shortbow, W.shortsword], traits: [], vulnerabilities: ['contondants'], immunities: ['poison'], ai: 'archer', token: 'skeleton-archer', color: 0xc8c0a0, xp: 50,
  },
  {
    id: 'zombie', name: 'Zombie', title: 'Mort-vivant · FP 1/4', faction: 'enemies', type: 'mort-vivant', level: 1, cr: 0.25,
    maxHp: 22, armorClass: 8, abilities: { FOR: 13, DEX: 6, CON: 16, INT: 3, SAG: 6, CHA: 5 }, proficiencyBonus: 2, speed: 4,
    weapons: [slam], traits: ['undeadFortitude'], saves: ['SAG'], immunities: ['poison'], ai: 'melee', token: 'zombie', color: 0x6a8a5a, xp: 50,
  },
  {
    id: 'bandit', name: 'Bandit', title: 'Humanoïde · FP 1/8', faction: 'enemies', type: 'humanoïde', level: 1, cr: 0.125,
    maxHp: 11, armorClass: 12, abilities: { FOR: 11, DEX: 12, CON: 12, INT: 10, SAG: 10, CHA: 10 }, proficiencyBonus: 2, speed: 6,
    weapons: [W.scimitar, W.lightCrossbow], traits: [], ai: 'melee', token: 'bandit', color: 0x8a5a3a, xp: 25,
  },
  {
    id: 'bandit-arbaletrier', name: 'Arbalétrier bandit', title: 'Humanoïde · FP 1/8', faction: 'enemies', type: 'humanoïde', level: 1, cr: 0.125,
    maxHp: 11, armorClass: 12, abilities: { FOR: 11, DEX: 12, CON: 12, INT: 10, SAG: 10, CHA: 10 }, proficiencyBonus: 2, speed: 6,
    weapons: [W.lightCrossbow, W.scimitar], traits: [], ai: 'archer', token: 'bandit-archer', color: 0x7a6a4a, xp: 25,
  },
  {
    id: 'capitaine-bandit', name: 'Capitaine bandit', title: 'Humanoïde · FP 2', faction: 'enemies', type: 'humanoïde', level: 4, cr: 2,
    maxHp: 65, armorClass: 15, abilities: { FOR: 15, DEX: 16, CON: 14, INT: 14, SAG: 11, CHA: 14 }, proficiencyBonus: 2, speed: 6,
    weapons: [W.scimitar, W.dagger], multiattack: 3, saves: ['FOR', 'DEX', 'SAG'], traits: [], ai: 'melee', token: 'bandit-captain', color: 0xb04a3a, xp: 450, boss: true,
  },
  {
    id: 'orc', name: 'Orc', title: 'Humanoïde (orc) · FP 1/2', faction: 'enemies', type: 'humanoïde', level: 2, cr: 0.5,
    maxHp: 15, armorClass: 13, abilities: { FOR: 16, DEX: 12, CON: 16, INT: 7, SAG: 11, CHA: 10 }, proficiencyBonus: 2, speed: 6,
    weapons: [W.greataxe, W.javelin], traits: ['aggressive'], ai: 'melee', token: 'orc', color: 0x5a8a4a, xp: 100,
  },
  {
    id: 'hobgobelin', name: 'Hobgobelin', title: 'Humanoïde (gobelinoïde) · FP 1/2', faction: 'enemies', type: 'humanoïde', level: 2, cr: 0.5,
    maxHp: 11, armorClass: 18, abilities: { FOR: 13, DEX: 12, CON: 12, INT: 10, SAG: 10, CHA: 9 }, proficiencyBonus: 2, speed: 6,
    weapons: [W.longsword, W.longbow], traits: ['martialAdvantage'], ai: 'melee', token: 'hobgoblin', color: 0xc05a2a, xp: 100,
  },
  {
    id: 'hobgobelin-archer', name: 'Archer hobgobelin', title: 'Humanoïde (gobelinoïde) · FP 1/2', faction: 'enemies', type: 'humanoïde', level: 2, cr: 0.5,
    maxHp: 11, armorClass: 18, abilities: { FOR: 13, DEX: 12, CON: 12, INT: 10, SAG: 10, CHA: 9 }, proficiencyBonus: 2, speed: 6,
    weapons: [W.longbow, W.longsword], traits: ['martialAdvantage'], ai: 'archer', token: 'hobgoblin-archer', color: 0xa05a3a, xp: 100,
  },
  {
    id: 'gobelours', name: 'Gobelours', title: 'Humanoïde (gobelinoïde) · FP 1', faction: 'enemies', type: 'humanoïde', level: 3, cr: 1,
    maxHp: 27, armorClass: 16, abilities: { FOR: 15, DEX: 14, CON: 13, INT: 8, SAG: 11, CHA: 9 }, proficiencyBonus: 2, speed: 6,
    weapons: [bugbearStar, W.javelin], traits: ['brute'], ai: 'melee', token: 'bugbear', color: 0x9a6a3a, xp: 200,
  },
  {
    id: 'ogre', name: 'Ogre', title: 'Géant · FP 2', faction: 'enemies', type: 'géant', level: 5, cr: 2,
    maxHp: 59, armorClass: 11, abilities: { FOR: 19, DEX: 8, CON: 16, INT: 5, SAG: 7, CHA: 7 }, proficiencyBonus: 2, speed: 8,
    weapons: [ogreClub, ogreJavelin], traits: [], ai: 'melee', token: 'ogre', color: 0xa08a5a, xp: 450, boss: true,
  },
];

export const MONSTERS: Record<string, CreatureTemplate> = Object.fromEntries(list.map((m) => [m.id, m]));

export function monster(id: string): CreatureTemplate {
  const m = MONSTERS[id];
  if (!m) throw new Error(`Monstre inconnu : ${id}`);
  return m;
}
