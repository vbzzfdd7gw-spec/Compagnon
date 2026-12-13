import type { Ability } from '../rules/abilities';
import type { Rarity } from './types';

/** Conséquence d'un choix d'événement. Le moteur de campagne les applique. */
export type EventOutcome =
  | { type: 'gold'; amount: number }
  | { type: 'xp'; amount: number }
  /** Soins (fraction des PV max) ou dégâts (fraction négative) pour toute l'équipe. */
  | { type: 'hp'; fraction: number }
  | { type: 'item'; rarity: Rarity }
  | { type: 'potion'; count: number }
  | { type: 'slots' }
  | { type: 'nothing' };

export interface EventChoice {
  label: string;
  /** Test de caractéristique du meilleur héros de l'équipe. */
  check?: { ability: Ability; dc: number };
  cost?: number;
  success: { text: string; outcomes: EventOutcome[] };
  failure?: { text: string; outcomes: EventOutcome[] };
}

export interface EventDef {
  id: string;
  title: string;
  text: string;
  choices: EventChoice[];
}

export const EVENTS: EventDef[] = [
  {
    id: 'autel',
    title: 'L’autel oublié',
    text: 'Au détour du chemin, un autel couvert de mousse porte le symbole effacé d’un dieu ancien. Une faible lueur pulse encore sous la pierre.',
    choices: [
      { label: 'Prier (Sagesse DD 12)', check: { ability: 'SAG', dc: 12 }, success: { text: 'Une chaleur bienveillante vous envahit. Vos blessures se referment.', outcomes: [{ type: 'hp', fraction: 0.5 }, { type: 'slots' }] }, failure: { text: 'Le dieu reste muet. Un frisson vous parcourt.', outcomes: [{ type: 'hp', fraction: -0.1 }] } },
      { label: 'Desceller la pierre (Force DD 14)', check: { ability: 'FOR', dc: 14 }, success: { text: 'Sous la dalle, une offrande oubliée !', outcomes: [{ type: 'item', rarity: 'peu commun' }] }, failure: { text: 'La pierre ne bouge pas et vous vous blessez.', outcomes: [{ type: 'hp', fraction: -0.15 }] } },
      { label: 'Passer son chemin', success: { text: 'Mieux vaut ne pas tenter les dieux.', outcomes: [{ type: 'nothing' }] } },
    ],
  },
  {
    id: 'colporteur',
    title: 'Le colporteur blessé',
    text: 'Un colporteur gît au bord de la route, une flèche gobeline dans la jambe. Sa mule broute à côté, chargée de ballots.',
    choices: [
      { label: 'Le soigner (Sagesse DD 10)', check: { ability: 'SAG', dc: 10 }, success: { text: 'Reconnaissant, il vous offre de l’or et une potion.', outcomes: [{ type: 'gold', amount: 60 }, { type: 'potion', count: 1 }] }, failure: { text: 'Vous faites de votre mieux ; il vous remercie d’une piécette.', outcomes: [{ type: 'gold', amount: 10 }] } },
      { label: 'Lui donner une potion', cost: 0, success: { text: 'Il se relève et vous confie un objet de sa marchandise.', outcomes: [{ type: 'potion', count: -1 }, { type: 'item', rarity: 'peu commun' }] } },
      { label: 'Le dépouiller', success: { text: 'Vous prenez sa bourse. Ce n’est pas très héroïque…', outcomes: [{ type: 'gold', amount: 90 }] } },
    ],
  },
  {
    id: 'pont',
    title: 'Le pont de cordes',
    text: 'Un pont de cordes enjambe un ravin. Les planches sont pourries, mais le détour prendrait une journée.',
    choices: [
      { label: 'Traverser prudemment (Dextérité DD 12)', check: { ability: 'DEX', dc: 12 }, success: { text: 'Vous traversez sans encombre et gagnez du temps.', outcomes: [{ type: 'xp', amount: 100 }] }, failure: { text: 'Une planche cède ! Vous vous rattrapez de justesse.', outcomes: [{ type: 'hp', fraction: -0.2 }] } },
      { label: 'Faire le détour', success: { text: 'La marche est longue, mais vous trouvez une source pour vous reposer.', outcomes: [{ type: 'hp', fraction: 0.2 }] } },
    ],
  },
  {
    id: 'bibliotheque',
    title: 'La tour du mage',
    text: 'Une tour effondrée. Au milieu des gravats, des grimoires à demi brûlés et un cercle runique encore actif.',
    choices: [
      { label: 'Étudier les runes (Intelligence DD 13)', check: { ability: 'INT', dc: 13 }, success: { text: 'Les runes libèrent leur énergie : votre magie se recharge et vous apprenez beaucoup.', outcomes: [{ type: 'slots' }, { type: 'xp', amount: 150 }] }, failure: { text: 'Le cercle crépite et vous projette en arrière.', outcomes: [{ type: 'hp', fraction: -0.15 }] } },
      { label: 'Fouiller les gravats', success: { text: 'Vous trouvez quelques pièces et une fiole intacte.', outcomes: [{ type: 'gold', amount: 40 }, { type: 'potion', count: 1 }] } },
    ],
  },
  {
    id: 'taverne',
    title: 'L’auberge du Sanglier',
    text: 'Une auberge isolée, encore ouverte. Un joueur de dés vous défie, et la soupe sent bon.',
    choices: [
      { label: 'Une nuit et un repas (30 po)', cost: 30, success: { text: 'Un vrai lit ! Vous repartez frais et dispos.', outcomes: [{ type: 'hp', fraction: 1 }, { type: 'slots' }] } },
      { label: 'Jouer aux dés (Charisme DD 13)', check: { ability: 'CHA', dc: 13 }, success: { text: 'Vous plumez le joueur.', outcomes: [{ type: 'gold', amount: 80 }] }, failure: { text: 'Vous perdez votre mise.', outcomes: [{ type: 'gold', amount: -30 }] } },
      { label: 'Repartir', success: { text: 'La route vous appelle.', outcomes: [{ type: 'nothing' }] } },
    ],
  },
  {
    id: 'piege',
    title: 'Le coffre piégé',
    text: 'Un coffre abandonné au milieu d’une salle vide. Trop beau pour être vrai ?',
    choices: [
      { label: 'Désamorcer le piège (Dextérité DD 14)', check: { ability: 'DEX', dc: 14 }, success: { text: 'Clic. Le piège est désarmé, le coffre est à vous.', outcomes: [{ type: 'item', rarity: 'rare' }] }, failure: { text: 'Une aiguille empoisonnée ! Le coffre ne contenait que quelques pièces.', outcomes: [{ type: 'hp', fraction: -0.25 }, { type: 'gold', amount: 30 }] } },
      { label: 'Le laisser', success: { text: 'La prudence est mère de sûreté.', outcomes: [{ type: 'nothing' }] } },
    ],
  },
];
