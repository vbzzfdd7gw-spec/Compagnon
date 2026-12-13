import { ACTIONS } from '../data/actions';
import { CLASSES } from '../data/classes';
import { FEATS } from '../data/feats';
import { ITEMS } from '../data/items';
import { TALENTS } from '../data/talents';
import type { ItemDef } from '../data/types';
import { abilityModifier, type Ability } from '../rules/abilities';
import {
  canEquip,
  canLevelUp,
  canTakeTalent,
  classOf,
  equip,
  heroAbilities,
  heroActions,
  heroArmorClass,
  heroMaxHp,
  heroMods,
  heroSpeed,
  heroTitle,
  hpPerLevel,
  learnableSpells,
  levelUp,
  levelUpNeeds,
  maxSlots,
  proficiencyBonus,
  slotsFor,
  subclassOf,
  takeTalent,
  talentPoints,
  unequip,
  XP_THRESHOLDS,
  type Hero,
  type HeroSlot,
} from '../rules/character';
import { addItem, removeItem, type Campaign } from '../rules/campaign';
import { tokenUri } from '../assets/tokens';
import { clear, el, fmtMod, hpBar } from './dom';
import { actionTip } from './hud';
import { attachTip } from './tooltip';

export const ABILITY_NAMES: Record<Ability, string> = { FOR: 'Force', DEX: 'Dextérité', CON: 'Constitution', INT: 'Intelligence', SAG: 'Sagesse', CHA: 'Charisme' };
const ABILITIES: Ability[] = ['FOR', 'DEX', 'CON', 'INT', 'SAG', 'CHA'];
const SLOT_LABELS: Record<HeroSlot, string> = { main: 'Arme', offhand: 'Main gauche', ranged: 'Distance', armor: 'Armure', acc1: 'Accessoire', acc2: 'Accessoire' };

export const rarityClass = (item: ItemDef): string => `rarity-${item.rarity.replace(/ /g, '-').replace('è', 'e')}`;

export function itemLine(item: ItemDef, extra?: string): HTMLElement {
  return el('div', { class: 'item' },
    el('div', { class: `item-name ${rarityClass(item)}` }, item.name, extra ? el('span', { class: 'dim small' }, ` ${extra}`) : null),
    el('div', { class: 'item-desc' }, `${item.description}${item.weapon ? ` · ${item.weapon.damageDice} ${item.weapon.damageType}` : ''}`),
  );
}

/** Petite carte de héros (carte de campagne, butin). */
export function heroMini(hero: Hero, onClick?: () => void): HTMLElement {
  const next = XP_THRESHOLDS[hero.level] ?? XP_THRESHOLDS[XP_THRESHOLDS.length - 1];
  const prev = XP_THRESHOLDS[hero.level - 1];
  const ratio = hero.level >= 5 ? 1 : (hero.xp - prev) / (next - prev);
  const points = talentPoints(hero);
  return el('div', { class: `hero-mini panel${hero.dead ? ' dead' : ''}`, onclick: onClick },
    el('img', { class: 'token', src: tokenUri(hero.token) }),
    el('div', { class: 'info' },
      el('div', { class: 'name' }, hero.name, el('span', { class: 'dim small' }, ` · ${classOf(hero).name} ${hero.level}`)),
      hero.dead ? el('div', { class: 'bad small' }, 'Mort — ranimé au prochain campement') : hpBar(hero.hp, heroMaxHp(hero)),
      el('div', { class: 'xp', title: `${hero.xp} / ${next} XP` }, el('div', { style: `width:${Math.min(1, ratio) * 100}%` })),
    ),
    canLevelUp(hero) ? el('span', { class: 'badge' }, 'Niveau !') : points > 0 ? el('span', { class: 'badge' }, `${points} talent`) : null,
  );
}

// ------------------------------------------------------------------ fiche complète

export interface SheetOptions {
  campaign: Campaign;
  onChange(): void;
  onLevelUp(hero: Hero): void;
}

export function heroSheet(hero: Hero, opts: SheetOptions): HTMLElement {
  const c = opts.campaign;
  const ab = heroAbilities(hero);
  const mods = heroMods(hero);
  const sub = subclassOf(hero);
  const nameInput = el('input', { value: hero.name, maxlength: 18, 'aria-label': 'Nom du héros' }) as HTMLInputElement;
  nameInput.addEventListener('change', () => {
    hero.name = nameInput.value.trim() || hero.name;
    opts.onChange();
  });
  const next = XP_THRESHOLDS[hero.level];
  const head = el('div', { class: 'sheet-head full' },
    el('img', { class: 'token', src: tokenUri(hero.token) }),
    el('div', { style: 'flex:1;min-width:0;display:flex;flex-direction:column;gap:4px' },
      nameInput,
      el('div', { class: 'dim' }, heroTitle(hero)),
      el('div', { class: 'small' }, hero.level >= 5 ? `${hero.xp} XP (niveau maximal)` : `${hero.xp} / ${next} XP`),
      hero.dead ? el('div', { class: 'bad' }, 'Mort. Un repos long au campement le ramènera.') : hpBar(hero.hp, heroMaxHp(hero)),
    ),
    canLevelUp(hero) ? el('button', { class: 'btn primary', onclick: () => opts.onLevelUp(hero) }, `Passer niveau ${hero.level + 1}`) : null,
  );

  const abilities = el('div', { class: 'abilities full' }, ABILITIES.map((a) =>
    el('div', { class: 'ability', title: ABILITY_NAMES[a] }, el('b', null, a), el('span', null, ab[a]), el('i', null, fmtMod(abilityModifier(ab[a])))),
  ));
  const cls = classOf(hero);
  const spellAb = cls.spellAbility;
  const stats = el('div', { class: 'stats full' },
    el('span', { class: 'stat' }, el('b', null, 'PV'), `${Math.max(0, hero.hp)} / ${heroMaxHp(hero)}`),
    el('span', { class: 'stat' }, el('b', null, 'CA'), heroArmorClass(hero)),
    el('span', { class: 'stat' }, el('b', null, 'Vitesse'), `${heroSpeed(hero)} cases (${(heroSpeed(hero) * 1.5).toLocaleString('fr-FR')} m)`),
    el('span', { class: 'stat' }, el('b', null, 'Initiative'), fmtMod(abilityModifier(ab.DEX) + mods.initiative)),
    el('span', { class: 'stat' }, el('b', null, 'Maîtrise'), fmtMod(proficiencyBonus(hero.level))),
    spellAb ? el('span', { class: 'stat' }, el('b', null, 'DD des sorts'), 8 + proficiencyBonus(hero.level) + abilityModifier(ab[spellAb]) + mods.spellDC) : null,
    el('span', { class: 'stat' }, el('b', null, 'Dés de vie'), `${hero.hitDiceLeft} / ${hero.level} d${cls.hitDie}`),
    el('span', { class: 'stat' }, el('b', null, 'Sauvegardes'), cls.saves.join(', ')),
    maxSlots(hero).length ? el('span', { class: 'stat' }, el('b', null, 'Emplacements'), maxSlots(hero).map((m, i) => `niv. ${i + 1} : ${hero.slotsLeft[i] ?? 0}/${m}`).join(' · ')) : null,
    sub ? el('span', { class: 'stat' }, el('b', null, cls.subclassTitle), sub.name) : null,
  );

  // Équipement
  const slots = el('div', { class: 'slots' }, (['main', 'offhand', 'ranged', 'armor', 'acc1', 'acc2'] as HeroSlot[]).map((slot) => {
    const id = hero.equipment[slot];
    const item = id ? ITEMS[id] : undefined;
    return el('div', { class: 'slot-row' },
      el('span', { class: 'slot-name' }, SLOT_LABELS[slot]),
      item ? itemLine(item) : el('div', { class: 'item dim' }, '—'),
      item ? el('button', { class: 'btn small ghost', onclick: () => { const old = unequip(hero, slot); if (old) addItem(c, old); opts.onChange(); } }, 'Retirer') : null,
    );
  }));
  const invItems = Object.entries(c.inventory).filter(([id]) => ITEMS[id]).sort(([a], [b]) => ITEMS[a].slot.localeCompare(ITEMS[b].slot));
  const inventory = el('div', { class: 'inventory' }, invItems.length ? invItems.map(([id, n]) => {
    const item = ITEMS[id];
    const check = item.slot === 'consumable' ? { ok: false, reason: 'Utilisable en combat (action « Potion »).' } : canEquip(hero, item);
    return el('div', { class: 'inv-item' },
      itemLine(item, n > 1 ? `×${n}` : undefined),
      item.slot !== 'consumable'
        ? el('button', {
            class: 'btn small', disabled: !check.ok || hero.dead, title: check.reason ?? '',
            onclick: () => {
              removeItem(c, id);
              for (const old of equip(hero, id, slotsFor(item).find((s) => !hero.equipment[s]))) addItem(c, old);
              opts.onChange();
            },
          }, check.ok ? 'Équiper' : 'Non maîtrisé')
        : null,
    );
  }) : el('div', { class: 'dim' }, 'Sac vide.'));

  // Talents
  const tree = el('div', { class: 'talent-tree' });
  for (const row of [1, 2, 3] as const) {
    tree.appendChild(el('div', { class: 'talent-row-label' }, `Rang ${row}${row > 1 ? ' — demande un talent du rang précédent' : ''}`));
    for (const t of TALENTS[hero.classId].filter((n) => n.row === row)) {
      const taken = hero.talents.includes(t.id);
      const available = !taken && canTakeTalent(hero, t.id);
      tree.appendChild(el('div', {
        class: `talent${taken ? ' taken' : available ? ' available' : ' locked'}`,
        onclick: () => {
          if (!available) return;
          takeTalent(hero, t.id);
          opts.onChange();
        },
      }, el('div', { class: 't-name' }, t.name), el('div', { class: 't-desc' }, t.description)));
    }
  }
  const points = talentPoints(hero);

  // Actions et sorts
  const actions = heroActions(hero).filter((a) => !['attack', 'dash', 'disengage', 'dodge', 'potion'].includes(a));
  const spellList = el('div', { class: 'spell-list' }, actions.map((id) => {
    const d = ACTIONS[id];
    const node = el('div', { class: 'spell' },
      el('div', { class: 's-head' }, el('span', null, d.icon), el('span', { class: 's-name' }, d.name), el('span', { class: 'dim small' }, d.spellLevel === undefined ? (d.cost === 'bonus' ? 'bonus' : '') : d.spellLevel === 0 ? 'mineur' : `niv. ${d.spellLevel}`)),
      el('div', { class: 's-desc' }, d.description),
    );
    attachTip(node, () => actionTip(null, d));
    return node;
  }));
  const features = cls.progression.filter((s) => s.level <= hero.level).map((s) => el('div', { class: 'small' }, el('b', { class: 'gold' }, `Niv. ${s.level} `), s.text));

  return el('div', { class: 'sheet panel' },
    head, abilities, stats,
    el('div', null, el('h3', null, 'Équipement'), slots),
    el('div', null, el('h3', null, 'Sac de l’équipe'), inventory),
    el('div', { class: 'full' }, el('h3', null, `Talents ${points > 0 ? `— ${points} point${points > 1 ? 's' : ''} à dépenser` : ''}`), tree),
    el('div', { class: 'full' }, el('h3', null, 'Capacités et sorts'), el('div', { style: 'display:grid;gap:4px;margin:6px 0' }, features, sub ? el('div', { class: 'small' }, el('b', { class: 'gold' }, `${sub.name} `), sub.description) : null, hero.feats.map((f) => el('div', { class: 'small' }, el('b', { class: 'gold' }, 'Don '), FEATS.find((x) => x.id === f)?.name ?? f))), spellList),
  );
}

// ------------------------------------------------------------------ montée de niveau

export function levelUpPanel(hero: Hero, done: () => void, cancel: () => void): HTMLElement {
  const needs = levelUpNeeds(hero);
  const cls = CLASSES[hero.classId];
  const step = cls.progression.find((s) => s.level === hero.level + 1)!;
  const choice: { subclass?: string; asi?: Ability; feat?: string; spell?: string } = {};
  const body = el('div', { style: 'display:flex;flex-direction:column;gap:12px' });
  const confirm = el('button', { class: 'btn primary' }, 'Confirmer') as HTMLButtonElement;
  const update = () => {
    confirm.disabled = (needs.subclass && !choice.subclass) || (needs.asiOrFeat && !choice.asi && !choice.feat) || (needs.spell && !choice.spell);
  };
  const pickGroup = <T extends string>(items: { id: T; title: string; text: string }[], get: () => T | undefined, set: (v: T) => void): HTMLElement => {
    const wrap = el('div', { class: 'choices' });
    const draw = () => {
      clear(wrap);
      for (const it of items) wrap.appendChild(el('div', { class: `choice-card${get() === it.id ? ' selected' : ''}`, onclick: () => { set(it.id); draw(); update(); } }, el('h4', null, it.title), el('div', { class: 'small dim' }, it.text)));
    };
    draw();
    return wrap;
  };
  body.append(
    el('div', null, el('b', { class: 'gold' }, `+${hpPerLevel(hero)} PV maximum`), ' · ', `+1 dé de vie · +1 point de talent`, hero.level + 1 === 5 ? ' · bonus de maîtrise +3' : ''),
    el('div', null, step.text),
  );
  if (needs.subclass) {
    body.append(el('h3', null, cls.subclassTitle), pickGroup(cls.subclasses.map((s) => ({ id: s.id, title: s.name, text: s.description })), () => choice.subclass, (v) => (choice.subclass = v)));
  }
  if (needs.asiOrFeat) {
    const ab = heroAbilities(hero);
    const asiOpts = ABILITIES.map((a) => ({ id: `asi:${a}`, title: `+2 ${ABILITY_NAMES[a]}`, text: `${ab[a]} → ${Math.min(20, ab[a] + 2)}` }));
    const featOpts = FEATS.filter((f) => !hero.feats.includes(f.id)).map((f) => ({ id: `feat:${f.id}`, title: `Don : ${f.name}`, text: f.description }));
    body.append(el('h3', null, 'Amélioration de caractéristique ou don'), pickGroup([...asiOpts, ...featOpts], () => (choice.asi ? `asi:${choice.asi}` : choice.feat ? `feat:${choice.feat}` : undefined), (v) => {
      const [kind, id] = v.split(':');
      choice.asi = kind === 'asi' ? (id as Ability) : undefined;
      choice.feat = kind === 'feat' ? id : undefined;
    }));
  }
  if (needs.spell) {
    const spells = learnableSpells(hero, hero.level + 1).map((id) => ({ id, title: `${ACTIONS[id].name} (niv. ${ACTIONS[id].spellLevel})`, text: ACTIONS[id].description }));
    body.append(el('h3', null, 'Nouveau sort pour le grimoire'), pickGroup(spells, () => choice.spell, (v) => (choice.spell = v)));
  }
  confirm.addEventListener('click', () => {
    levelUp(hero, choice);
    done();
  });
  update();
  return el('div', { class: 'modal panel' },
    el('h2', null, `${hero.name} passe au niveau ${hero.level + 1} !`),
    body,
    el('div', { class: 'modal-actions' }, el('button', { class: 'btn ghost', onclick: cancel }, 'Plus tard'), confirm),
  );
}
