import type { EncounterDef } from './types';

/**
 * Rencontres par palier (1 : niveau 1-2, 2 : niveau 2-3, 3 : niveau 3-4, 4 : niveau 4-5).
 * Les monstres sont placés dans l'ordre des points d'apparition de la carte.
 */
export const ENCOUNTERS: EncounterDef[] = [
  // Palier 1
  { id: 'embuscade', title: 'Embuscade gobeline', tier: 1, kind: 'combat', monsters: ['gobelin', 'gobelin-archer', 'gobelin', 'gobelin-archer'], map: 'ruines' },
  { id: 'meute', title: 'La meute affamée', tier: 1, kind: 'combat', monsters: ['loup', 'loup', 'loup'], map: 'foret' },
  { id: 'kobolds', title: 'Le terrier des kobolds', tier: 1, kind: 'combat', monsters: ['kobold', 'kobold', 'kobold-frondeur', 'kobold', 'kobold-frondeur', 'kobold'], map: 'camp' },
  { id: 'detrousseurs', title: 'Détrousseurs de grand chemin', tier: 1, kind: 'combat', monsters: ['bandit', 'bandit-arbaletrier', 'bandit', 'bandit-arbaletrier'], map: 'pont' },
  { id: 'ossuaire', title: 'L’ossuaire', tier: 1, kind: 'combat', monsters: ['squelette', 'zombie', 'squelette-archer'], map: 'crypte' },
  // Palier 2
  { id: 'patrouille', title: 'Patrouille gobeline', tier: 2, kind: 'combat', monsters: ['gobelin', 'gobelin', 'gobelin-archer', 'gobelin-archer', 'loup', 'gobelin'], map: 'foret' },
  { id: 'raid-orc', title: 'Raid orc', tier: 2, kind: 'combat', monsters: ['orc', 'orc', 'gobelin-archer', 'gobelin'], map: 'ruines' },
  { id: 'morts-vivants', title: 'Les morts ne dorment pas', tier: 2, kind: 'combat', monsters: ['zombie', 'zombie', 'squelette-archer', 'squelette', 'squelette-archer'], map: 'crypte' },
  { id: 'meute-alpha', title: 'La meute et ses maîtres', tier: 2, kind: 'combat', monsters: ['loup', 'loup', 'gobelin-archer', 'loup', 'gobelin-archer'], map: 'foret' },
  { id: 'chef-gobelin', title: 'Le chef de clan', tier: 2, kind: 'elite', monsters: ['chef-gobelin', 'gobelin-archer', 'gobelin', 'gobelin-archer', 'loup'], map: 'camp' },
  // Palier 3
  { id: 'legion', title: 'Avant-garde hobgobeline', tier: 3, kind: 'combat', monsters: ['hobgobelin', 'hobgobelin', 'hobgobelin-archer', 'gobelin-archer', 'gobelin'], map: 'camp' },
  { id: 'horde', title: 'La horde', tier: 3, kind: 'combat', monsters: ['orc', 'orc', 'orc', 'gobelin-archer', 'gobelin-archer'], map: 'pont' },
  { id: 'gobelours', title: 'Le gobelours et sa bande', tier: 3, kind: 'combat', monsters: ['gobelours', 'gobelin', 'gobelin-archer', 'gobelin', 'gobelin-archer'], map: 'foret' },
  { id: 'capitaine', title: 'Le capitaine des Lames rouges', tier: 3, kind: 'elite', monsters: ['capitaine-bandit', 'bandit-arbaletrier', 'bandit', 'bandit-arbaletrier', 'bandit'], map: 'ruines' },
  { id: 'catacombes', title: 'Catacombes', tier: 3, kind: 'elite', monsters: ['zombie', 'zombie', 'squelette-archer', 'squelette-archer', 'zombie', 'squelette', 'squelette'], map: 'crypte' },
  // Palier 4
  { id: 'chasseurs', title: 'Chasseurs de têtes', tier: 4, kind: 'combat', monsters: ['gobelours', 'hobgobelin', 'hobgobelin-archer', 'gobelours', 'hobgobelin-archer'], map: 'antre' },
  { id: 'warband', title: 'Bande de guerre orque', tier: 4, kind: 'combat', monsters: ['orc', 'orc', 'hobgobelin-archer', 'orc', 'hobgobelin-archer', 'orc'], map: 'camp' },
  { id: 'capitaine-hobgobelin', title: 'Le fort hobgobelin', tier: 4, kind: 'elite', monsters: ['gobelours', 'hobgobelin', 'hobgobelin-archer', 'hobgobelin', 'hobgobelin-archer', 'gobelours'], map: 'camp' },
  // Boss
  { id: 'ogre', title: 'Grohm le Broyeur', tier: 4, kind: 'boss', monsters: ['ogre', 'orc', 'orc', 'gobelin-archer', 'gobelin-archer', 'gobelours'], map: 'antre' },
];

/** Nom propre donné au boss. */
export const BOSS_NAMES: Record<string, string> = { ogre: 'Grohm le Broyeur', 'capitaine-bandit': 'Capitaine Sarn', 'chef-gobelin': 'Krug, chef de clan' };
