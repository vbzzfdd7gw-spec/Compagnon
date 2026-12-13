import type { CreatureTemplate, Weapon } from './types';

const LONGSWORD: Weapon = {
  name: 'Épée longue',
  damageDice: '1d8',
  damageType: 'tranchants',
  ability: 'FOR',
  kind: 'melee',
  reach: 1,
};

const SCIMITAR: Weapon = {
  name: 'Cimeterre',
  damageDice: '1d6',
  damageType: 'tranchants',
  ability: 'DEX', // arme de finesse
  kind: 'melee',
  reach: 1,
};

const SHORTBOW: Weapon = {
  name: 'Arc court',
  damageDice: '1d6',
  damageType: 'perforants',
  ability: 'DEX',
  kind: 'ranged',
  range: { normal: 16, long: 64 }, // 24 m / 96 m
};

/** Héros (étape 1 : uniquement la guerrière). */
export const WARRIOR: CreatureTemplate = {
  id: 'guerrier',
  name: 'Brunhilde',
  title: 'Guerrière niv. 1 · style Duel',
  faction: 'heroes',
  level: 1,
  maxHp: 12, // d10 + mod. CON (+2)
  armorClass: 16, // cotte de mailles
  abilities: { FOR: 16, DEX: 12, CON: 14, INT: 10, SAG: 12, CHA: 10 },
  proficiencyBonus: 2,
  speed: 6,
  weapons: [LONGSWORD],
  features: ['secondWind', 'dueling'],
  ai: 'melee',
  token: 'token-warrior',
  color: 0x3f7fd0,
};

/** Gobelin (SRD 5.1) : CA 15, 7 PV, cimeterre +4 (1d6+2), Fuite agile. */
export const GOBLIN: CreatureTemplate = {
  id: 'gobelin',
  name: 'Gobelin',
  title: 'Petit humanoïde',
  faction: 'enemies',
  level: 1,
  maxHp: 7,
  armorClass: 15, // armure de cuir + bouclier
  abilities: { FOR: 8, DEX: 14, CON: 10, INT: 10, SAG: 8, CHA: 8 },
  proficiencyBonus: 2,
  speed: 6,
  weapons: [SCIMITAR],
  features: ['nimbleEscape'],
  ai: 'melee',
  token: 'token-goblin',
  color: 0x6a9a3a,
};

/** Le même gobelin du SRD, qui préfère son arc court (+4, 1d6+2). */
export const GOBLIN_ARCHER: CreatureTemplate = {
  ...GOBLIN,
  id: 'gobelin-archer',
  name: 'Gobelin archer',
  armorClass: 13, // sans bouclier pour tirer à l'arc
  weapons: [SHORTBOW, SCIMITAR],
  ai: 'archer',
  token: 'token-goblin-archer',
  color: 0x8a7a3a,
};
