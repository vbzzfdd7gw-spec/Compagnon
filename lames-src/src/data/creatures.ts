import type { CreatureTemplate } from './types';

/** Héros (étape 1 : uniquement le guerrier). */
export const WARRIOR: CreatureTemplate = {
  id: 'guerrier',
  name: 'Brunhilde',
  faction: 'heroes',
  maxHp: 12, // d10 + mod. CON (+2)
  armorClass: 16, // cotte de mailles
  abilities: { FOR: 16, DEX: 12, CON: 14, INT: 10, SAG: 12, CHA: 10 },
  proficiencyBonus: 2,
  speed: 6,
  weapon: {
    name: 'Épée longue',
    damageDice: '1d8',
    damageType: 'tranchants',
    ability: 'FOR',
    reach: 1,
  },
  color: 0x3f7fd0,
  glyph: 'G',
};

/** Gobelin (SRD 5.1) : CA 15, 7 PV, cimeterre +4 (1d6+2 tranchants). */
export const GOBLIN: CreatureTemplate = {
  id: 'gobelin',
  name: 'Gobelin',
  faction: 'enemies',
  maxHp: 7,
  armorClass: 15, // armure de cuir + bouclier
  abilities: { FOR: 8, DEX: 14, CON: 10, INT: 10, SAG: 8, CHA: 8 },
  proficiencyBonus: 2,
  speed: 6,
  weapon: {
    name: 'Cimeterre',
    damageDice: '1d6',
    damageType: 'tranchants',
    ability: 'DEX', // arme de finesse
    reach: 1,
  },
  color: 0x6a9a3a,
  glyph: 'g',
};
