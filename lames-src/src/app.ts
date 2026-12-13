import Phaser from 'phaser';
import { CLASSES, STARTING_PARTY } from './data/classes';
import { ITEMS } from './data/items';
import { BootScene } from './scenes/BootScene';
import { BattleScene, type BattleBridge } from './scenes/BattleScene';
import {
  availableNodes,
  buy,
  campRest,
  campTrain,
  campTrainXp,
  clearCampaign,
  combatSetup,
  encounterOf,
  enterNode,
  eventOf,
  finishCombat,
  livingHeroes,
  loadCampaign,
  newCampaign,
  nodeById,
  NODE_LABEL,
  resolveEvent,
  saveCampaign,
  sell,
  sellPrice,
  shopStock,
  tierOfRow,
  treasureLoot,
  addItem,
  ROWS,
  type Campaign,
  type Loot,
  type MapNode,
  type NodeKind,
} from './rules/campaign';
import { canLevelUp, type Hero } from './rules/character';
import { createCombat, type CombatState } from './rules/combat';
import { defaultRng, seededRng, type Rng } from './rules/dice';
import { tokenUri } from './assets/tokens';
import { BattleHud } from './ui/hud';
import { clear, el } from './ui/dom';
import { heroMini, heroSheet, itemLine, levelUpPanel } from './ui/sheet';
import { hideTip } from './ui/tooltip';

const ICONS: Record<NodeKind, string> = { combat: '⚔', elite: '☠', rest: '🔥', treasure: '◆', shop: '⚖', event: '?', boss: '♛' };

interface ActiveBattle {
  game: Phaser.Game;
  hud: BattleHud;
  bridge: BattleBridge;
  node: MapNode;
  transpose: boolean;
  cell: number;
}

export class App {
  private c: Campaign | null = null;
  private battle: ActiveBattle | null = null;
  private rng: Rng;
  private modalEl: HTMLElement | null = null;

  constructor(private root: HTMLElement) {
    const seed = new URLSearchParams(window.location.search).get('graine');
    this.rng = seed ? seededRng(Number(seed)) : defaultRng;
    let timer: number | undefined;
    window.addEventListener('resize', () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => this.onResize(), 200);
    });
    if (import.meta.env.DEV) (window as unknown as { app: App }).app = this;
  }

  get campaign(): Campaign | null {
    return this.c;
  }

  start(): void {
    this.c = loadCampaign(localStorage);
    this.showTitle();
  }

  private save(): void {
    if (this.c) saveCampaign(this.c, localStorage);
  }

  // ================================================================ écrans

  private screen(...children: (Node | null)[]): HTMLElement {
    this.closeModal();
    hideTip();
    clear(this.root);
    const s = el('div', { class: 'screen' }, el('div', { class: 'screen-inner' }, ...children));
    this.root.appendChild(s);
    return s;
  }

  private modal(content: HTMLElement, dismiss?: () => void): void {
    this.closeModal();
    const back = el('div', { class: 'modal-back', onclick: (e: Event) => { if (e.target === back && dismiss) dismiss(); } }, content);
    this.modalEl = back;
    document.body.appendChild(back);
  }

  private closeModal(): void {
    this.modalEl?.remove();
    this.modalEl = null;
  }

  showTitle(): void {
    const tokens = STARTING_PARTY.map((h) => el('img', { class: 'token', src: tokenUri(h.token), alt: h.name }));
    const s = this.screen(
      el('div', { class: 'title-screen' },
        el('h1', null, 'Les Lames de la Marche'),
        el('div', { class: 'title-tokens' }, tokens),
        el('p', { class: 'lead' }, 'Quatre aventuriers traversent la Marche jusqu’à l’antre de Grohm le Broyeur. Combats tactiques, sorts, butin et talents : chaque choix compte.'),
        el('div', { class: 'title-buttons' },
          this.c && !this.c.finished ? el('button', { class: 'btn primary', onclick: () => this.continueCampaign() }, `Continuer (${this.c.fights} combat${this.c.fights > 1 ? 's' : ''})`) : null,
          el('button', { class: this.c && !this.c.finished ? 'btn' : 'btn primary', onclick: () => this.confirmNew() }, 'Nouvelle campagne'),
        ),
        el('p', { class: 'dim small' }, 'Règles inspirées du SRD 5.1 (CC-BY-4.0). Souris : survol pour les détails, clic droit pour annuler. Au doigt : touchez une fois pour l’aperçu, une seconde fois pour confirmer.'),
      ),
    );
    s.classList.add('title');
  }

  private confirmNew(): void {
    if (this.c && !this.c.finished && this.c.fights > 0) {
      this.modal(el('div', { class: 'modal panel' },
        el('h2', null, 'Nouvelle campagne ?'),
        el('p', null, 'La campagne en cours sera perdue.'),
        el('div', { class: 'modal-actions' }, el('button', { class: 'btn ghost', onclick: () => this.closeModal() }, 'Annuler'), el('button', { class: 'btn danger', onclick: () => this.newCampaign() }, 'Recommencer')),
      ), () => this.closeModal());
      return;
    }
    this.newCampaign();
  }

  private newCampaign(): void {
    this.c = newCampaign(Math.floor(Math.random() * 1e9));
    this.save();
    this.showPartyIntro();
  }

  private showPartyIntro(): void {
    const c = this.c!;
    const cards = c.heroes.map((h) => {
      const input = el('input', { value: h.name, maxlength: 18, style: 'font:inherit;font-family:var(--font-title);font-size:18px;color:var(--gold);background:transparent;border:none;border-bottom:1px dashed var(--edge);width:100%' }) as HTMLInputElement;
      input.addEventListener('change', () => { h.name = input.value.trim() || h.name; this.save(); });
      return el('div', { class: 'panel', style: 'padding:12px;display:flex;gap:12px;align-items:center' },
        el('img', { class: 'token', src: tokenUri(h.token), style: 'width:72px;height:72px' }),
        el('div', { style: 'flex:1;min-width:0;display:flex;flex-direction:column;gap:4px' }, input, el('div', { class: 'gold small' }, CLASSES[h.classId].name), el('div', { class: 'small dim' }, CLASSES[h.classId].description)),
      );
    });
    this.screen(
      el('div', { class: 'screen-head' }, el('h2', null, 'Votre compagnie')),
      el('p', { class: 'dim' }, 'Renommez vos héros si vous le souhaitez. Chaque classe a ses propres actions, sorts et arbre de talents.'),
      el('div', { class: 'party-strip' }, cards),
      el('div', null, el('button', { class: 'btn primary', onclick: () => this.showMap() }, 'En route !')),
    );
  }

  private continueCampaign(): void {
    const c = this.c!;
    if (c.inCombat) this.startBattle(nodeById(c, c.inCombat));
    else this.showMap();
  }

  // ---------------------------------------------------------------- carte

  showMap(): void {
    const c = this.c!;
    if (c.finished) {
      this.showVictory();
      return;
    }
    const available = new Set(availableNodes(c).map((n) => n.id));
    const rowH = 76;
    const height = ROWS * rowH + 40;
    const wrap = el('div', { class: 'map-wrap', style: `height:${height}px` });
    const y = (n: MapNode) => height - 40 - n.row * rowH;
    const svgLines = c.nodes.flatMap((n) => n.next.map((id) => {
      const m = nodeById(c, id);
      const walked = c.visited.includes(n.id) && c.visited.includes(m.id);
      const open = n.id === c.current && available.has(m.id);
      return `<line x1="${n.x * 100}%" y1="${y(n)}" x2="${m.x * 100}%" y2="${y(m)}" stroke="${walked ? '#e8c66a' : open ? '#e8c66aaa' : '#5a4630'}" stroke-width="${walked || open ? 3 : 2}" stroke-dasharray="${walked ? '0' : '6 6'}"/>`;
    }));
    wrap.innerHTML = `<svg class="map-svg" xmlns="http://www.w3.org/2000/svg">${svgLines.join('')}</svg>`;
    let currentEl: HTMLElement | null = null;
    for (const n of c.nodes) {
      const visited = c.visited.includes(n.id);
      const node = el('div', {
        class: `map-node kind-${n.kind}${n.kind === 'boss' ? ' boss' : ''}${visited ? ' visited' : ''}${n.id === c.current ? ' current' : ''}${available.has(n.id) ? ' available' : ''}`,
        style: `left:${n.x * 100}%;top:${y(n)}px`,
        title: this.nodeTitle(n),
        onclick: () => { if (available.has(n.id)) this.enter(n.id); },
      }, ICONS[n.kind]);
      if (n.id === c.current || (!c.current && n.row === 0)) currentEl = currentEl ?? node;
      wrap.appendChild(node);
    }
    const potions = (c.inventory['potion-soins'] ?? 0) + (c.inventory['potion-soins-sup'] ?? 0);
    const s = this.screen(
      el('div', { class: 'screen-head' },
        el('h2', null, 'La Marche'),
        el('span', { class: 'purse' }, `${c.gold} po · ${potions} potion${potions > 1 ? 's' : ''}`),
        el('button', { class: 'btn', onclick: () => this.showParty() }, 'Équipe'),
        el('button', { class: 'btn ghost small', onclick: () => this.showTitle() }, 'Menu'),
      ),
      el('div', { class: 'party-strip' }, c.heroes.map((h) => heroMini(h, () => this.showParty(h.id)))),
      el('div', { class: 'legend' }, (Object.keys(NODE_LABEL) as NodeKind[]).map((k) => el('span', null, `${ICONS[k]} ${NODE_LABEL[k]}`))),
      el('p', { class: 'dim small', style: 'text-align:center;margin:0' }, 'Choisissez votre prochaine étape (nœuds lumineux). Le boss vous attend au sommet.'),
      wrap,
    );
    // On centre la vue sur la position actuelle.
    requestAnimationFrame(() => {
      const target = currentEl as HTMLElement | null;
      if (target) s.scrollTop = target.offsetTop + wrap.offsetTop - s.clientHeight / 2;
    });
    if (c.heroes.some(canLevelUp)) {
      const h = c.heroes.find(canLevelUp)!;
      this.promptLevelUp(h, () => this.showMap());
    }
  }

  private nodeTitle(n: MapNode): string {
    if (n.encounter) return `${NODE_LABEL[n.kind]} — palier ${tierOfRow(n.row)}`;
    return NODE_LABEL[n.kind];
  }

  private enter(id: string): void {
    const c = this.c!;
    const node = enterNode(c, id);
    this.save();
    switch (node.kind) {
      case 'combat':
      case 'elite':
      case 'boss':
        this.startBattle(node);
        break;
      case 'rest':
        this.showRest(node);
        break;
      case 'treasure':
        this.showTreasure(node);
        break;
      case 'shop':
        this.showShop(node);
        break;
      case 'event':
        this.showEvent(node);
        break;
    }
  }

  // ---------------------------------------------------------------- équipe

  showParty(heroId?: string, back: () => void = () => this.showMap()): void {
    const c = this.c!;
    let current = heroId ?? c.heroes[0].id;
    const tabs = el('div', { class: 'tabs' });
    const body = el('div');
    const draw = () => {
      clear(tabs);
      for (const h of c.heroes) {
        tabs.appendChild(el('div', { class: `tab${h.id === current ? ' active' : ''}`, onclick: () => { current = h.id; draw(); } }, h.name, canLevelUp(h) ? ' ★' : ''));
      }
      clear(body);
      const hero = c.heroes.find((h) => h.id === current)!;
      body.appendChild(heroSheet(hero, {
        campaign: c,
        onChange: () => { this.save(); draw(); },
        onLevelUp: (h) => this.promptLevelUp(h, draw),
      }));
    };
    draw();
    this.screen(
      el('div', { class: 'screen-head' }, el('h2', null, 'Équipe'), el('span', { class: 'purse' }, `${c.gold} po`), el('button', { class: 'btn primary', onclick: back }, 'Retour')),
      tabs,
      body,
    );
  }

  private promptLevelUp(hero: Hero, after: () => void): void {
    this.modal(levelUpPanel(hero, () => {
      this.save();
      this.closeModal();
      if (canLevelUp(hero)) this.promptLevelUp(hero, after);
      else after();
    }, () => this.closeModal()));
  }

  // ---------------------------------------------------------------- nœuds hors combat

  private showRest(node: MapNode): void {
    const xp = campTrainXp(node);
    this.modal(el('div', { class: 'modal panel' },
      el('h2', null, '🔥 Campement'),
      el('p', { class: 'event-text' }, 'Un feu crépite à l’abri des regards. Le temps de souffler… ou de s’entraîner.'),
      el('div', { class: 'choices' },
        el('div', { class: 'choice-card', onclick: () => { campRest(this.c!); this.save(); this.closeModal(); this.toast('Repos long : PV, emplacements et capacités restaurés. Les morts sont ramenés.', () => this.showMap()); } },
          el('h4', null, 'Repos long'), el('div', { class: 'small dim' }, 'Tous les PV, emplacements de sorts, dés de vie et capacités. Ramène les héros morts.')),
        el('div', { class: 'choice-card', onclick: () => { campTrain(this.c!, node); this.save(); this.closeModal(); this.toast(`Entraînement : +${xp} XP pour chacun, et un repos court.`, () => this.showMap()); } },
          el('h4', null, 'S’entraîner'), el('div', { class: 'small dim' }, `+${xp} XP pour chaque héros, plus un repos court (pas de récupération des sorts).`)),
      ),
    ));
  }

  private toast(text: string, then: () => void): void {
    this.modal(el('div', { class: 'modal panel' }, el('p', { class: 'event-text' }, text), el('div', { class: 'modal-actions' }, el('button', { class: 'btn primary', onclick: () => { this.closeModal(); then(); } }, 'Continuer'))));
  }

  private showTreasure(node: MapNode): void {
    const c = this.c!;
    const loot = treasureLoot(c, node);
    c.gold += loot.gold;
    this.save();
    this.modal(el('div', { class: 'modal panel' },
      el('h2', null, '◆ Trésor'),
      el('p', null, `Un coffre ! ${loot.gold} pièces d’or, et un objet à choisir :`),
      el('div', { class: 'result-list' }, loot.choices!.map((id) => el('div', { class: 'inv-item' }, itemLine(ITEMS[id]), el('button', { class: 'btn small primary', onclick: () => { addItem(c, id); this.save(); this.closeModal(); this.showMap(); } }, 'Prendre')))),
    ));
  }

  private showShop(node: MapNode): void {
    const c = this.c!;
    const stock = shopStock(c, node);
    const draw = () => {
      const sellable = Object.entries(c.inventory).filter(([id]) => ITEMS[id]);
      this.screen(
        el('div', { class: 'screen-head' }, el('h2', null, '⚖ Le marchand'), el('span', { class: 'purse' }, `${c.gold} po`), el('button', { class: 'btn', onclick: () => this.showParty(undefined, draw) }, 'Équipe'), el('button', { class: 'btn primary', onclick: () => this.showMap() }, 'Partir')),
        el('p', { class: 'dim' }, 'Un colporteur armé jusqu’aux dents. « Tout se vend, tout s’achète. »'),
        el('h3', null, 'À vendre'),
        el('div', { class: 'shop-grid' }, stock.map((id) => {
          const item = ITEMS[id];
          return el('div', { class: 'inv-item' }, itemLine(item), el('button', { class: 'btn small', disabled: c.gold < item.price, onclick: () => { buy(c, id); this.save(); draw(); } }, `${item.price} po`));
        })),
        el('h3', null, 'Votre sac (revente à moitié prix)'),
        el('div', { class: 'shop-grid' }, sellable.length ? sellable.map(([id, n]) => el('div', { class: 'inv-item' }, itemLine(ITEMS[id], n > 1 ? `×${n}` : undefined), el('button', { class: 'btn small ghost', onclick: () => { sell(c, id); this.save(); draw(); } }, `+${sellPrice(ITEMS[id])} po`))) : el('div', { class: 'dim' }, 'Rien à vendre (les objets équipés se retirent depuis l’écran Équipe).')),
      );
    };
    draw();
  }

  private showEvent(node: MapNode): void {
    const c = this.c!;
    const ev = eventOf(node);
    const choices = el('div', { class: 'result-list' }, ev.choices.map((ch, i) => {
      const needsPotion = ch.success.outcomes.some((o) => o.type === 'potion' && o.count < 0);
      const disabled = (ch.cost !== undefined && c.gold < ch.cost) || (needsPotion && !(c.inventory['potion-soins'] > 0));
      return el('button', { class: 'btn', disabled, style: 'justify-content:flex-start;text-align:left', onclick: () => {
        const r = resolveEvent(c, node, i, this.rng);
        this.save();
        this.modal(el('div', { class: 'modal panel' },
          el('h2', null, ev.title),
          r.roll ? el('p', { class: 'roll' }, `${r.roll.hero} : d20 ${r.roll.natural} → ${r.roll.total} contre DD ${r.roll.dc} — ${r.success ? 'réussite' : 'échec'}`) : null,
          el('p', { class: 'event-text' }, r.text),
          el('div', { class: 'result-list' }, r.effects.map((e) => el('div', { class: 'gold' }, e))),
          el('div', { class: 'modal-actions' }, el('button', { class: 'btn primary', onclick: () => { this.closeModal(); this.showMap(); } }, 'Continuer')),
        ));
      } }, ch.label);
    }));
    this.modal(el('div', { class: 'modal panel' }, el('h2', null, `? ${ev.title}`), el('p', { class: 'event-text' }, ev.text), choices));
  }

  // ================================================================ combat

  private startBattle(node: MapNode): void {
    const c = this.c!;
    this.closeModal();
    hideTip();
    if (livingHeroes(c).length === 0) {
      this.showDefeat(node);
      return;
    }
    c.inCombat = node.id;
    this.save();
    const state = createCombat(combatSetup(c, node), this.rng);
    const enc = encounterOf(node);
    clear(this.root);
    const hud = new BattleHud(this.root, `${enc.title}${node.kind === 'elite' ? ' — élite' : node.kind === 'boss' ? ' — boss' : ''}`, {
      onSelectAction: (id) => this.scene()?.select(id),
      onEndTurn: () => void this.scene()?.endTurn(),
      onAuto: () => void this.scene()?.autoTurn(),
      onInspect: (id) => this.scene()?.inspectUnit(id),
    });
    const bridge: BattleBridge = { state, rng: this.rng, hud, transpose: false, onEnd: () => this.endBattle() };
    this.battle = { game: null as unknown as Phaser.Game, hud, bridge, node, transpose: false, cell: 0 };
    requestAnimationFrame(() => this.createGame());
  }

  private scene(): BattleScene | null {
    const g = this.battle?.game;
    if (!g) return null;
    return (g.scene.getScene('battle') as BattleScene) ?? null;
  }

  /** Taille du plateau : une case en pixels physiques pour rester net. */
  private boardMetrics(): { transpose: boolean; cell: number; cols: number; rows: number } {
    const b = this.battle!;
    const rect = b.hud.board.getBoundingClientRect();
    const { width: mw, height: mh } = b.bridge.state.map;
    const fitA = Math.min(rect.width / mw, rect.height / mh);
    const fitB = Math.min(rect.width / mh, rect.height / mw);
    const transpose = fitB > fitA * 1.08;
    const cols = transpose ? mh : mw;
    const rows = transpose ? mw : mh;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const cell = Math.max(16, Math.min(160, Math.floor(Math.min(rect.width / cols, rect.height / rows) * dpr)));
    return { transpose, cell, cols, rows };
  }

  private createGame(): void {
    const b = this.battle;
    if (!b) return;
    b.game?.destroy(true);
    const m = this.boardMetrics();
    b.transpose = m.transpose;
    b.cell = m.cell;
    b.bridge.transpose = m.transpose;
    b.game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: b.hud.board,
      width: m.cols * m.cell,
      height: m.rows * m.cell,
      backgroundColor: '#0f0c0a',
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      input: { activePointers: 2 },
      callbacks: {
        preBoot: (g) => {
          g.registry.set('bridge', b.bridge);
          g.registry.set('tokenPx', Math.round(m.cell));
        },
      },
      scene: [BootScene, BattleScene],
    });
  }

  private onResize(): void {
    if (!this.battle?.game) return;
    const m = this.boardMetrics();
    const b = this.battle;
    if (m.transpose !== b.transpose || m.cell > b.cell * 1.35 || m.cell < b.cell * 0.7) this.createGame();
  }

  private endBattle(): void {
    const b = this.battle;
    if (!b) return;
    const state: CombatState = b.bridge.state;
    const node = b.node;
    b.game.destroy(true);
    b.hud.destroy();
    this.battle = null;
    hideTip();
    if (state.status === 'victory') {
      const loot = finishCombat(this.c!, node, state);
      this.save();
      this.showLoot(loot, state, node);
    } else this.showDefeat(node);
  }

  private showLoot(loot: Loot, state: CombatState, node: MapNode): void {
    const c = this.c!;
    const fallen = state.units.filter((u) => u.heroId && u.dead).map((u) => u.name);
    this.screen(
      el('div', { class: 'screen-head' }, el('h2', null, node.kind === 'boss' ? 'Grohm est tombé !' : 'Victoire !')),
      el('p', { class: 'dim' }, `Combat remporté en ${state.round} round${state.round > 1 ? 's' : ''}. Repos court : chacun dépense ses dés de vie et récupère ses capacités de repos court.`),
      fallen.length ? el('p', { class: 'bad' }, `${fallen.join(', ')} ${fallen.length > 1 ? 'sont morts' : 'est mort'}. Un repos long au campement les ramènera.`) : null,
      el('div', { class: 'panel', style: 'padding:12px;display:grid;gap:6px' },
        el('div', { class: 'gold' }, `+${loot.xp} XP pour chaque héros · +${loot.gold} po`),
        loot.items.length ? loot.items.map((id) => el('div', { class: 'inv-item' }, itemLine(ITEMS[id]))) : el('div', { class: 'dim' }, 'Aucun objet.'),
      ),
      el('div', { class: 'party-strip' }, c.heroes.map((h) => heroMini(h, () => this.showParty(h.id)))),
      el('div', { style: 'display:flex;gap:10px;flex-wrap:wrap' },
        el('button', { class: 'btn', onclick: () => this.showParty(undefined, () => this.showMap()) }, 'Équipe et butin'),
        el('button', { class: 'btn primary', onclick: () => this.showMap() }, c.finished ? 'Voir la fin' : 'Continuer'),
      ),
    );
  }

  private showDefeat(node: MapNode): void {
    this.screen(
      el('div', { class: 'title-screen' },
        el('h1', { style: 'color:var(--bad)' }, 'Défaite'),
        el('p', { class: 'lead' }, 'La compagnie est terrassée… Mais la Marche n’a pas dit son dernier mot.'),
        el('div', { class: 'title-buttons' },
          el('button', { class: 'btn primary', onclick: () => { this.c = loadCampaign(localStorage); this.startBattle(nodeById(this.c!, node.id)); } }, 'Recommencer ce combat'),
          el('button', { class: 'btn', onclick: () => { this.c = loadCampaign(localStorage); if (this.c) this.c.inCombat = null; this.showParty(undefined, () => { this.c!.inCombat = node.id; this.save(); this.startBattle(node); }); } }, 'Revoir l’équipement puis réessayer'),
          el('button', { class: 'btn danger', onclick: () => { clearCampaign(localStorage); this.c = null; this.showTitle(); } }, 'Abandonner la campagne'),
        ),
      ),
    );
  }

  private showVictory(): void {
    const c = this.c!;
    this.screen(
      el('div', { class: 'title-screen' },
        el('h1', null, 'La Marche est libérée !'),
        el('div', { class: 'title-tokens' }, c.heroes.map((h) => el('img', { class: 'token', src: tokenUri(h.token) }))),
        el('p', { class: 'lead' }, `Grohm le Broyeur est vaincu en ${c.fights} combats. Les bardes chanteront longtemps les noms de ${c.heroes.map((h) => h.name).join(', ')}.`),
        el('div', { class: 'title-buttons' }, el('button', { class: 'btn primary', onclick: () => { clearCampaign(localStorage); this.c = null; this.newCampaign(); } }, 'Nouvelle campagne')),
      ),
    );
  }
}
