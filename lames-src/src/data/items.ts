import type { ItemDef, Weapon } from './types';

// ------------------------------------------------------------------ armes (SRD 5.1)

export const W = {
  longsword: { name: 'Épée longue', damageDice: '1d8', damageType: 'tranchants', ability: 'FOR', kind: 'melee', reach: 1, category: 'martial' },
  shortsword: { name: 'Épée courte', damageDice: '1d6', damageType: 'perforants', ability: 'DEX', finesse: true, kind: 'melee', reach: 1, category: 'martial' },
  rapier: { name: 'Rapière', damageDice: '1d8', damageType: 'perforants', ability: 'DEX', finesse: true, kind: 'melee', reach: 1, category: 'martial' },
  scimitar: { name: 'Cimeterre', damageDice: '1d6', damageType: 'tranchants', ability: 'DEX', finesse: true, kind: 'melee', reach: 1, category: 'martial' },
  mace: { name: 'Masse d’armes', damageDice: '1d6', damageType: 'contondants', ability: 'FOR', kind: 'melee', reach: 1, category: 'simple' },
  warhammer: { name: 'Marteau de guerre', damageDice: '1d8', damageType: 'contondants', ability: 'FOR', kind: 'melee', reach: 1, category: 'martial' },
  battleaxe: { name: 'Hache d’armes', damageDice: '1d8', damageType: 'tranchants', ability: 'FOR', kind: 'melee', reach: 1, category: 'martial' },
  greataxe: { name: 'Hache à deux mains', damageDice: '1d12', damageType: 'tranchants', ability: 'FOR', kind: 'melee', reach: 1, category: 'martial', twoHanded: true },
  greatsword: { name: 'Épée à deux mains', damageDice: '2d6', damageType: 'tranchants', ability: 'FOR', kind: 'melee', reach: 1, category: 'martial', twoHanded: true },
  greatclub: { name: 'Massue', damageDice: '1d8', damageType: 'contondants', ability: 'FOR', kind: 'melee', reach: 1, category: 'simple', twoHanded: true },
  morningstar: { name: 'Morgenstern', damageDice: '1d8', damageType: 'perforants', ability: 'FOR', kind: 'melee', reach: 1, category: 'martial' },
  quarterstaff: { name: 'Bâton', damageDice: '1d6', damageType: 'contondants', ability: 'FOR', kind: 'melee', reach: 1, category: 'simple' },
  dagger: { name: 'Dague', damageDice: '1d4', damageType: 'perforants', ability: 'DEX', finesse: true, kind: 'melee', reach: 1, category: 'simple' },
  spear: { name: 'Lance', damageDice: '1d6', damageType: 'perforants', ability: 'FOR', kind: 'melee', reach: 1, category: 'simple' },
  shortbow: { name: 'Arc court', damageDice: '1d6', damageType: 'perforants', ability: 'DEX', kind: 'ranged', range: { normal: 16, long: 64 }, category: 'simple', twoHanded: true },
  longbow: { name: 'Arc long', damageDice: '1d8', damageType: 'perforants', ability: 'DEX', kind: 'ranged', range: { normal: 30, long: 120 }, category: 'martial', twoHanded: true },
  lightCrossbow: { name: 'Arbalète légère', damageDice: '1d8', damageType: 'perforants', ability: 'DEX', kind: 'ranged', range: { normal: 16, long: 64 }, category: 'simple', twoHanded: true },
  javelin: { name: 'Javeline', damageDice: '1d6', damageType: 'perforants', ability: 'FOR', kind: 'ranged', range: { normal: 6, long: 24 }, category: 'simple' },
  sling: { name: 'Fronde', damageDice: '1d4', damageType: 'contondants', ability: 'DEX', kind: 'ranged', range: { normal: 6, long: 24 }, category: 'simple' },
} satisfies Record<string, Weapon>;

function magic(base: Weapon, bonus: number, name: string, extra: Partial<Weapon> = {}): Weapon {
  return { ...base, name, magic: bonus, ...extra };
}

// ------------------------------------------------------------------ catalogue

const list: ItemDef[] = [
  // Armes ordinaires
  { id: 'epee-longue', name: 'Épée longue', rarity: 'commun', slot: 'main', price: 15, description: 'Arme de guerre polyvalente.', weapon: W.longsword },
  { id: 'rapiere', name: 'Rapière', rarity: 'commun', slot: 'main', price: 25, description: 'Arme de finesse.', weapon: W.rapier },
  { id: 'epee-courte', name: 'Épée courte', rarity: 'commun', slot: 'main', price: 10, description: 'Arme de finesse légère.', weapon: W.shortsword },
  { id: 'masse', name: 'Masse d’armes', rarity: 'commun', slot: 'main', price: 5, description: 'Arme courante contondante.', weapon: W.mace },
  { id: 'marteau', name: 'Marteau de guerre', rarity: 'commun', slot: 'main', price: 15, description: 'Arme de guerre contondante.', weapon: W.warhammer },
  { id: 'hache', name: 'Hache d’armes', rarity: 'commun', slot: 'main', price: 10, description: 'Arme de guerre tranchante.', weapon: W.battleaxe },
  { id: 'epee-2m', name: 'Épée à deux mains', rarity: 'commun', slot: 'main', price: 50, description: 'À deux mains : pas de bouclier ni de style Duel.', weapon: W.greatsword },
  { id: 'baton', name: 'Bâton', rarity: 'commun', slot: 'main', price: 1, description: 'Arme courante.', weapon: W.quarterstaff },
  { id: 'dague', name: 'Dague', rarity: 'commun', slot: 'main', price: 2, description: 'Arme de finesse légère.', weapon: W.dagger },
  { id: 'arc-court', name: 'Arc court', rarity: 'commun', slot: 'ranged', price: 25, description: 'Arme à distance (24 m).', weapon: W.shortbow },
  { id: 'arc-long', name: 'Arc long', rarity: 'commun', slot: 'ranged', price: 50, description: 'Arme de guerre à distance (45 m).', weapon: W.longbow },
  { id: 'arbalete', name: 'Arbalète légère', rarity: 'commun', slot: 'ranged', price: 25, description: 'Arme à distance (24 m).', weapon: W.lightCrossbow },
  // Armes magiques
  { id: 'epee-longue-1', name: 'Épée longue +1', rarity: 'peu commun', slot: 'main', price: 400, description: '+1 à l’attaque et aux dégâts.', weapon: magic(W.longsword, 1, 'Épée longue +1') },
  { id: 'rapiere-1', name: 'Rapière +1', rarity: 'peu commun', slot: 'main', price: 400, description: '+1 à l’attaque et aux dégâts.', weapon: magic(W.rapier, 1, 'Rapière +1') },
  { id: 'masse-1', name: 'Masse d’armes +1', rarity: 'peu commun', slot: 'main', price: 400, description: '+1 à l’attaque et aux dégâts.', weapon: magic(W.mace, 1, 'Masse d’armes +1') },
  { id: 'baton-1', name: 'Bâton +1', rarity: 'peu commun', slot: 'main', price: 300, description: '+1 à l’attaque et aux dégâts.', weapon: magic(W.quarterstaff, 1, 'Bâton +1') },
  { id: 'arc-court-1', name: 'Arc court +1', rarity: 'peu commun', slot: 'ranged', price: 400, description: '+1 à l’attaque et aux dégâts.', weapon: magic(W.shortbow, 1, 'Arc court +1') },
  { id: 'arc-vigie', name: 'Arc de la vigie', rarity: 'peu commun', slot: 'ranged', price: 450, description: 'Arc court : avantage au premier tir du combat.', weapon: magic(W.shortbow, 0, 'Arc de la vigie', { firstShotAdvantage: true }) },
  { id: 'epee-longue-2', name: 'Épée longue +2', rarity: 'rare', slot: 'main', price: 1500, description: '+2 à l’attaque et aux dégâts.', weapon: magic(W.longsword, 2, 'Épée longue +2') },
  { id: 'lame-flamboyante', name: 'Lame flamboyante', rarity: 'rare', slot: 'main', price: 1800, description: 'Épée longue : +2d6 dégâts de feu.', weapon: magic(W.longsword, 0, 'Lame flamboyante', { extraDamage: { dice: '2d6', type: 'feu' } }) },
  { id: 'dague-venin', name: 'Dague venimeuse', rarity: 'rare', slot: 'main', price: 1200, description: 'Dague +1 : +1d6 dégâts de poison.', weapon: magic(W.dagger, 1, 'Dague venimeuse', { extraDamage: { dice: '1d6', type: 'poison' } }) },
  { id: 'masse-disruption', name: 'Masse de destruction', rarity: 'rare', slot: 'main', price: 1500, description: 'Masse +1 : +2d6 radiants.', weapon: magic(W.mace, 1, 'Masse de destruction', { extraDamage: { dice: '2d6', type: 'radiants' } }) },
  // Armures
  { id: 'cuir', name: 'Armure de cuir', rarity: 'commun', slot: 'armor', price: 10, description: 'CA 11 + DEX.', armor: { base: 11, dexMax: null, weight: 'light' } },
  { id: 'cuir-cloute', name: 'Armure de cuir clouté', rarity: 'commun', slot: 'armor', price: 45, description: 'CA 12 + DEX.', armor: { base: 12, dexMax: null, weight: 'light' } },
  { id: 'chemise-mailles', name: 'Chemise de mailles', rarity: 'commun', slot: 'armor', price: 50, description: 'CA 13 + DEX (max 2).', armor: { base: 13, dexMax: 2, weight: 'medium' } },
  { id: 'ecailles', name: 'Armure d’écailles', rarity: 'commun', slot: 'armor', price: 50, description: 'CA 14 + DEX (max 2).', armor: { base: 14, dexMax: 2, weight: 'medium' } },
  { id: 'demi-plate', name: 'Demi-plate', rarity: 'peu commun', slot: 'armor', price: 750, description: 'CA 15 + DEX (max 2).', armor: { base: 15, dexMax: 2, weight: 'medium' } },
  { id: 'cotte-mailles', name: 'Cotte de mailles', rarity: 'commun', slot: 'armor', price: 75, description: 'CA 16.', armor: { base: 16, dexMax: 0, weight: 'heavy' } },
  { id: 'clibanion', name: 'Clibanion', rarity: 'peu commun', slot: 'armor', price: 200, description: 'CA 17.', armor: { base: 17, dexMax: 0, weight: 'heavy' } },
  { id: 'harnois', name: 'Harnois', rarity: 'rare', slot: 'armor', price: 1500, description: 'CA 18.', armor: { base: 18, dexMax: 0, weight: 'heavy' } },
  { id: 'cuir-cloute-1', name: 'Cuir clouté +1', rarity: 'peu commun', slot: 'armor', price: 500, description: 'CA 13 + DEX.', armor: { base: 13, dexMax: null, weight: 'light' } },
  { id: 'cotte-mailles-1', name: 'Cotte de mailles +1', rarity: 'rare', slot: 'armor', price: 1500, description: 'CA 17.', armor: { base: 17, dexMax: 0, weight: 'heavy' } },
  { id: 'robe-archimage', name: 'Robe de l’archimage', rarity: 'très rare', slot: 'armor', price: 5000, description: 'Tissu : CA 15 + DEX, +2 au DD des sorts.', armor: { base: 15, dexMax: null, weight: 'light' }, effect: { mods: { spellDC: 2, attackSpell: 2 } } },
  // Boucliers
  { id: 'bouclier', name: 'Bouclier', rarity: 'commun', slot: 'offhand', price: 10, description: '+2 CA.', shield: 2 },
  { id: 'bouclier-1', name: 'Bouclier +1', rarity: 'peu commun', slot: 'offhand', price: 400, description: '+3 CA.', shield: 3 },
  // Accessoires
  { id: 'cape-protection', name: 'Cape de protection', rarity: 'peu commun', slot: 'accessory', price: 500, description: '+1 CA et +1 aux jets de sauvegarde.', effect: { mods: { ac: 1, saves: 1 } } },
  { id: 'anneau-protection', name: 'Anneau de protection', rarity: 'rare', slot: 'accessory', price: 1200, description: '+1 CA et +1 aux jets de sauvegarde.', effect: { mods: { ac: 1, saves: 1 } } },
  { id: 'gantelets-ogre', name: 'Gantelets de puissance d’ogre', rarity: 'peu commun', slot: 'accessory', price: 800, description: 'Votre FOR passe à 19.', effect: { setAbilities: { FOR: 19 } } },
  { id: 'bandeau-intellect', name: 'Bandeau d’intellect', rarity: 'peu commun', slot: 'accessory', price: 800, description: 'Votre INT passe à 19.', effect: { setAbilities: { INT: 19 } } },
  { id: 'amulette-sante', name: 'Amulette de santé', rarity: 'rare', slot: 'accessory', price: 1500, description: 'Votre CON passe à 19.', effect: { setAbilities: { CON: 19 } } },
  { id: 'bottes-arpenteur', name: 'Bottes de l’arpenteur', rarity: 'peu commun', slot: 'accessory', price: 500, description: '+1 case de déplacement.', effect: { mods: { speed: 1 } } },
  { id: 'anneau-vigilance', name: 'Anneau de vigilance', rarity: 'peu commun', slot: 'accessory', price: 400, description: '+3 à l’initiative.', effect: { mods: { initiative: 3 } } },
  { id: 'talisman-soigneur', name: 'Talisman du soigneur', rarity: 'peu commun', slot: 'accessory', price: 500, description: '+2 PV à chaque soin prodigué.', effect: { mods: { healBonus: 2 } } },
  { id: 'perle-pouvoir', name: 'Perle de pouvoir', rarity: 'peu commun', slot: 'accessory', price: 600, description: '+1 emplacement de sort de niveau 1.', effect: { mods: { extraSlot1: 1 } } },
  { id: 'pierre-chance', name: 'Pierre porte-bonheur', rarity: 'peu commun', slot: 'accessory', price: 700, description: '+1 aux jets de sauvegarde et +1 point de chance.', effect: { mods: { saves: 1, luck: 1 } } },
  { id: 'broche-bouclier', name: 'Broche de bouclier', rarity: 'peu commun', slot: 'accessory', price: 600, description: 'Résiste aux projectiles magiques : +1 CA.', effect: { mods: { ac: 1 } } },
  { id: 'ceinturon-geant', name: 'Ceinturon de force de géant', rarity: 'très rare', slot: 'accessory', price: 4000, description: 'Votre FOR passe à 21.', effect: { setAbilities: { FOR: 21 } } },
  // Consommables
  { id: 'potion-soins', name: 'Potion de soins', rarity: 'commun', slot: 'consumable', price: 50, description: 'Rend 2d4 + 2 PV.', heal: '2d4+2' },
  { id: 'potion-soins-sup', name: 'Potion de soins supérieurs', rarity: 'peu commun', slot: 'consumable', price: 150, description: 'Rend 4d4 + 4 PV.', heal: '4d4+4' },
];

export const ITEMS: Record<string, ItemDef> = Object.fromEntries(list.map((i) => [i.id, i]));

export function item(id: string): ItemDef {
  const def = ITEMS[id];
  if (!def) throw new Error(`Objet inconnu : ${id}`);
  return def;
}

export const RARITY_COLORS: Record<string, string> = {
  commun: '#e8e0cc',
  'peu commun': '#7ed36a',
  rare: '#6aaeff',
  'très rare': '#c48aff',
};
