import type { ActionDef } from './types';

/**
 * Actions et sorts (SRD 5.1). 1 case = 1,5 m. Le moteur lit ces données :
 * ajouter un sort simple (dégâts, soins, état) ne demande qu'une entrée ici.
 */
const list: ActionDef[] = [
  // ---------------------------------------------------------------- communes
  { id: 'attack', name: 'Attaque', icon: '⚔', cost: 'action', target: 'enemy', special: 'attack', fx: 'slash', description: 'Attaque avec votre arme (au contact ou à distance).' },
  { id: 'dash', name: 'Foncer', icon: '»', cost: 'action', target: 'none', special: 'dash', fx: 'none', description: 'Double votre déplacement pour ce tour.' },
  { id: 'disengage', name: 'Se désengager', icon: '↶', cost: 'action', target: 'none', special: 'disengage', fx: 'none', description: 'Vos déplacements ne provoquent pas d’attaque d’opportunité ce tour-ci.' },
  { id: 'dodge', name: 'Esquiver', icon: '◈', cost: 'action', target: 'none', special: 'dodge', fx: 'buff', color: 0x9fc7ff, description: 'Jusqu’à votre prochain tour, les attaques contre vous ont un désavantage et vous avez l’avantage aux sauvegardes de DEX.' },
  { id: 'potion', name: 'Potion de soins', icon: '⚱', cost: 'action', target: 'ally', range: 1, special: 'potion', fx: 'heal', description: 'Boire ou faire boire une potion de soins (2d4 + 2) à un allié au contact, même à terre.' },

  { id: 'fastPotion', name: 'Mains lestes : potion', icon: '⚱', cost: 'bonus', target: 'ally', range: 1, special: 'potion', fx: 'heal', description: 'Voleur : potion de soins en action bonus.' },

  // ---------------------------------------------------------------- guerrier
  { id: 'secondWind', name: 'Second souffle', icon: '♥', cost: 'bonus', target: 'self', resource: 'secondWind', special: 'secondWind', fx: 'heal', description: 'Récupère 1d10 + niveau PV. Se recharge au repos court.' },
  { id: 'actionSurge', name: 'Fougue', icon: '✦', cost: 'none', target: 'self', resource: 'actionSurge', special: 'actionSurge', fx: 'buff', color: 0xffc04a, description: 'Une action supplémentaire ce tour-ci. Se recharge au repos court.' },
  { id: 'tripAttack', name: 'Attaque renversante', icon: '⤓', cost: 'action', target: 'enemy', resource: 'superiority', special: 'maneuver', rider: { save: 'FOR', condition: 'prone' }, fx: 'slash', description: 'Attaque + 1d8 dégâts (dé de supériorité). Sauvegarde de FOR ou la cible tombe à terre.' },
  { id: 'menacingAttack', name: 'Attaque menaçante', icon: '☠', cost: 'action', target: 'enemy', resource: 'superiority', special: 'maneuver', rider: { save: 'SAG', condition: 'frightened' }, fx: 'slash', description: 'Attaque + 1d8 dégâts (dé de supériorité). Sauvegarde de SAG ou la cible est effrayée.' },

  // ---------------------------------------------------------------- roublard
  { id: 'cunningDash', name: 'Ruse : foncer', icon: '»', cost: 'bonus', target: 'none', special: 'dash', fx: 'none', description: 'Action rusée : Foncer en action bonus.' },
  { id: 'cunningDisengage', name: 'Ruse : se désengager', icon: '↶', cost: 'bonus', target: 'none', special: 'disengage', fx: 'none', description: 'Action rusée : se désengager en action bonus.' },
  { id: 'hide', name: 'Ruse : se cacher', icon: '◐', cost: 'bonus', target: 'none', special: 'hide', fx: 'buff', color: 0x6a5a8a, description: 'Test de Discrétion contre la Perception passive des ennemis. Caché : avantage à la prochaine attaque, les ennemis ont un désavantage pour vous toucher. Il faut un couvert ou être hors de vue, et aucun ennemi au contact.' },

  // ---------------------------------------------------------------- magicien : sorts mineurs
  { id: 'fireBolt', name: 'Trait de feu', icon: '🜂', cost: 'action', spellLevel: 0, target: 'enemy', range: 24, attack: 'spell-ranged', damage: { dice: '1d10', type: 'feu' }, cantripScaling: true, fx: 'bolt', color: 0xff7a2a, description: 'Attaque de sort à distance (36 m) : 1d10 dégâts de feu.' },
  { id: 'rayOfFrost', name: 'Rayon de givre', icon: '❄', cost: 'action', spellLevel: 0, target: 'enemy', range: 12, attack: 'spell-ranged', damage: { dice: '1d8', type: 'froid' }, condition: 'slowed', duration: 1, cantripScaling: true, fx: 'bolt', color: 0x8fd8ff, description: 'Attaque de sort à distance (18 m) : 1d8 dégâts de froid, la cible perd 2 cases de vitesse jusqu’à votre prochain tour.' },
  { id: 'shockingGrasp', name: 'Poigne électrique', icon: 'ϟ', cost: 'action', spellLevel: 0, target: 'enemy', range: 1, attack: 'spell-melee', damage: { dice: '1d8', type: 'foudre' }, condition: 'shocked', duration: 1, cantripScaling: true, fx: 'bolt', color: 0xb8a6ff, description: 'Attaque de sort au contact : 1d8 dégâts de foudre, la cible ne peut plus réagir (idéal pour s’éloigner sans attaque d’opportunité).' },
  // magicien : niveau 1
  { id: 'magicMissile', name: 'Projectile magique', icon: '✧', cost: 'action', spellLevel: 1, target: 'enemy', range: 24, damage: { dice: '1d4+1', type: 'force' }, hits: 3, special: 'magicMissile', fx: 'bolt', color: 0xc9a7ff, description: 'Trois fléchettes qui touchent toujours : 1d4 + 1 dégâts de force chacune. +1 fléchette par niveau d’emplacement supérieur.' },
  { id: 'burningHands', name: 'Mains brûlantes', icon: '🔥', cost: 'action', spellLevel: 1, target: 'point', range: 3, area: { shape: 'cone', size: 3 }, save: { ability: 'DEX', half: true }, damage: { dice: '3d6', type: 'feu' }, upcast: '1d6', fx: 'burst', color: 0xff6a1a, description: 'Cône de 4,5 m : 3d6 dégâts de feu, sauvegarde de DEX pour moitié. Attention aux alliés !' },
  { id: 'sleep', name: 'Sommeil', icon: '☾', cost: 'action', spellLevel: 1, target: 'point', range: 18, area: { shape: 'sphere', size: 4 }, special: 'sleep', condition: 'asleep', duration: 10, upcast: '2d8', fx: 'burst', color: 0x9a8aff, description: '5d8 PV de créatures endormies dans une sphère de 6 m, les plus faibles d’abord. Un dégât les réveille. Sans effet sur les morts-vivants.' },
  { id: 'mageArmor', name: 'Armure de mage', icon: '⛨', cost: 'action', spellLevel: 1, target: 'ally', range: 1, special: 'mageArmor', condition: 'mageArmor', fx: 'buff', color: 0x7ab0ff, description: 'Une créature sans armure a une CA de 13 + DEX pour le reste du combat.' },
  { id: 'shield', name: 'Bouclier (réaction)', icon: '⬡', cost: 'none', spellLevel: 1, target: 'none', fx: 'buff', color: 0x7ab0ff, description: 'Réaction automatique : quand une attaque vous toucherait, +5 CA jusqu’à votre prochain tour si cela la fait rater. Consomme un emplacement de niveau 1.' },
  // magicien : niveau 2
  { id: 'scorchingRay', name: 'Rayon ardent', icon: '☄', cost: 'action', spellLevel: 2, target: 'enemy', range: 24, attack: 'spell-ranged', damage: { dice: '2d6', type: 'feu' }, hits: 3, fx: 'bolt', color: 0xff8a2a, description: 'Trois rayons, chacun une attaque de sort : 2d6 dégâts de feu.' },
  { id: 'holdPerson', name: 'Immobilisation de personne', icon: '⛓', cost: 'action', spellLevel: 2, target: 'enemy', range: 12, save: { ability: 'SAG', half: false }, condition: 'paralyzed', concentration: true, onlyType: 'humanoïde', fx: 'debuff', color: 0xd8c27a, description: 'Un humanoïde est paralysé (sauvegarde de SAG, répétée à la fin de chacun de ses tours). Les attaques au contact contre lui sont des coups critiques. Concentration.' },
  { id: 'blur', name: 'Flou', icon: '≋', cost: 'action', spellLevel: 2, target: 'self', special: 'blur', condition: 'blurred', concentration: true, fx: 'buff', color: 0xa0b8ff, description: 'Les attaques contre vous ont un désavantage. Concentration.' },
  // magicien : niveau 3
  { id: 'fireball', name: 'Boule de feu', icon: '✺', cost: 'action', spellLevel: 3, target: 'point', range: 30, area: { shape: 'sphere', size: 4 }, save: { ability: 'DEX', half: true }, damage: { dice: '8d6', type: 'feu' }, upcast: '1d6', fx: 'burst', color: 0xff5a10, description: 'Explosion de 6 m de rayon : 8d6 dégâts de feu, sauvegarde de DEX pour moitié. Elle ne distingue pas amis et ennemis.' },

  // ---------------------------------------------------------------- clerc
  { id: 'sacredFlame', name: 'Flamme sacrée', icon: '☀', cost: 'action', spellLevel: 0, target: 'enemy', range: 12, save: { ability: 'DEX', half: false }, damage: { dice: '1d8', type: 'radiants' }, cantripScaling: true, fx: 'bolt', color: 0xfff0a0, description: 'Sauvegarde de DEX ou 1d8 dégâts radiants. Ignore le couvert.' },
  { id: 'cureWounds', name: 'Soins', icon: '✚', cost: 'action', spellLevel: 1, target: 'ally', range: 1, heal: { dice: '1d8', addMod: true }, upcast: '1d8', fx: 'heal', description: 'Une créature au contact récupère 1d8 + SAG PV (relève un allié à terre).' },
  { id: 'healingWord', name: 'Mot de guérison', icon: '✙', cost: 'bonus', spellLevel: 1, target: 'ally', range: 12, heal: { dice: '1d4', addMod: true }, upcast: '1d4', fx: 'heal', description: 'Action bonus, à 18 m : 1d4 + SAG PV.' },
  { id: 'bless', name: 'Bénédiction', icon: '✠', cost: 'action', spellLevel: 1, target: 'ally', range: 6, maxTargets: 3, special: 'bless', condition: 'blessed', concentration: true, fx: 'buff', color: 0xffe07a, description: 'Jusqu’à 3 alliés à 9 m ajoutent 1d4 à leurs attaques et sauvegardes. Concentration.' },
  { id: 'guidingBolt', name: 'Éclair traçant', icon: '✷', cost: 'action', spellLevel: 1, target: 'enemy', range: 24, attack: 'spell-ranged', damage: { dice: '4d6', type: 'radiants' }, condition: 'guided', duration: 1, upcast: '1d6', fx: 'bolt', color: 0xfff6c0, description: 'Attaque de sort : 4d6 dégâts radiants, et la prochaine attaque contre la cible a l’avantage.' },
  { id: 'inflictWounds', name: 'Blessure', icon: '✖', cost: 'action', spellLevel: 1, target: 'enemy', range: 1, attack: 'spell-melee', damage: { dice: '3d10', type: 'nécrotiques' }, upcast: '1d10', fx: 'bolt', color: 0x6a2a5a, description: 'Attaque de sort au contact : 3d10 dégâts nécrotiques.' },
  { id: 'spiritualWeapon', name: 'Arme spirituelle', icon: '⚒', cost: 'bonus', spellLevel: 2, target: 'enemy', range: 12, attack: 'spell-melee', damage: { dice: '1d8', type: 'force', addMod: true }, special: 'spiritualWeapon', fx: 'bolt', color: 0xffe07a, description: 'Action bonus : une arme spectrale frappe (1d8 + SAG, force), puis peut frapper à nouveau chaque tour en action bonus.' },
  { id: 'spiritualWeaponAttack', name: 'Frappe spirituelle', icon: '⚒', cost: 'bonus', target: 'enemy', range: 12, attack: 'spell-melee', damage: { dice: '1d8', type: 'force', addMod: true }, special: 'spiritualWeaponAttack', fx: 'bolt', color: 0xffe07a, description: 'L’arme spirituelle frappe une créature à 18 m (1d8 + SAG, force).' },
  { id: 'clericHold', name: 'Immobilisation de personne', icon: '⛓', cost: 'action', spellLevel: 2, target: 'enemy', range: 12, save: { ability: 'SAG', half: false }, condition: 'paralyzed', concentration: true, onlyType: 'humanoïde', fx: 'debuff', color: 0xd8c27a, description: 'Un humanoïde est paralysé (sauvegarde de SAG, répétée à la fin de chacun de ses tours). Concentration.' },
  { id: 'spiritGuardians', name: 'Esprits gardiens', icon: '❂', cost: 'action', spellLevel: 3, target: 'self', area: { shape: 'aura', size: 3 }, save: { ability: 'SAG', half: true }, damage: { dice: '3d8', type: 'radiants' }, special: 'spiritGuardians', condition: 'spiritGuardians', concentration: true, fx: 'buff', color: 0xfff0a0, description: 'Aura de 4,5 m : les ennemis qui y commencent leur tour subissent 3d8 dégâts radiants (SAG pour moitié) et y avancent moitié moins vite. Concentration.' },
  { id: 'turnUndead', name: 'Renvoi des morts-vivants', icon: '✝', cost: 'action', target: 'none', area: { shape: 'aura', size: 6 }, resource: 'channel', special: 'turnUndead', save: { ability: 'SAG', half: false }, condition: 'turned', duration: 10, fx: 'burst', color: 0xfff6c0, description: 'Conduit divin : les morts-vivants à 9 m fuient (sauvegarde de SAG). Au niveau 5, les plus faibles sont détruits.' },
  { id: 'preserveLife', name: 'Préservation de la vie', icon: '❦', cost: 'action', target: 'none', area: { shape: 'aura', size: 6 }, resource: 'channel', special: 'preserveLife', fx: 'heal', description: 'Conduit divin (Vie) : répartit 5 × niveau PV entre les alliés à 9 m (jusqu’à la moitié de leurs PV max).' },
  { id: 'warPriest', name: 'Prêtre de guerre', icon: '⚔', cost: 'bonus', target: 'enemy', resource: 'warPriest', special: 'warPriest', fx: 'slash', description: 'Domaine de la Guerre : une attaque d’arme en action bonus (SAG fois par repos long).' },
];

export const ACTIONS: Record<string, ActionDef> = Object.fromEntries(list.map((a) => [a.id, a]));

export function actionDef(id: string): ActionDef {
  const def = ACTIONS[id];
  if (!def) throw new Error(`Action inconnue : ${id}`);
  return def;
}

/** Libellé de la portée pour l'interface. */
export function rangeLabel(cells: number | undefined): string {
  if (!cells) return 'personnelle';
  if (cells <= 1) return 'contact';
  return `${(cells * 1.5).toLocaleString('fr-FR')} m`;
}
