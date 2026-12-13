import { ACTIONS, rangeLabel } from '../data/actions';
import type { ActionDef, ConditionId } from '../data/types';
import { canUse, potionCount, slotLevelFor } from '../rules/actions';
import { activeUnit, armorClassOf, isDown, speedOf, spellDC, type CombatState, type Unit } from '../rules/combat';
import { tokenUri } from '../assets/tokens';
import { append, clear, el, hpBar } from './dom';
import { attachTip, type TipLine } from './tooltip';

export const CONDITION_LABELS: Record<ConditionId, { label: string; tone: 'good' | 'bad'; text: string }> = {
  asleep: { label: 'Endormi', tone: 'bad', text: 'Ne peut pas agir ; les attaques contre lui ont l’avantage (critique au contact). Un dégât le réveille.' },
  paralyzed: { label: 'Paralysé', tone: 'bad', text: 'Ne peut pas agir ; attaques avantagées, critiques au contact. Sauvegarde à la fin de chaque tour.' },
  blessed: { label: 'Béni', tone: 'good', text: '+1d4 aux jets d’attaque et de sauvegarde.' },
  hidden: { label: 'Caché', tone: 'good', text: 'Avantage à la prochaine attaque ; désavantage pour le toucher.' },
  slowed: { label: 'Ralenti', tone: 'bad', text: '−2 cases de déplacement.' },
  guided: { label: 'Marqué', tone: 'bad', text: 'La prochaine attaque contre lui a l’avantage.' },
  turned: { label: 'Repoussé', tone: 'bad', text: 'Fuit le clerc et ne peut pas réagir.' },
  shocked: { label: 'Électrocuté', tone: 'bad', text: 'Pas de réaction jusqu’à son prochain tour.' },
  dodging: { label: 'Esquive', tone: 'good', text: 'Les attaques contre lui ont un désavantage.' },
  shielded: { label: 'Bouclier', tone: 'good', text: '+5 CA jusqu’à son prochain tour.' },
  blurred: { label: 'Flou', tone: 'good', text: 'Les attaques contre lui ont un désavantage.' },
  mageArmor: { label: 'Armure de mage', tone: 'good', text: 'CA 13 + DEX.' },
  immobile: { label: 'Immobilisé', tone: 'bad', text: 'Vitesse 0 jusqu’à la fin de son tour.' },
  prone: { label: 'À terre', tone: 'bad', text: 'Désavantage à ses attaques ; avantage au contact contre lui, désavantage à distance.' },
  frightened: { label: 'Effrayé', tone: 'bad', text: 'Désavantage à ses attaques.' },
  spiritualWeapon: { label: 'Arme spirituelle', tone: 'good', text: 'Peut frapper en action bonus.' },
  spiritGuardians: { label: 'Esprits gardiens', tone: 'good', text: 'Aura de 4,5 m qui blesse les ennemis.' },
};

const SLOT_NAMES = ['', '1er', '2e', '3e'];

export interface HudCallbacks {
  onSelectAction(id: string | null): void;
  onEndTurn(): void;
  onAuto(): void;
  onInspect(unitId: string | null): void;
}

export interface HudView {
  selected: string | null;
  inspect: Unit | null;
  playerTurn: boolean;
  busy: boolean;
}

/** Description d'une action pour les infobulles. */
export function actionTip(unit: Unit | null, d: ActionDef, reason?: string): TipLine[] {
  const lines: TipLine[] = [{ text: d.name, tone: 'title' }];
  const kind = d.spellLevel === undefined ? '' : d.spellLevel === 0 ? 'Sort mineur' : `Sort du ${SLOT_NAMES[d.spellLevel] ?? d.spellLevel} niveau`;
  const cost = d.cost === 'action' ? 'Action' : d.cost === 'bonus' ? 'Action bonus' : d.id === 'shield' ? 'Réaction' : 'Gratuite';
  lines.push({ text: [cost, kind, d.range ? `portée ${rangeLabel(d.range)}` : '', d.concentration ? 'concentration' : ''].filter(Boolean).join(' · '), tone: 'dim' });
  lines.push(d.description);
  if (unit && (d.save || d.special === 'turnUndead') && unit.spellAbility) lines.push({ text: `DD de sauvegarde : ${spellDC(unit)}`, tone: 'gold' });
  if (unit && d.spellLevel) {
    const slot = slotLevelFor(unit, d);
    if (slot && slot > d.spellLevel) lines.push({ text: `Utilisera un emplacement du ${SLOT_NAMES[slot]} niveau.`, tone: 'gold' });
  }
  if (reason) lines.push({ text: reason, tone: 'bad' });
  return lines;
}

export class BattleHud {
  readonly root: HTMLElement;
  readonly board: HTMLElement;
  private top: HTMLElement;
  private initiative: HTMLElement;
  private roundEl: HTMLElement;
  private card: HTMLElement;
  private logEl: HTMLElement;
  private economy: HTMLElement;
  private actions: HTMLElement;
  private endBtn: HTMLButtonElement;
  private autoBtn: HTMLButtonElement;
  private hintEl: HTMLElement;
  private boardWrap: HTMLElement;
  private logCount = 0;

  constructor(parent: HTMLElement, title: string, private cb: HudCallbacks) {
    this.initiative = el('div', { class: 'initiative' });
    this.roundEl = el('div', { class: 'round' });
    this.top = el('div', { class: 'b-top' }, el('div', { class: 'encounter-title' }, title), this.initiative, this.roundEl);
    this.board = el('div', { id: 'board' });
    this.hintEl = el('div', { class: 'hint hidden' });
    this.boardWrap = el('div', { class: 'b-board' }, this.board, this.hintEl);
    this.card = el('div', { class: 'unit-card panel' });
    this.logEl = el('div', { class: 'log panel' });
    const side = el('div', { class: 'b-side' }, this.card, this.logEl);
    this.economy = el('div', { class: 'economy panel' });
    this.actions = el('div', { class: 'actions panel' });
    this.endBtn = el('button', { class: 'btn primary end-turn', onclick: () => cb.onEndTurn() }, 'Fin du tour');
    this.autoBtn = el('button', { class: 'btn small', onclick: () => cb.onAuto(), title: 'Laisser l’IA jouer ce tour' }, 'Tour auto');
    const logToggle = el('button', { class: 'btn small log-toggle', onclick: () => this.logEl.classList.toggle('open') }, 'Journal');
    const buttons = el('div', { class: 'b-buttons' }, logToggle, this.autoBtn, this.endBtn);
    const bottom = el('div', { class: 'b-bottom' }, this.economy, buttons, this.actions);
    this.root = el('div', { class: 'battle' }, this.top, this.boardWrap, side, bottom);
    parent.appendChild(this.root);
  }

  destroy(): void {
    this.root.remove();
  }

  hint(text: string | null): void {
    this.hintEl.classList.toggle('hidden', !text);
    if (text) this.hintEl.textContent = text;
  }

  banner(text: string, enemy = false): void {
    const b = el('div', { class: `banner${enemy ? ' enemy' : ''}` }, text);
    this.boardWrap.appendChild(b);
    window.setTimeout(() => b.remove(), 1200);
  }

  render(state: CombatState, view: HudView): void {
    const active = activeUnit(state);
    this.renderInitiative(state, active);
    this.roundEl.textContent = `Round ${state.round}`;
    this.renderCard(state, view.inspect ?? active);
    this.renderLog(state);
    const hero = active.faction === 'heroes' && view.playerTurn;
    this.renderEconomy(active, hero);
    this.renderActions(state, active, view, hero && !view.busy);
    this.endBtn.disabled = !hero || view.busy;
    this.autoBtn.disabled = !hero || view.busy;
  }

  private renderInitiative(state: CombatState, active: Unit): void {
    clear(this.initiative);
    state.order.forEach((id, i) => {
      const u = state.units.find((x) => x.id === id)!;
      if (i === 0 && state.round > 0) void 0;
      const chip = el('div', {
        class: `init-chip ${u.faction === 'heroes' ? 'hero' : 'enemy'}${u === active ? ' active' : ''}${u.dead ? ' dead' : isDown(u) ? ' down' : ''}`,
        onclick: () => this.cb.onInspect(u.id),
      },
        el('img', { src: tokenUri(u.token), alt: u.name }),
        el('div', { class: 'mini-hp' }, el('div', { style: `width:${Math.max(0, u.hp / u.maxHp) * 100}%;background:${u.faction === 'heroes' ? '#7ed36a' : '#e2584a'}` })),
      );
      attachTip(chip, () => [{ text: u.name, tone: 'title' }, `Initiative ${u.initiative} · PV ${Math.max(0, u.hp)}/${u.maxHp} · CA ${armorClassOf(u)}`, ...u.conditions.map((c) => ({ text: CONDITION_LABELS[c.id].label, tone: 'dim' as const }))]);
      this.initiative.appendChild(chip);
    });
  }

  private renderCard(state: CombatState, u: Unit): void {
    clear(this.card);
    const stats = el('div', { class: 'uc-stats' },
      el('span', null, el('b', null, 'CA'), armorClassOf(u)),
      el('span', null, el('b', null, 'VIT'), `${speedOf(u)} cases`),
      u === activeUnit(state) ? el('span', null, el('b', null, 'DÉPL.'), `${Math.max(0, u.movementLeft)}`) : null,
      u.spellAbility ? el('span', null, el('b', null, 'DD'), spellDC(u)) : null,
      u.concentration ? el('span', { class: 'gold' }, `◉ ${ACTIONS[u.concentration]?.name ?? ''}`) : null,
    );
    const pips = el('div', { class: 'pips' });
    u.maxSlots.forEach((max, i) => {
      const s = el('span', null, `Niv. ${i + 1}`);
      for (let k = 0; k < max; k++) s.appendChild(el('span', { class: `pip${k < u.slots[i] ? ' full' : ''}` }));
      pips.appendChild(s);
    });
    const RES: Record<string, string> = { secondWind: 'Second souffle', actionSurge: 'Fougue', superiority: 'Supériorité', channel: 'Conduit divin', warPriest: 'Prêtre de guerre' };
    for (const [k, v] of Object.entries(u.resources)) {
      if (!RES[k]) continue;
      pips.appendChild(el('span', null, `${RES[k]} `, el('b', { class: 'gold' }, String(v))));
    }
    if (u.faction === 'heroes' && potionCount(state) > 0) pips.appendChild(el('span', null, `Potions `, el('b', { class: 'gold' }, String(potionCount(state)))));
    const conds = el('div', { class: 'conds' }, u.conditions.map((c) => {
      const info = CONDITION_LABELS[c.id];
      const chip = el('span', { class: `cond ${info.tone}` }, info.label);
      attachTip(chip, () => [{ text: info.label, tone: 'title' }, info.text]);
      return chip;
    }));
    append(this.card, [
      el('div', { class: 'uc-head' },
        el('img', { class: 'token', src: tokenUri(u.token) }),
        el('div', { style: 'flex:1;min-width:0;display:flex;flex-direction:column;gap:4px' },
          el('div', { class: 'uc-name' }, u.name),
          el('div', { class: 'uc-title' }, u.title),
          hpBar(u.hp, u.maxHp, u.tempHp),
        ),
      ),
      stats,
      isDown(u) ? el('div', { class: 'death' }, el('span', { class: 'good' }, `Réussites : ${'●'.repeat(u.deathSaves.success)}${'○'.repeat(3 - u.deathSaves.success)}`), el('span', { class: 'bad' }, `Échecs : ${'●'.repeat(u.deathSaves.fail)}${'○'.repeat(3 - u.deathSaves.fail)}`), u.stable ? el('span', { class: 'dim' }, 'stable') : null) : null,
      pips.childNodes.length ? pips : null,
      u.conditions.length ? conds : null,
    ]);
  }

  private renderLog(state: CombatState): void {
    if (state.log.length < this.logCount) {
      clear(this.logEl);
      this.logCount = 0;
    }
    for (let i = this.logCount; i < state.log.length; i++) {
      const line = state.log[i];
      let cls = '';
      if (/^Round \d/.test(line)) cls = 'round';
      else if (line.startsWith('   ')) cls = 'sub';
      else if (/vaincu|est mort|tombe à terre|détruit|poussière/.test(line)) cls = 'kill';
      else if (/PV\.|se relève|récupère|\+\d+ PV/.test(line)) cls = 'heal';
      if (/^Au tour de/.test(line)) continue;
      this.logEl.appendChild(el('p', { class: cls }, line.trim()));
    }
    this.logCount = state.log.length;
    this.logEl.scrollTop = this.logEl.scrollHeight;
  }

  private renderEconomy(u: Unit, hero: boolean): void {
    clear(this.economy);
    if (!hero) {
      this.economy.append(el('div', { class: 'eco' }, el('span', { class: 'dim' }, `Tour de ${u.name}…`)));
      return;
    }
    const action = u.hasAction || u.attacksLeft > 0;
    this.economy.append(
      el('div', { class: `eco${action ? '' : ' used'}` }, el('span', { class: 'dot' }), u.attacksLeft > 0 && !u.hasAction ? `Attaque (${u.attacksLeft})` : 'Action'),
      el('div', { class: `eco${u.hasBonusAction ? '' : ' used'}` }, el('span', { class: 'tri' }), 'Bonus'),
      el('div', { class: `eco${u.hasReaction ? '' : ' used'}` }, el('span', { class: 'rea' }), 'Réaction'),
      el('div', { class: 'eco' }, `⇢ ${Math.max(0, u.movementLeft)} case${u.movementLeft > 1 ? 's' : ''}`),
    );
  }

  private renderActions(state: CombatState, u: Unit, view: HudView, enabled: boolean): void {
    clear(this.actions);
    if (u.faction !== 'heroes') {
      this.actions.append(el('div', { class: 'dim', style: 'padding:10px;align-self:center' }, 'Les ennemis agissent…'));
      return;
    }
    const groups: Record<string, string[]> = { base: [], classe: [], s0: [], s1: [], s2: [], s3: [] };
    for (const id of u.actions) {
      const d = ACTIONS[id];
      if (d.spellLevel !== undefined) groups[`s${d.spellLevel}`].push(id);
      else if (['attack', 'dash', 'disengage', 'dodge', 'potion'].includes(id)) groups.base.push(id);
      else groups.classe.push(id);
    }
    for (const ids of Object.values(groups)) {
      if (!ids.length) continue;
      const g = el('div', { class: 'act-group' });
      for (const id of ids) {
        const d = ACTIONS[id];
        const check = canUse(state, u, id);
        const ok = enabled && check.ok;
        const uses = d.resource ? u.resources[d.resource] : d.special === 'potion' ? potionCount(state) : undefined;
        const btn = el('div', {
          class: `act${d.spellLevel !== undefined ? ' spell' : ''}${ok ? '' : ' disabled'}${view.selected === id ? ' selected' : ''}`,
          onclick: () => {
            if (!ok) return;
            this.cb.onSelectAction(view.selected === id ? null : id);
          },
        },
          d.cost === 'action' || d.cost === 'bonus' ? el('span', { class: `cost ${d.cost}` }) : null,
          d.spellLevel ? el('span', { class: 'lvl' }, ['', 'I', 'II', 'III'][d.spellLevel]) : uses !== undefined ? el('span', { class: 'uses' }, `×${uses}`) : null,
          el('span', { class: 'ico' }, d.icon),
          el('span', { class: 'lbl' }, d.name.replace('Ruse : ', '').replace(' (réaction)', '')),
        );
        attachTip(btn, () => actionTip(u, d, check.ok ? undefined : check.reason));
        g.appendChild(btn);
      }
      this.actions.appendChild(g);
    }
  }
}
