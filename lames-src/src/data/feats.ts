import type { FeatDef } from './types';

/** Dons (au niveau 4, à la place de +2 à une caractéristique). */
export const FEATS: FeatDef[] = [
  { id: 'robuste', name: 'Robuste', description: '+2 PV maximum par niveau.', effect: { mods: { maxHpPerLevel: 2 } } },
  { id: 'alerte', name: 'Alerte', description: '+5 à l’initiative.', effect: { mods: { initiative: 5 } } },
  { id: 'mage-guerre', name: 'Mage de guerre', description: 'Avantage aux sauvegardes de concentration.', effect: { mods: { concentrationAdvantage: 1 } } },
  { id: 'mobile', name: 'Mobile', description: '+2 cases de déplacement. La créature que vous attaquez au contact ne peut pas vous porter d’attaque d’opportunité ce tour-ci.', effect: { mods: { speed: 2, mobile: 1 } } },
  { id: 'sentinelle', name: 'Sentinelle', description: 'Une créature que vous touchez par une attaque d’opportunité est immobilisée pour le reste de son tour.', effect: { mods: { sentinel: 1 } } },
  { id: 'tireur-elite', name: 'Tireur d’élite', description: 'Pas de désavantage à longue portée et le couvert est ignoré. +1 aux attaques à distance.', effect: { mods: { sharpshooter: 1, attackRanged: 1 } } },
  { id: 'chanceux', name: 'Chanceux', description: '3 points de chance par combat : une attaque ratée est relancée automatiquement.', effect: { mods: { luck: 3 } } },
];

export const FEAT_BY_ID: Record<string, FeatDef> = Object.fromEntries(FEATS.map((f) => [f.id, f]));
