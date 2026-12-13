import { CLASSES, type HeroTemplate } from '../data/classes';
import { FEAT_BY_ID } from '../data/feats';
import { ITEMS } from '../data/items';
import { TALENTS } from '../data/talents';
import type { Ability, AbilityScores } from './abilities';
import { abilityModifier } from './abilities';
import type { ClassId, Effect, FeatureId, ItemDef, Mods, SubclassDef, TalentNode, Weapon } from '../data/types';
import { applyAbilityEffects, sumMods } from './modifiers';
import type { Combatant } from './combatant';
import { ACTIONS } from '../data/actions';

export type HeroSlot = 'main' | 'ranged' | 'offhand' | 'armor' | 'acc1' | 'acc2';
export const HERO_SLOTS: HeroSlot[] = ['main', 'offhand', 'ranged', 'armor', 'acc1', 'acc2'];

/** Héros persistant de la campagne. */
export interface Hero {
  id: string;
  name: string;
  classId: ClassId;
  level: number;
  xp: number;
  baseAbilities: AbilityScores;
  /** Améliorations de caractéristique (+2 au niveau 4). */
  asi: Partial<AbilityScores>;
  feats: string[];
  talents: string[];
  subclass?: string;
  /** Sorts appris (magicien). */
  spells: string[];
  hp: number;
  hitDiceLeft: number;
  dead: boolean;
  slotsLeft: number[];
  resources: Record<string, number>;
  arcaneRecoveryUsed: boolean;
  equipment: Partial<Record<HeroSlot, string>>;
  token: string;
  color: number;
}

/** Seuils d'XP des niveaux 1 à 5. */
export const XP_THRESHOLDS = [0, 300, 900, 2700, 6500];
export const MAX_LEVEL = 5;

/** Emplacements de sorts des lanceurs complets, par niveau. */
const SLOT_TABLE: number[][] = [[2], [3], [4, 2], [4, 3], [4, 3, 2]];

export const proficiencyBonus = (level: number): number => (level >= 5 ? 3 : 2);

export function createHero(t: HeroTemplate, id: string): Hero {
  const hero: Hero = {
    id,
    name: t.name,
    classId: t.classId,
    level: 1,
    xp: 0,
    baseAbilities: { ...t.abilities },
    asi: {},
    feats: [],
    talents: [],
    spells: [...(t.spells ?? [])],
    hp: 0,
    hitDiceLeft: 1,
    dead: false,
    slotsLeft: [],
    resources: {},
    arcaneRecoveryUsed: false,
    equipment: { ...t.equipment },
    token: t.token,
    color: t.color,
  };
  longRest(hero);
  return hero;
}

// ------------------------------------------------------------------ lecture de la fiche

export const classOf = (hero: Hero) => CLASSES[hero.classId];

export function subclassOf(hero: Hero): SubclassDef | undefined {
  return classOf(hero).subclasses.find((s) => s.id === hero.subclass);
}

export function equippedItems(hero: Hero): ItemDef[] {
  return HERO_SLOTS.map((s) => hero.equipment[s]).filter((id): id is string => !!id && !!ITEMS[id]).map((id) => ITEMS[id]);
}

export function talentNodes(hero: Hero): TalentNode[] {
  return TALENTS[hero.classId].filter((t) => hero.talents.includes(t.id));
}

function effects(hero: Hero, withItems = true): (Effect | undefined)[] {
  return [
    ...talentNodes(hero).map((t) => t.effect),
    ...hero.feats.map((f) => FEAT_BY_ID[f]?.effect),
    subclassOf(hero)?.effect,
    ...(withItems ? equippedItems(hero).map((i) => i.effect) : []),
  ];
}

export function heroAbilities(hero: Hero): AbilityScores {
  const base = { ...hero.baseAbilities };
  for (const [k, v] of Object.entries(hero.asi)) {
    const key = k as Ability;
    base[key] = Math.min(20, base[key] + (v ?? 0));
  }
  return applyAbilityEffects(base, effects(hero));
}

export function heroMods(hero: Hero): Mods {
  return sumMods(effects(hero));
}

export function heroFeatures(hero: Hero): FeatureId[] {
  const out: FeatureId[] = [];
  for (const step of classOf(hero).progression) if (step.level <= hero.level) out.push(...step.features);
  out.push(...(subclassOf(hero)?.features ?? []));
  return out;
}

/** PV gagnés par niveau après le premier : moyenne du dé de vie + CON. */
export function hpPerLevel(hero: Hero): number {
  return Math.max(1, classOf(hero).hitDie / 2 + 1 + abilityModifier(heroAbilities(hero).CON));
}

export function heroMaxHp(hero: Hero): number {
  const cls = classOf(hero);
  const con = abilityModifier(heroAbilities(hero).CON);
  const mods = heroMods(hero);
  return cls.hitDie + con + (hero.level - 1) * hpPerLevel(hero) + mods.maxHp + mods.maxHpPerLevel * hero.level;
}

export function heroArmorClass(hero: Hero): number {
  const dex = abilityModifier(heroAbilities(hero).DEX);
  let ac = 10 + dex;
  for (const item of equippedItems(hero)) {
    if (item.armor) {
      const cap = item.armor.dexMax;
      ac = item.armor.base + (cap === null ? dex : Math.min(dex, cap));
    }
  }
  for (const item of equippedItems(hero)) if (item.shield) ac += item.shield;
  return ac + heroMods(hero).ac;
}

export function heroSpeed(hero: Hero): number {
  return 6 + heroMods(hero).speed;
}

export function heroWeapons(hero: Hero): Weapon[] {
  const out: Weapon[] = [];
  const main = hero.equipment.main ? ITEMS[hero.equipment.main]?.weapon : undefined;
  out.push(main ?? { name: 'Mains nues', damageDice: '1d1', damageType: 'contondants', ability: 'FOR', kind: 'melee', reach: 1, category: 'simple' });
  const ranged = hero.equipment.ranged ? ITEMS[hero.equipment.ranged]?.weapon : undefined;
  if (ranged) out.push(ranged);
  return out;
}

export function maxSlots(hero: Hero): number[] {
  if (!classOf(hero).spellAbility) return [];
  const slots = [...SLOT_TABLE[hero.level - 1]];
  slots[0] += heroMods(hero).extraSlot1;
  return slots;
}

export function maxResources(hero: Hero): Record<string, number> {
  const f = heroFeatures(hero);
  const mods = heroMods(hero);
  const res: Record<string, number> = {};
  if (f.includes('secondWind')) res.secondWind = 1 + mods.secondWindUses;
  if (f.includes('actionSurge')) res.actionSurge = 1;
  if (f.includes('superiority')) res.superiority = 4 + mods.superiorityDice;
  if (f.includes('channelDivinity')) res.channel = 1 + mods.channelUses;
  if (f.includes('warPriest')) res.warPriest = Math.max(1, abilityModifier(heroAbilities(hero).SAG));
  return res;
}

/** Ressources rechargées par un repos court. */
const SHORT_REST_RESOURCES = ['secondWind', 'actionSurge', 'superiority', 'channel'];

/** Plus haut niveau de sort accessible. */
export function maxSpellLevel(hero: Hero): number {
  return maxSlots(hero).length;
}

/** Sorts que le héros peut lancer (sorts mineurs compris). */
export function knownSpells(hero: Hero): string[] {
  const cls = classOf(hero);
  if (!cls.spells) return [];
  const maxLevel = maxSpellLevel(hero);
  if (cls.learnsSpells) return hero.spells.filter((s) => (ACTIONS[s]?.spellLevel ?? 0) <= maxLevel);
  const out: string[] = [];
  for (let l = 1; l <= maxLevel; l++) out.push(...(cls.spells[l] ?? []));
  return out;
}

/** Sorts que le magicien peut encore apprendre. */
export function learnableSpells(hero: Hero, atLevel = hero.level): string[] {
  const cls = classOf(hero);
  if (!cls.learnsSpells || !cls.spells) return [];
  const maxLevel = SLOT_TABLE[atLevel - 1].length;
  const out: string[] = [];
  for (let l = 1; l <= maxLevel; l++) out.push(...(cls.spells[l] ?? []).filter((s) => !hero.spells.includes(s)));
  return out;
}

export function heroActions(hero: Hero): string[] {
  const cls = classOf(hero);
  const out: string[] = [];
  for (const step of cls.progression) if (step.level <= hero.level) out.push(...step.actions);
  out.push(...knownSpells(hero));
  out.push(...(subclassOf(hero)?.actions ?? []));
  const features = heroFeatures(hero);
  if (features.includes('fastHands')) out.push('fastPotion');
  if (knownSpells(hero).includes('spiritualWeapon')) out.push('spiritualWeaponAttack');
  return [...new Set(out)].filter((a) => ACTIONS[a]);
}

export function heroSaveProfs(hero: Hero): Ability[] {
  return classOf(hero).saves;
}

// ------------------------------------------------------------------ équipement

export function canEquip(hero: Hero, item: ItemDef): { ok: boolean; reason?: string } {
  const cls = classOf(hero);
  const sub = subclassOf(hero);
  if (item.armor) {
    const w = item.armor.weight;
    const ok = w === 'light' ? cls.armor.light : w === 'medium' ? cls.armor.medium : cls.armor.heavy || !!sub?.heavyArmor;
    // Robe d'archimage : tissu, utilisable par les magiciens.
    if (item.id === 'robe-archimage') return hero.classId === 'magicien' ? { ok: true } : { ok: false, reason: 'Réservée aux magiciens.' };
    if (!ok) return { ok: false, reason: `${cls.name} : pas de maîtrise des armures ${w === 'light' ? 'légères' : w === 'medium' ? 'intermédiaires' : 'lourdes'}.` };
  }
  if (item.shield && !cls.armor.shield) return { ok: false, reason: `${cls.name} : pas de maîtrise des boucliers.` };
  if (item.weapon) {
    const w = item.weapon;
    const base = w.name.replace(/ \+\d$/, '');
    if (w.category === 'martial') {
      const allowed = cls.martial === true || sub?.martialWeapons || (Array.isArray(cls.martial) && cls.martial.some((n) => base.startsWith(n) || w.name.startsWith(n)));
      if (!allowed) return { ok: false, reason: `${cls.name} : pas de maîtrise des armes de guerre.` };
    } else if (cls.simple && !cls.simple.some((n) => base.startsWith(n) || w.name.startsWith(n))) {
      return { ok: false, reason: `${cls.name} : arme non maîtrisée.` };
    }
  }
  return { ok: true };
}

/** Emplacement par défaut d'un objet. */
export function slotsFor(item: ItemDef): HeroSlot[] {
  if (item.slot === 'accessory') return ['acc1', 'acc2'];
  if (item.slot === 'consumable') return [];
  return [item.slot];
}

/**
 * Équipe un objet. Renvoie les objets retirés (à remettre dans l'inventaire).
 * Une arme à deux mains retire le bouclier et inversement.
 */
export function equip(hero: Hero, itemId: string, slot?: HeroSlot): string[] {
  const item = ITEMS[itemId];
  if (!item) throw new Error(`Objet inconnu : ${itemId}`);
  const check = canEquip(hero, item);
  if (!check.ok) throw new Error(check.reason);
  const slots = slotsFor(item);
  const target = slot && slots.includes(slot) ? slot : slots.find((s) => !hero.equipment[s]) ?? slots[0];
  if (!target) throw new Error('Objet non équipable.');
  const removed: string[] = [];
  const take = (s: HeroSlot) => {
    const old = hero.equipment[s];
    if (old) removed.push(old);
    delete hero.equipment[s];
  };
  take(target);
  if (item.weapon?.twoHanded && target === 'main') take('offhand');
  if (target === 'offhand') {
    const main = hero.equipment.main ? ITEMS[hero.equipment.main] : undefined;
    if (main?.weapon?.twoHanded) take('main');
  }
  hero.equipment[target] = itemId;
  clampHp(hero);
  return removed;
}

export function unequip(hero: Hero, slot: HeroSlot): string | undefined {
  const old = hero.equipment[slot];
  delete hero.equipment[slot];
  clampHp(hero);
  return old;
}

function clampHp(hero: Hero): void {
  hero.hp = Math.min(hero.hp, heroMaxHp(hero));
}

// ------------------------------------------------------------------ repos

export function longRest(hero: Hero): void {
  hero.dead = false;
  hero.hp = heroMaxHp(hero);
  hero.hitDiceLeft = hero.level;
  hero.slotsLeft = maxSlots(hero);
  hero.resources = maxResources(hero);
  hero.arcaneRecoveryUsed = false;
}

/**
 * Repos court automatique : dépense des dés de vie (moyenne + CON) tant qu'il
 * manque au moins un demi-dé de PV, recharge les ressources de repos court.
 * Restauration arcanique du magicien : une fois par repos long.
 * Renvoie les PV récupérés.
 */
export function shortRest(hero: Hero): number {
  if (hero.dead) return 0;
  const max = heroMaxHp(hero);
  const perDie = hpPerLevel(hero);
  const before = hero.hp;
  if (hero.hp <= 0) hero.hp = 1;
  while (hero.hitDiceLeft > 0 && max - hero.hp >= Math.ceil(perDie / 2)) {
    hero.hitDiceLeft -= 1;
    hero.hp = Math.min(max, hero.hp + perDie);
  }
  const full = maxResources(hero);
  for (const r of SHORT_REST_RESOURCES) if (full[r] !== undefined) hero.resources[r] = full[r];
  if (hero.classId === 'magicien' && !hero.arcaneRecoveryUsed) {
    const full = maxSlots(hero);
    let budget = Math.ceil(hero.level / 2);
    for (let l = full.length; l >= 1; l--) {
      while (budget >= l && hero.slotsLeft[l - 1] < full[l - 1]) {
        hero.slotsLeft[l - 1] += 1;
        budget -= l;
        hero.arcaneRecoveryUsed = true;
      }
    }
  }
  return hero.hp - Math.max(0, before);
}

// ------------------------------------------------------------------ progression

export function canLevelUp(hero: Hero): boolean {
  return hero.level < MAX_LEVEL && hero.xp >= XP_THRESHOLDS[hero.level];
}

export const talentPoints = (hero: Hero): number => hero.level - hero.talents.length;

/** Un talent est-il accessible ? Rang N : il faut un talent du rang N − 1. */
export function canTakeTalent(hero: Hero, talentId: string): boolean {
  const node = TALENTS[hero.classId].find((t) => t.id === talentId);
  if (!node || hero.talents.includes(talentId) || talentPoints(hero) <= 0) return false;
  if (node.row === 1) return true;
  return talentNodes(hero).some((t) => t.row === node.row - 1);
}

export function takeTalent(hero: Hero, talentId: string): void {
  if (!canTakeTalent(hero, talentId)) throw new Error('Talent indisponible.');
  const before = heroMaxHp(hero);
  hero.talents.push(talentId);
  hero.hp += heroMaxHp(hero) - before;
}

export interface LevelUpChoices {
  subclass?: string;
  /** Niveau 4 : +2 à une caractéristique, ou un don. */
  asi?: Ability;
  feat?: string;
  /** Magicien : nouveau sort appris. */
  spell?: string;
}

/** Ce qu'il faut choisir en passant au niveau suivant. */
export function levelUpNeeds(hero: Hero): { subclass: boolean; asiOrFeat: boolean; spell: boolean } {
  const next = hero.level + 1;
  return {
    subclass: next === 3,
    asiOrFeat: next === 4,
    spell: !!classOf(hero).learnsSpells && learnableSpells(hero, next).length > 0,
  };
}

/** Passe au niveau suivant. Les PV gagnés s'ajoutent aux PV actuels. */
export function levelUp(hero: Hero, choices: LevelUpChoices): void {
  if (!canLevelUp(hero)) throw new Error('Pas assez d’expérience.');
  const needs = levelUpNeeds(hero);
  if (needs.subclass && !classOf(hero).subclasses.some((s) => s.id === choices.subclass)) throw new Error('Choisissez une sous-classe.');
  if (needs.asiOrFeat && !choices.asi && !(choices.feat && FEAT_BY_ID[choices.feat])) throw new Error('Choisissez une amélioration ou un don.');
  if (needs.spell && !(choices.spell && learnableSpells(hero, hero.level + 1).includes(choices.spell))) throw new Error('Choisissez un sort.');
  const beforeMax = heroMaxHp(hero);
  const beforeSlots = maxSlots(hero);
  const beforeRes = maxResources(hero);
  hero.level += 1;
  if (needs.subclass) hero.subclass = choices.subclass;
  if (needs.asiOrFeat) {
    if (choices.feat) hero.feats.push(choices.feat);
    else if (choices.asi) hero.asi[choices.asi] = (hero.asi[choices.asi] ?? 0) + 2;
  }
  if (needs.spell && choices.spell) hero.spells.push(choices.spell);
  hero.hitDiceLeft += 1;
  if (!hero.dead) hero.hp = Math.max(1, hero.hp + heroMaxHp(hero) - beforeMax);
  // Nouveaux emplacements et ressources : disponibles tout de suite.
  const slots = maxSlots(hero);
  hero.slotsLeft = slots.map((n, i) => (hero.slotsLeft[i] ?? 0) + n - (beforeSlots[i] ?? 0));
  const res = maxResources(hero);
  for (const [k, v] of Object.entries(res)) hero.resources[k] = (hero.resources[k] ?? 0) + v - (beforeRes[k] ?? 0);
}

// ------------------------------------------------------------------ combat

export function heroTitle(hero: Hero): string {
  const sub = subclassOf(hero);
  return `${classOf(hero).name} niv. ${hero.level}${sub ? ` · ${sub.name}` : ''}`;
}

export function heroCombatant(hero: Hero): Combatant {
  const cls = classOf(hero);
  const features = heroFeatures(hero);
  const abilities = heroAbilities(hero);
  const mods = heroMods(hero);
  const level = hero.level;
  const ward = features.includes('arcaneWard') ? 2 * level + abilityModifier(abilities.INT) : 0;
  return {
    key: hero.id,
    name: hero.name,
    title: heroTitle(hero),
    faction: 'heroes',
    type: 'humanoïde',
    level,
    cr: 0,
    hp: hero.hp,
    maxHp: heroMaxHp(hero),
    tempHp: ward,
    armorClass: heroArmorClass(hero),
    unarmored: !hero.equipment.armor,
    abilities,
    proficiencyBonus: proficiencyBonus(level),
    speed: heroSpeed(hero),
    weapons: heroWeapons(hero),
    attacksPerAction: features.includes('extraAttack') ? 2 : 1,
    features,
    saveProfs: cls.saves,
    resistances: [],
    vulnerabilities: [],
    immunities: [],
    ai: 'hero',
    token: hero.token,
    color: hero.color,
    spellAbility: cls.spellAbility,
    actions: heroActions(hero),
    slots: [...hero.slotsLeft],
    maxSlots: maxSlots(hero),
    resources: { ...hero.resources },
    mods,
    xp: 0,
    boss: false,
    heroId: hero.id,
    classId: hero.classId,
  };
}
