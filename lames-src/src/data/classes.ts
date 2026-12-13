import type { Ability, AbilityScores } from '../rules/abilities';
import type { ClassId, FeatureId, SubclassDef } from './types';

export interface LevelStep {
  level: number;
  features: FeatureId[];
  actions: string[];
  /** Texte affiché à la montée de niveau. */
  text: string;
}

export interface ClassDef {
  id: ClassId;
  name: string;
  hitDie: number;
  spellAbility?: Ability;
  /** Jets de sauvegarde maîtrisés. */
  saves: Ability[];
  armor: { light: boolean; medium: boolean; heavy: boolean; shield: boolean };
  /** Armes de guerre maîtrisées : toutes (true) ou une liste de noms. */
  martial: boolean | string[];
  /** Armes courantes autorisées (null = toutes). */
  simple: string[] | null;
  progression: LevelStep[];
  /** Sorts par niveau de sort (le clerc les connaît tous, le magicien les apprend). */
  spells?: Record<number, string[]>;
  /** Le magicien choisit ses sorts ; le clerc prépare toute sa liste. */
  learnsSpells?: boolean;
  subclassTitle: string;
  subclasses: SubclassDef[];
  description: string;
}

const COMMON = ['attack', 'dash', 'disengage', 'dodge', 'potion'];

export const CLASSES: Record<ClassId, ClassDef> = {
  guerrier: {
    id: 'guerrier',
    name: 'Guerrier',
    hitDie: 10,
    saves: ['FOR', 'CON'],
    armor: { light: true, medium: true, heavy: true, shield: true },
    martial: true,
    simple: null,
    progression: [
      { level: 1, features: ['secondWind', 'dueling'], actions: [...COMMON, 'secondWind'], text: 'Style de combat Duel (+2 dégâts avec une arme à une main), Second souffle.' },
      { level: 2, features: ['actionSurge'], actions: ['actionSurge'], text: 'Fougue : une action supplémentaire, une fois par repos court.' },
      { level: 3, features: [], actions: [], text: 'Archétype martial.' },
      { level: 4, features: [], actions: [], text: 'Amélioration de caractéristique ou don.' },
      { level: 5, features: ['extraAttack'], actions: [], text: 'Attaque supplémentaire : deux attaques par action Attaque.' },
    ],
    subclassTitle: 'Archétype martial',
    subclasses: [
      { id: 'champion', name: 'Champion', description: 'Critique amélioré : coup critique sur 19 ou 20.', features: ['improvedCritical'] },
      { id: 'maitre-guerre', name: 'Maître de guerre', description: '4 dés de supériorité (d8) par repos court : Attaque renversante et Attaque menaçante.', features: ['superiority'], actions: ['tripAttack', 'menacingAttack'] },
    ],
    description: 'Maître des armes et des armures, solide en première ligne.',
  },
  magicien: {
    id: 'magicien',
    name: 'Magicien',
    hitDie: 6,
    spellAbility: 'INT',
    saves: ['INT', 'SAG'],
    armor: { light: false, medium: false, heavy: false, shield: false },
    martial: false,
    simple: ['Dague', 'Bâton', 'Fronde', 'Arbalète légère'],
    progression: [
      { level: 1, features: [], actions: [...COMMON, 'fireBolt', 'rayOfFrost', 'shockingGrasp'], text: 'Sorts mineurs et grimoire.' },
      { level: 2, features: [], actions: [], text: 'Nouveau sort.' },
      { level: 3, features: [], actions: [], text: 'Tradition arcanique, sorts du 2e niveau.' },
      { level: 4, features: [], actions: [], text: 'Amélioration de caractéristique ou don.' },
      { level: 5, features: [], actions: [], text: 'Sorts du 3e niveau, sorts mineurs plus puissants (2 dés).' },
    ],
    spells: {
      1: ['magicMissile', 'burningHands', 'sleep', 'mageArmor', 'shield'],
      2: ['scorchingRay', 'holdPerson', 'blur'],
      3: ['fireball'],
    },
    learnsSpells: true,
    subclassTitle: 'Tradition arcanique',
    subclasses: [
      { id: 'evocation', name: 'École d’Évocation', description: 'Sculpteur de sorts : vos sorts de zone épargnent vos alliés. +2 dégâts aux sorts de feu.', features: ['sculptSpells'], effect: { mods: { damageFire: 2 } } },
      { id: 'abjuration', name: 'École d’Abjuration', description: 'Égide arcanique : au début de chaque combat, une protection absorbe 2 × niveau + INT dégâts.', features: ['arcaneWard'] },
    ],
    description: 'Fragile mais redoutable : sorts de zone, contrôle et dégâts à distance.',
  },
  clerc: {
    id: 'clerc',
    name: 'Clerc',
    hitDie: 8,
    spellAbility: 'SAG',
    saves: ['SAG', 'CHA'],
    armor: { light: true, medium: true, heavy: false, shield: true },
    martial: false,
    simple: null,
    progression: [
      { level: 1, features: [], actions: [...COMMON, 'sacredFlame'], text: 'Sorts divins : soins, Bénédiction, Éclair traçant.' },
      { level: 2, features: ['channelDivinity'], actions: ['turnUndead'], text: 'Conduit divin : Renvoi des morts-vivants.' },
      { level: 3, features: [], actions: [], text: 'Domaine divin, sorts du 2e niveau.' },
      { level: 4, features: [], actions: [], text: 'Amélioration de caractéristique ou don.' },
      { level: 5, features: ['destroyUndead'], actions: [], text: 'Sorts du 3e niveau, Destruction des morts-vivants.' },
    ],
    spells: {
      1: ['cureWounds', 'healingWord', 'bless', 'guidingBolt', 'inflictWounds'],
      2: ['spiritualWeapon', 'clericHold'],
      3: ['spiritGuardians'],
    },
    subclassTitle: 'Domaine divin',
    subclasses: [
      { id: 'vie', name: 'Domaine de la Vie', description: 'Disciple de la vie : vos soins rendent 2 + niveau du sort PV en plus. Armures lourdes. Conduit divin : Préservation de la vie.', features: ['discipleOfLife'], actions: ['preserveLife'], heavyArmor: true },
      { id: 'guerre', name: 'Domaine de la Guerre', description: 'Prêtre de guerre : une attaque en action bonus (SAG fois par repos long). Armes de guerre et armures lourdes.', features: ['warPriest'], actions: ['warPriest'], heavyArmor: true, martialWeapons: true },
    ],
    description: 'Soigne, protège et châtie les morts-vivants.',
  },
  roublard: {
    id: 'roublard',
    name: 'Roublard',
    hitDie: 8,
    saves: ['DEX', 'INT'],
    armor: { light: true, medium: false, heavy: false, shield: false },
    martial: ['Épée longue', 'Rapière', 'Épée courte'],
    simple: null,
    progression: [
      { level: 1, features: ['sneakAttack'], actions: [...COMMON], text: 'Attaque sournoise : +1d6 avec une arme de finesse ou à distance si vous avez l’avantage ou un allié au contact de la cible.' },
      { level: 2, features: ['cunningAction'], actions: ['cunningDash', 'cunningDisengage', 'hide'], text: 'Action rusée : foncer, se désengager ou se cacher en action bonus.' },
      { level: 3, features: [], actions: [], text: 'Archétype de roublard, attaque sournoise 2d6.' },
      { level: 4, features: [], actions: [], text: 'Amélioration de caractéristique ou don.' },
      { level: 5, features: ['uncannyDodge'], actions: [], text: 'Esquive instinctive (réaction : dégâts d’une attaque divisés par deux), attaque sournoise 3d6.' },
    ],
    subclassTitle: 'Archétype de roublard',
    subclasses: [
      { id: 'voleur', name: 'Voleur', description: 'Mains lestes : boire ou donner une potion en action bonus. +1 case de déplacement.', features: ['fastHands'], effect: { mods: { speed: 1 } } },
      { id: 'assassin', name: 'Assassin', description: 'Assassinat : avantage contre les créatures qui n’ont pas encore joué dans le combat. +2 à l’initiative.', features: ['assassinate'], effect: { mods: { initiative: 2 } } },
    ],
    description: 'Frappe là où ça fait mal grâce à l’attaque sournoise, insaisissable.',
  },
};

export const CLASS_ORDER: ClassId[] = ['guerrier', 'clerc', 'roublard', 'magicien'];

export interface HeroTemplate {
  classId: ClassId;
  name: string;
  abilities: AbilityScores;
  equipment: { main?: string; ranged?: string; offhand?: string; armor?: string };
  /** Sorts du grimoire de départ (magicien). */
  spells?: string[];
  token: string;
  color: number;
}

export const STARTING_PARTY: HeroTemplate[] = [
  { classId: 'guerrier', name: 'Brunhilde', abilities: { FOR: 16, DEX: 12, CON: 14, INT: 10, SAG: 12, CHA: 10 }, equipment: { main: 'epee-longue', offhand: 'bouclier', armor: 'cotte-mailles', ranged: 'arbalete' }, token: 'hero-guerrier', color: 0x5b8fd6 },
  { classId: 'clerc', name: 'Maëlle', abilities: { FOR: 14, DEX: 10, CON: 14, INT: 10, SAG: 16, CHA: 12 }, equipment: { main: 'masse', offhand: 'bouclier', armor: 'ecailles' }, token: 'hero-clerc', color: 0xe0c060 },
  { classId: 'roublard', name: 'Vesper', abilities: { FOR: 10, DEX: 16, CON: 12, INT: 12, SAG: 13, CHA: 10 }, equipment: { main: 'rapiere', ranged: 'arc-court', armor: 'cuir' }, token: 'hero-roublard', color: 0x6ac08a },
  { classId: 'magicien', name: 'Aldric', abilities: { FOR: 8, DEX: 14, CON: 12, INT: 16, SAG: 12, CHA: 10 }, equipment: { main: 'dague' }, spells: ['magicMissile', 'sleep', 'shield'], token: 'hero-magicien', color: 0xa070e0 },
];
