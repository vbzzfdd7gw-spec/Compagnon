import type { ClassId, TalentNode } from './types';

/**
 * Arbres de talents : 3 rangs de 3 talents par classe. Un point par niveau.
 * Pour prendre un talent du rang N, il faut déjà un talent du rang N − 1.
 * Ajouter un talent = ajouter une entrée (effets chiffrés seulement).
 */
export const TALENTS: Record<ClassId, TalentNode[]> = {
  guerrier: [
    { id: 'g-garde', name: 'Garde haute', row: 1, description: '+1 CA.', effect: { mods: { ac: 1 } } },
    { id: 'g-puissance', name: 'Coups puissants', row: 1, description: '+1 aux dégâts au corps à corps.', effect: { mods: { damageMelee: 1 } } },
    { id: 'g-robuste', name: 'Peau tannée', row: 1, description: '+2 PV par niveau.', effect: { mods: { maxHpPerLevel: 2 } } },
    { id: 'g-souffle', name: 'Souffle inépuisable', row: 2, description: 'Second souffle : une utilisation de plus et +3 PV.', effect: { mods: { secondWindUses: 1, secondWindBonus: 3 } } },
    { id: 'g-precision', name: 'Précision martiale', row: 2, description: '+1 aux attaques au corps à corps et à distance.', effect: { mods: { attackMelee: 1, attackRanged: 1 } } },
    { id: 'g-veteran', name: 'Réflexes de vétéran', row: 2, description: '+3 à l’initiative.', effect: { mods: { initiative: 3 } } },
    { id: 'g-critique', name: 'Lame affûtée', row: 3, description: 'Coup critique sur un résultat de 1 de moins.', effect: { mods: { critRange: 1 } } },
    { id: 'g-inebranlable', name: 'Inébranlable', row: 3, description: '+1 à tous les jets de sauvegarde et +5 PV.', effect: { mods: { saves: 1, maxHp: 5 } } },
    { id: 'g-colosse', name: 'Force du colosse', row: 3, description: '+1 FOR et +1 aux dégâts au corps à corps.', effect: { abilities: { FOR: 1 }, mods: { damageMelee: 1 } } },
  ],
  magicien: [
    { id: 'm-feu', name: 'Feu intérieur', row: 1, description: '+2 dégâts aux sorts de feu.', effect: { mods: { damageFire: 2 } } },
    { id: 'm-concentration', name: 'Esprit discipliné', row: 1, description: '+3 aux sauvegardes de concentration.', effect: { mods: { concentration: 3 } } },
    { id: 'm-reserve', name: 'Réserve arcanique', row: 1, description: '+1 emplacement de sort du 1er niveau.', effect: { mods: { extraSlot1: 1 } } },
    { id: 'm-mineurs', name: 'Sorts mineurs aiguisés', row: 2, description: '+2 dégâts aux sorts mineurs.', effect: { mods: { damageCantrip: 2 } } },
    { id: 'm-projectiles', name: 'Nuée de projectiles', row: 2, description: 'Projectile magique : +1 fléchette.', effect: { mods: { magicMissileDarts: 1 } } },
    { id: 'm-visee', name: 'Visée arcanique', row: 2, description: '+1 aux attaques de sort.', effect: { mods: { attackSpell: 1 } } },
    { id: 'm-maitrise', name: 'Maîtrise des sorts', row: 3, description: '+1 au DD de vos sorts.', effect: { mods: { spellDC: 1 } } },
    { id: 'm-defense', name: 'Protection arcanique', row: 3, description: '+1 CA et +1 aux jets de sauvegarde.', effect: { mods: { ac: 1, saves: 1 } } },
    { id: 'm-genie', name: 'Génie', row: 3, description: '+1 INT et +2 à l’initiative.', effect: { abilities: { INT: 1 }, mods: { initiative: 2 } } },
  ],
  clerc: [
    { id: 'c-main', name: 'Main guérisseuse', row: 1, description: '+2 PV à chaque soin.', effect: { mods: { healBonus: 2 } } },
    { id: 'c-foi', name: 'Foi inébranlable', row: 1, description: '+3 aux sauvegardes de concentration.', effect: { mods: { concentration: 3 } } },
    { id: 'c-benediction', name: 'Bénédiction élargie', row: 1, description: 'Bénédiction : une cible de plus.', effect: { mods: { blessTargets: 1 } } },
    { id: 'c-flamme', name: 'Flamme ardente', row: 2, description: 'Flamme sacrée : +3 dégâts.', effect: { mods: { sacredFlameDamage: 3 } } },
    { id: 'c-bouclier', name: 'Bouclier de la foi', row: 2, description: '+1 CA.', effect: { mods: { ac: 1 } } },
    { id: 'c-abondance', name: 'Soins abondants', row: 2, description: 'Vos soins lancent 1d4 de plus.', effect: { mods: { healDice: 1 } } },
    { id: 'c-voix', name: 'Voix divine', row: 3, description: '+1 au DD et aux attaques de vos sorts.', effect: { mods: { spellDC: 1, attackSpell: 1 } } },
    { id: 'c-endurance', name: 'Endurance sacrée', row: 3, description: '+2 PV par niveau.', effect: { mods: { maxHpPerLevel: 2 } } },
    { id: 'c-conduit', name: 'Conduit fervent', row: 3, description: '+1 utilisation de Conduit divin.', effect: { mods: { channelUses: 1 } } },
  ],
  roublard: [
    { id: 'r-pied', name: 'Pied léger', row: 1, description: '+1 case de déplacement.', effect: { mods: { speed: 1 } } },
    { id: 'r-lame', name: 'Lame précise', row: 1, description: '+1 aux attaques au corps à corps.', effect: { mods: { attackMelee: 1 } } },
    { id: 'r-reflexes', name: 'Réflexes', row: 1, description: '+3 à l’initiative.', effect: { mods: { initiative: 3 } } },
    { id: 'r-isole', name: 'Coup bas', row: 2, description: 'Attaque sournoise : +1d6 contre une cible sans allié à côté d’elle.', effect: { mods: { sneakIsolated: 1 } } },
    { id: 'r-venin', name: 'Lames enduites', row: 2, description: 'Attaque sournoise : +1d4 dégâts de poison.', effect: { mods: { sneakPoison: 1 } } },
    { id: 'r-esquive', name: 'Insaisissable', row: 2, description: '+1 CA.', effect: { mods: { ac: 1 } } },
    { id: 'r-tueur', name: 'Tueur', row: 3, description: 'Coup critique sur un résultat de 1 de moins.', effect: { mods: { critRange: 1 } } },
    { id: 'r-tir', name: 'Tir embusqué', row: 3, description: '+2 aux attaques à distance.', effect: { mods: { attackRanged: 2 } } },
    { id: 'r-agilite', name: 'Agilité féline', row: 3, description: '+1 DEX et +1 aux jets de sauvegarde.', effect: { abilities: { DEX: 1 }, mods: { saves: 1 } } },
  ],
};
