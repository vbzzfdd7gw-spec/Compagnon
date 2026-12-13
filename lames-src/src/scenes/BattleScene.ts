import Phaser from 'phaser';
import { PROTOTYPE_ENCOUNTER } from '../data/encounters';
import { estimateDamage, hitChance } from '../rules/attack';
import { applyAiStep, nextAiStep } from '../rules/ai';
import {
  activeUnit,
  attackPreview,
  canAttack,
  canUseSecondWind,
  createCombat,
  dash,
  disengage,
  endTurn,
  getUnit,
  isAlive,
  moveUnit,
  opportunityThreats,
  performAttack,
  reachableFor,
  unitAt,
  useSecondWind,
  weaponCanReach,
  weaponFor,
  type AttackOutcome,
  type CombatState,
  type MoveEvent,
  type Unit,
} from '../rules/combat';
import { defaultRng, seededRng, type Rng } from '../rules/dice';
import { pathTo, posKey, type Pos, type ReachNode } from '../rules/grid';
import { ActionBar } from '../ui/ActionBar';
import { CharacterPanel } from '../ui/CharacterPanel';
import { CombatLog } from '../ui/CombatLog';
import { InitiativeBar } from '../ui/InitiativeBar';
import { drawPanel } from '../ui/Panel';
import { Tooltip, type TooltipLine } from '../ui/Tooltip';
import { fs, setFontScale, textStyle, titleStyle, THEME } from '../ui/theme';
import { FLOOR_VARIANTS } from './BootScene';
import type { Layout } from './layout';
import { session } from './session';

const STEP_MS = 120;

interface UnitView {
  container: Phaser.GameObjects.Container;
  token: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
  hpBar: Phaser.GameObjects.Graphics;
}

/** Petit hachage déterministe pour varier le décor case par case. */
const hash = (x: number, y: number) => Math.abs((x * 73856093) ^ (y * 19349663)) % 1000;

export class BattleScene extends Phaser.Scene {
  private L!: Layout;
  /** Taille d'une case et d'un jeton à l'écran, échelle par rapport à la case de référence (52). */
  private cell = 52;
  private token = 46;
  private k = 1;
  private gridX = 0;
  private gridY = 0;
  /** Au doigt : case touchée une première fois (aperçu), qu'un second toucher confirme. */
  private pendingTap: string | null = null;
  private state!: CombatState;
  private rng: Rng = defaultRng;
  private views = new Map<string, UnitView>();
  private highlight!: Phaser.GameObjects.Graphics;
  private pathLayer!: Phaser.GameObjects.Graphics;
  private activeRing!: Phaser.GameObjects.Graphics;
  private hoverRing!: Phaser.GameObjects.Graphics;
  private tooltip!: Tooltip;
  private log!: CombatLog;
  private actionBar!: ActionBar;
  private initiativeBar!: InitiativeBar;
  private heroPanel!: CharacterPanel;
  private turnText!: Phaser.GameObjects.Text;
  /** Vrai pendant une animation ou le tour des ennemis : le joueur ne peut rien faire. */
  private busy = false;
  private reach: Map<string, ReachNode> = new Map();
  private lastTurnKey = '';

  constructor() {
    super('battle');
  }

  create(): void {
    this.L = this.registry.get('layout') as Layout;
    setFontScale(this.L.fontScale);
    this.cell = this.L.cell;
    this.k = this.cell / 52;
    this.token = Math.round(this.cell * 0.88);
    this.gridX = this.L.gridX;
    this.gridY = this.L.gridY;
    this.pendingTap = null;
    // On reprend la partie en cours si le jeu a été recréé (rotation du téléphone).
    if (session.state && session.state.status === 'ongoing' && session.rng) {
      this.state = session.state;
      this.rng = session.rng;
    } else {
      const seed = new URLSearchParams(window.location.search).get('graine');
      this.rng = seed ? seededRng(Number(seed)) : defaultRng;
      this.state = createCombat(PROTOTYPE_ENCOUNTER, this.rng);
      session.state = this.state;
      session.rng = this.rng;
    }
    // Débogage : l'état du combat est consultable dans la console en mode développement.
    if (import.meta.env.DEV) (window as unknown as { combat: CombatState }).combat = this.state;
    this.views.clear();
    this.busy = false;
    this.lastTurnKey = '';
    this.cameras.main.setBackgroundColor(THEME.background);

    const T = this.L.title;
    if (T) this.add.text(T.x, T.y, 'Les Lames de la Marche', titleStyle(T.size));
    if (T?.subtitle) this.add.text(T.x + 2, T.y + 38, PROTOTYPE_ENCOUNTER.title, textStyle(18, THEME.textDim, { fontStyle: 'italic' }));

    this.drawMap();
    this.highlight = this.add.graphics().setDepth(3);
    this.pathLayer = this.add.graphics().setDepth(4);
    this.activeRing = this.add.graphics().setDepth(5);
    this.hoverRing = this.add.graphics().setDepth(5);
    this.tweens.add({ targets: this.activeRing, alpha: 0.4, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    for (const unit of this.state.units) this.createUnitView(unit);
    this.drawAtmosphere();

    const I = this.L.initiative;
    this.initiativeBar = new InitiativeBar(this, I.rightX, I.y, I.size);
    const H = this.L.hero;
    this.heroPanel = new CharacterPanel(this, H.x, H.y, H.w, H.h, this.hero(), H.compact);
    const TT = this.L.turnText;
    this.turnText = this.add.text(TT.x, TT.y, '', titleStyle(TT.size)).setOrigin(TT.originX, 0.5);
    const G = this.L.log;
    this.log = new CombatLog(this, G.x, G.y, G.w, G.h);
    this.tooltip = new Tooltip(this);
    this.buildActionBar();

    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!p.wasTouch) this.onHover(p);
    });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.onClick(p));
    const kb = this.input.keyboard;
    kb?.on('keydown-SPACE', () => this.onEndTurn());
    kb?.on('keydown-ENTER', () => this.onEndTurn());
    kb?.on('keydown-TWO', () => this.onDash());
    kb?.on('keydown-THREE', () => this.onDisengage());
    kb?.on('keydown-FOUR', () => this.onSecondWind());

    this.refresh();
    this.cameras.main.fadeIn(500, 0, 0, 0);
    this.busy = true;
    this.time.delayedCall(400, () => void this.beginCombat());
  }

  /** Si les ennemis ont gagné l'initiative, ils jouent avant la main du joueur. */
  private async beginCombat(): Promise<void> {
    this.startTurn();
    await this.runEnemyTurns();
    this.busy = false;
    this.refresh();
    this.checkEnd();
    this.startTurn();
  }

  // ================================================================ décor

  /** Colonnes et lignes du plateau à l'écran (inversées quand le plateau est pivoté). */
  private get cols(): number {
    return this.L.transpose ? this.state.map.height : this.state.map.width;
  }

  private get rows(): number {
    return this.L.transpose ? this.state.map.width : this.state.map.height;
  }

  private get gridW(): number {
    return this.cols * this.cell;
  }

  private get gridH(): number {
    return this.rows * this.cell;
  }

  /** Case de la carte ↔ case de l'écran (le pivot est une symétrie : la même formule marche dans les deux sens). */
  private swap(p: Pos): Pos {
    return this.L.transpose ? { x: p.y, y: p.x } : p;
  }

  /** Coin haut gauche, à l'écran, d'une case de la carte. */
  private cellOrigin(p: Pos): { x: number; y: number } {
    const s = this.swap(p);
    return { x: this.gridX + s.x * this.cell, y: this.gridY + s.y * this.cell };
  }

  private cellCenter(p: Pos): { x: number; y: number } {
    const o = this.cellOrigin(p);
    return { x: o.x + this.cell / 2, y: o.y + this.cell / 2 };
  }

  private pointerToCell(p: Phaser.Input.Pointer): Pos | null {
    const sx = Math.floor((p.worldX - this.gridX) / this.cell);
    const sy = Math.floor((p.worldY - this.gridY) / this.cell);
    if (sx < 0 || sy < 0 || sx >= this.cols || sy >= this.rows) return null;
    return this.swap({ x: sx, y: sy });
  }

  private drawMap(): void {
    const { map } = this.state;
    const C = this.cell;
    const k = this.k;
    // Terrain de la case affichée en (sx, sy) à l'écran.
    const tile = (sx: number, sy: number) => {
      if (sx < 0 || sy < 0 || sx >= this.cols || sy >= this.rows) return 'wall';
      const p = this.swap({ x: sx, y: sy });
      return map.tiles[p.y][p.x];
    };
    const shadows = this.add.graphics().setDepth(1);
    for (let sy = 0; sy < this.rows; sy++) {
      for (let sx = 0; sx < this.cols; sx++) {
        const px = this.gridX + sx * C;
        const py = this.gridY + sy * C;
        const t = tile(sx, sy);
        const m = this.swap({ x: sx, y: sy });
        if (t === 'wall') {
          this.add.image(px, py, 'wall').setOrigin(0).setDisplaySize(C, C).setDepth(2);
          // Face avant du mur, visible quand il y a du sol en dessous.
          if (sy + 1 < this.rows && tile(sx, sy + 1) !== 'wall') {
            this.add.image(px, py + C - 12 * k, 'wall-face').setOrigin(0).setDisplaySize(C, 12 * k).setDepth(2);
          }
          continue;
        }
        this.add.image(px, py, `floor-${hash(m.x, m.y) % FLOOR_VARIANTS}`).setOrigin(0).setDisplaySize(C, C);
        if (t === 'difficult') this.add.image(px, py, 'brambles').setOrigin(0).setDisplaySize(C, C).setDepth(1);
        if (t === 'low') this.add.image(px, py, hash(m.y, m.x) % 3 === 0 ? 'rocks' : 'crate').setOrigin(0).setDisplaySize(C, C).setDepth(2);
        // Ombres portées des murs (lumière venant du haut à gauche de l'écran).
        const band = 4 * k;
        if (tile(sx, sy - 1) === 'wall') {
          for (let i = 0; i < 4; i++) shadows.fillStyle(0x000000, 0.28 - i * 0.06).fillRect(px, py + i * band, C, band);
        }
        if (tile(sx - 1, sy) === 'wall') {
          for (let i = 0; i < 3; i++) shadows.fillStyle(0x000000, 0.22 - i * 0.06).fillRect(px + i * band, py, band, C);
        }
      }
    }
    // Cadre de la carte.
    const frame = this.add.graphics().setDepth(2);
    frame.lineStyle(3, 0x5a4630).strokeRect(this.gridX - 2, this.gridY - 2, this.gridW + 4, this.gridH + 4);
  }

  /** Pénombre, torches, braises et vignettage. */
  private drawAtmosphere(): void {
    const w = this.gridW;
    const h = this.gridH;
    this.add.rectangle(this.gridX, this.gridY, w, h, 0x0a0614, 0.32).setOrigin(0).setDepth(20);
    const clip = this.make.graphics({}, false).fillRect(this.gridX, this.gridY, w, h).createGeometryMask();
    for (const t of PROTOTYPE_ENCOUNTER.torches) {
      const c = this.cellCenter(t);
      const light = this.add.image(c.x, c.y, 'light').setDisplaySize(360 * this.k, 360 * this.k).setBlendMode(Phaser.BlendModes.ADD).setDepth(21).setMask(clip);
      this.tweens.add({
        targets: light,
        alpha: { from: 0.75, to: 1 },
        scale: light.scale * 1.06,
        duration: 140 + Math.random() * 160,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.add.image(c.x, c.y + 2, 'torch').setScale(this.k).setDepth(22);
      this.add.particles(c.x, c.y - 6, 'ember', {
        speedY: { min: -40, max: -15 },
        speedX: { min: -10, max: 10 },
        lifespan: 1400,
        scale: { start: 0.9, end: 0 },
        alpha: { start: 0.9, end: 0 },
        frequency: 260,
        blendMode: 'ADD',
      }).setDepth(22);
    }
    // Vignettage sur les bords de la carte.
    if (this.textures.exists('vignette')) this.textures.remove('vignette');
    const vignette = this.textures.createCanvas('vignette', w, h)!;
    if (vignette instanceof Phaser.Textures.CanvasTexture) {
      const ctx = vignette.getContext();
      ctx.clearRect(0, 0, w, h);
      const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.62);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.6)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      vignette.refresh();
    }
    this.add.image(this.gridX, this.gridY, 'vignette').setOrigin(0).setDepth(23);
  }

  private createUnitView(unit: Unit): void {
    const { x, y } = this.cellCenter(unit.pos);
    const k = this.k;
    const shadow = this.add.image(0, 16 * k, 'shadow').setDisplaySize(50 * k, 20 * k);
    const token = this.add.image(0, -2 * k, unit.token).setDisplaySize(this.token, this.token);
    const hpBar = this.add.graphics();
    const container = this.add.container(x, y, [shadow, token, hpBar]).setDepth(10 + y / 1000);
    this.views.set(unit.id, { container, token, shadow, hpBar });
    // Respiration légère.
    this.tweens.add({
      targets: token,
      scaleX: token.scaleX * 1.03,
      scaleY: token.scaleY * 1.03,
      duration: 1400 + Math.random() * 400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.drawHpBar(unit);
  }

  private drawHpBar(unit: Unit): void {
    const view = this.views.get(unit.id);
    if (!view) return;
    const g = view.hpBar;
    g.clear();
    if (!isAlive(unit)) return;
    const k = this.k;
    const w = 40 * k;
    const ratio = unit.hp / unit.maxHp;
    g.fillStyle(0x000000, 0.8).fillRoundedRect(-w / 2 - 1, 22 * k, w + 2, 7 * k, 2);
    g.fillStyle(unit.faction === 'heroes' ? 0x5fc04a : 0xd8483a).fillRoundedRect(-w / 2, 23 * k, w * ratio, 5 * k, 2);
  }

  // ================================================================ interface

  private hero(): Unit {
    return this.state.units.find((u) => u.faction === 'heroes')!;
  }

  private isPlayerTurn(): boolean {
    return this.state.status === 'ongoing' && activeUnit(this.state).faction === 'heroes';
  }

  private canPlay(): boolean {
    return this.isPlayerTurn() && !this.busy;
  }

  private buildActionBar(): void {
    const hero = this.hero();
    const w = hero.weapons[0];
    const dmg = estimateDamage(hero, w);
    const A = this.L.actionBar;
    const touch = this.L.kind !== 'wide';
    this.actionBar = new ActionBar(
      this,
      A.x,
      A.y,
      A.w,
      A.h,
      A.slot,
      A.resources,
      [
        {
          id: 'attack', icon: 'icon-attack', label: 'Attaque', hotkey: touch ? '' : '1', cost: 'action',
          onClick: () => this.flashHint(touch ? 'Touchez un ennemi pour l’attaquer.' : 'Cliquez sur un ennemi pour l’attaquer.'),
          tooltip: [`${w.name}`, `${dmg.min}–${dmg.max} dégâts ${w.damageType}`, 'Cliquez sur un ennemi.'],
        },
        {
          id: 'dash', icon: 'icon-dash', label: 'Foncer', hotkey: touch ? '' : '2', cost: 'action',
          onClick: () => this.onDash(),
          tooltip: ['Foncer', `Action : +${hero.speed} cases de déplacement ce tour-ci.`],
        },
        {
          id: 'disengage', icon: 'icon-disengage', label: 'Se désengager', hotkey: touch ? '' : '3', cost: 'action',
          onClick: () => this.onDisengage(),
          tooltip: ['Se désengager', 'Action : vos déplacements ne provoquent pas', 'd’attaque d’opportunité ce tour-ci.'],
        },
        {
          id: 'secondWind', icon: 'icon-secondwind', label: 'Second souffle', hotkey: touch ? '' : '4', cost: 'bonus',
          onClick: () => this.onSecondWind(),
          tooltip: ['Second souffle', `Action bonus : récupère 1d10 + ${hero.level} PV.`, 'Une fois par combat.'],
        },
        {
          id: 'endTurn', icon: 'icon-endturn', label: 'Fin du tour', hotkey: touch ? '' : '␣', cost: 'none',
          onClick: () => this.onEndTurn(),
          tooltip: ['Fin du tour (Espace)'],
        },
      ],
      (lines, x, y) => (lines ? this.tooltip.show(x, y, lines.map((t, i) => ({ text: t, bold: i === 0, color: i === 0 ? THEME.gold : undefined }))) : this.tooltip.hide()),
    );
  }

  /** Met à jour tout l'affichage à partir de l'état des règles. */
  private refresh(): void {
    const hero = this.hero();
    this.heroPanel.update(hero);
    const active = activeUnit(this.state);
    this.turnText.setText(
      this.state.status !== 'ongoing'
        ? ''
        : `Round ${this.state.round} · ${this.isPlayerTurn() ? 'à vous de jouer' : `tour de ${active.name}`}`,
    );
    // Le texte ne doit pas passer sous les portraits d'initiative.
    if (this.L.turnText.originX === 0) {
      const I = this.L.initiative;
      const room = I.rightX - this.state.order.length * I.size * 1.25 - this.L.turnText.x - 8;
      this.turnText.setScale(Math.min(1, room / Math.max(1, this.turnText.width)));
    }
    this.log.update(this.state.log);
    this.initiativeBar.update(this.state);
    for (const unit of this.state.units) this.drawHpBar(unit);

    const play = this.canPlay();
    this.actionBar.setEnabled('attack', play && hero.hasAction);
    this.actionBar.setEnabled('dash', play && hero.hasAction);
    this.actionBar.setEnabled('disengage', play && hero.hasAction && !hero.disengaged);
    this.actionBar.setEnabled('secondWind', play && canUseSecondWind(this.state, hero) && hero.hp < hero.maxHp);
    this.actionBar.setEnabled('endTurn', play);
    this.actionBar.setResources(hero.hasAction, hero.hasBonusAction, hero.movementLeft, hero.speed, this.isPlayerTurn());

    this.activeRing.clear();
    if (this.state.status === 'ongoing' && isAlive(active)) {
      const c = this.cellCenter(active.pos);
      const color = active.faction === 'heroes' ? 0xf0cf72 : 0xe0503c;
      this.activeRing.lineStyle(3, color, 1).strokeCircle(c.x, c.y - 2, this.token / 2 + 5);
      this.activeRing.lineStyle(8, color, 0.25).strokeCircle(c.x, c.y - 2, this.token / 2 + 8);
    }
    this.drawHighlights();
  }

  private drawHighlights(): void {
    this.highlight.clear();
    this.pathLayer.clear();
    this.reach = new Map();
    if (!this.canPlay()) return;
    const hero = activeUnit(this.state);
    this.reach = reachableFor(this.state, hero);
    for (const node of this.reach.values()) {
      if (node.cost === 0 || !node.canStop) continue;
      const { x: px, y: py } = this.cellOrigin(node.pos);
      const C = this.cell;
      this.highlight.fillStyle(THEME.reachable, 0.16).fillRoundedRect(px + 3, py + 3, C - 6, C - 6, 6);
      this.highlight.lineStyle(1, THEME.reachable, 0.35).strokeRoundedRect(px + 3, py + 3, C - 6, C - 6, 6);
    }
    if (hero.hasAction) {
      for (const enemy of this.state.units) {
        if (!canAttack(this.state, hero, enemy)) continue;
        const c = this.cellCenter(enemy.pos);
        this.highlight.lineStyle(3, THEME.danger, 0.9).strokeCircle(c.x, c.y - 2, this.token / 2 + 5);
      }
    }
  }

  private drawPath(path: Pos[], danger: boolean): void {
    this.pathLayer.clear();
    const hero = activeUnit(this.state);
    const color = danger ? THEME.danger : THEME.path;
    const points = [hero.pos, ...path].map((p) => this.cellCenter(p));
    this.pathLayer.lineStyle(3, color, 0.5);
    this.pathLayer.beginPath();
    this.pathLayer.moveTo(points[0].x, points[0].y);
    for (const pt of points.slice(1)) this.pathLayer.lineTo(pt.x, pt.y);
    this.pathLayer.strokePath();
    for (const pt of points.slice(1, -1)) this.pathLayer.fillStyle(color, 0.9).fillCircle(pt.x, pt.y, 4 * this.k);
    const last = points[points.length - 1];
    this.pathLayer.lineStyle(3, color, 1).strokeCircle(last.x, last.y, 12 * this.k);
    this.pathLayer.fillStyle(color, 0.3).fillCircle(last.x, last.y, 12 * this.k);
  }

  private flashHint(text: string): void {
    const t = this.add
      .text(this.gridX + this.gridW / 2, this.gridY + this.gridH - fs(30), text, textStyle(18, THEME.gold, { stroke: '#000', strokeThickness: 4 }))
      .setOrigin(0.5)
      .setDepth(900);
    this.tweens.add({ targets: t, alpha: 0, delay: 1300, duration: 500, onComplete: () => t.destroy() });
  }

  /** Bannière au début de chaque tour. */
  private startTurn(): void {
    if (this.state.status !== 'ongoing') return;
    const key = `${this.state.round}-${this.state.turnIndex}`;
    if (key === this.lastTurnKey) return;
    this.lastTurnKey = key;
    const unit = activeUnit(this.state);
    const mine = unit.faction === 'heroes';
    const cx = this.gridX + this.gridW / 2;
    const cy = this.gridY + this.gridH / 2;
    const band = this.add.rectangle(cx, cy, this.gridW, fs(70), 0x000000, 0.55).setDepth(950).setAlpha(0);
    const t = this.add
      .text(cx, cy, mine ? 'À vous de jouer' : `Tour de ${unit.name}`, titleStyle(34, mine ? THEME.gold : THEME.red, { stroke: '#000', strokeThickness: 5 }))
      .setOrigin(0.5)
      .setDepth(951)
      .setAlpha(0);
    this.tweens.add({ targets: [band, t], alpha: 1, duration: 200, yoyo: true, hold: mine ? 600 : 350, onComplete: () => { band.destroy(); t.destroy(); } });
  }

  // ================================================================ survol et clic

  /** Case d'où frapper `target` : sans attaque d'opportunité si possible, en tenaille si possible, au plus court. */
  private approachCell(hero: Unit, target: Unit): { pos: Pos; threats: Unit[] } | null {
    let best: { pos: Pos; threats: Unit[]; score: number } | null = null;
    for (const node of this.reach.values()) {
      if (!node.canStop) continue;
      const weapon = hero.weapons.find((w) => weaponCanReach(this.state, w, node.pos, target.pos) && w.kind === 'melee');
      if (!weapon) continue;
      const threats = opportunityThreats(this.state, hero, pathTo(this.reach, node.pos) ?? []);
      const flank = attackPreview(this.state, hero, weapon, target, node.pos).mode === 'advantage';
      const score = -threats.length * 100 + (flank ? 10 : 0) - node.cost;
      if (!best || score > best.score) best = { pos: node.pos, threats, score };
    }
    return best;
  }

  /** Infobulle : au doigt, au-dessus du point touché pour ne pas être cachée. */
  private showTip(pointer: Phaser.Input.Pointer, lines: (TooltipLine | string)[]): void {
    const touch = pointer.wasTouch;
    if (touch && this.pendingTap && this.canPlay()) {
      const actionable = lines.some((l) => typeof l !== 'string' && /^Clic|^Se déplacer/.test(l.text));
      if (actionable) lines = [...lines, { text: 'Touchez à nouveau pour confirmer', color: THEME.blue, bold: true }];
    }
    const capitalize = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
    const shown = lines.map((l) => (typeof l === 'string' || !touch ? l : { ...l, text: l.text.replace(/^Clic : (.*)$/, (_m, rest: string) => capitalize(rest)) }));
    this.tooltip.show(pointer.x, pointer.y, shown, touch);
  }

  private onHover(pointer: Phaser.Input.Pointer): void {
    const cell = this.pointerToCell(pointer);
    this.hoverRing.clear();
    if (!cell) {
      if (this.canPlay()) this.pathLayer.clear();
      return this.tooltip.hide();
    }
    const target = unitAt(this.state, cell);
    const hero = this.hero();

    if (target && target.faction !== hero.faction) {
      const c = this.cellCenter(target.pos);
      this.hoverRing.lineStyle(2, 0xffffff, 0.8).strokeCircle(c.x, c.y - 2, this.token / 2 + 3);
      const lines: TooltipLine[] = [
        { text: target.name, color: THEME.red, bold: true },
        { text: `PV ${target.hp}/${target.maxHp} · CA ${target.armorClass}`, color: THEME.textDim },
      ];
      if (this.canPlay()) {
        this.pathLayer.clear();
        let from = hero.pos;
        let threats: Unit[] = [];
        let reachable = canAttack(this.state, hero, target);
        if (!reachable && hero.hasAction) {
          const approach = this.approachCell(hero, target);
          if (approach) {
            from = approach.pos;
            threats = approach.threats;
            reachable = true;
            this.drawPath(pathTo(this.reach, approach.pos) ?? [], threats.length > 0);
          }
        }
        const weapon = weaponFor(this.state, hero, target, from) ?? hero.weapons[0];
        const preview = attackPreview(this.state, hero, weapon, target, from);
        const chance = Math.round(hitChance(hero, weapon, target, preview.mode) * 100);
        const dmg = estimateDamage(hero, weapon);
        lines.push({ text: `${weapon.name} : ${chance} % de toucher`, color: THEME.text });
        lines.push({ text: `Dégâts : ${dmg.min}–${dmg.max} ${weapon.damageType}`, color: THEME.text });
        if (preview.mode === 'advantage') lines.push({ text: `Avantage : ${preview.advantages.join(', ')}`, color: THEME.green });
        if (preview.mode === 'disadvantage') lines.push({ text: `Désavantage : ${preview.disadvantages.join(', ')}`, color: THEME.red });
        if (!hero.hasAction) lines.push({ text: 'Action déjà utilisée ce tour-ci.', color: THEME.textDim });
        else if (!reachable) lines.push({ text: 'Hors de portée ce tour-ci.', color: THEME.textDim });
        else if (from !== hero.pos) lines.push({ text: 'Clic : s’approcher puis attaquer', color: THEME.gold });
        else lines.push({ text: 'Clic : attaquer', color: THEME.gold });
        if (threats.length > 0) lines.push({ text: `⚠ Attaque d’opportunité : ${threats.map((t) => t.name).join(', ')}`, color: THEME.red });
      }
      this.showTip(pointer, lines);
      return;
    }
    if (target) {
      this.showTip(pointer, [
        { text: target.name, color: THEME.gold, bold: true },
        { text: `PV ${target.hp}/${target.maxHp} · CA ${target.armorClass}`, color: THEME.textDim },
      ]);
      return;
    }

    const terrain = this.state.map.tiles[cell.y][cell.x];
    if (!this.canPlay()) return this.tooltip.hide();
    this.pathLayer.clear();
    const path = pathTo(this.reach, cell);
    if (path && path.length > 0) {
      const threats = opportunityThreats(this.state, hero, path);
      this.drawPath(path, threats.length > 0);
      const cost = this.reach.get(posKey(cell))!.cost;
      const lines: TooltipLine[] = [{ text: `Se déplacer : ${cost} case${cost > 1 ? 's' : ''}`, color: THEME.gold }];
      if (terrain === 'difficult') lines.push({ text: 'Broussailles : terrain difficile', color: THEME.textDim });
      if (threats.length > 0) {
        lines.push({ text: `⚠ Attaque d’opportunité : ${threats.map((t) => t.name).join(', ')}`, color: THEME.red });
        lines.push({ text: 'Astuce : Se désengager (3) l’évite.', color: THEME.textDim });
      }
      this.showTip(pointer, lines);
    } else if (terrain === 'low') {
      this.showTip(pointer, [{ text: 'Obstacle bas', color: THEME.gold }, { text: 'Couvert partiel contre les tirs.', color: THEME.textDim }]);
    } else if (terrain === 'difficult') {
      this.showTip(pointer, [{ text: 'Broussailles', color: THEME.gold }, { text: 'Terrain difficile : 2 cases de déplacement.', color: THEME.textDim }]);
    } else {
      this.tooltip.hide();
    }
  }

  private async onClick(pointer: Phaser.Input.Pointer): Promise<void> {
    const cell = this.pointerToCell(pointer);
    if (pointer.wasTouch) {
      // Premier toucher : aperçu (chemin, chance de toucher). Second toucher sur la même case : on agit.
      if (!cell) {
        this.pendingTap = null;
        this.tooltip.hide();
        this.hoverRing.clear();
        if (this.canPlay()) this.pathLayer.clear();
        return;
      }
      const key = posKey(cell);
      if (this.pendingTap !== key) {
        this.pendingTap = key;
        this.onHover(pointer);
        return;
      }
      this.pendingTap = null;
    }
    if (!cell || !this.canPlay()) return;
    const hero = activeUnit(this.state);
    const target = unitAt(this.state, cell);

    if (target && target.faction !== hero.faction) {
      if (!hero.hasAction) return this.flashHint('Action déjà utilisée ce tour-ci.');
      let dest: Pos | null = null;
      if (!canAttack(this.state, hero, target)) {
        dest = this.approachCell(hero, target)?.pos ?? null;
        if (!dest) return this.flashHint('Hors de portée ce tour-ci.');
      }
      await this.act(async () => {
        if (dest) await this.animateMove(hero, dest);
        if (isAlive(hero) && canAttack(this.state, hero, target)) {
          const outcome = performAttack(this.state, hero.id, target.id, this.rng);
          if (outcome) await this.animateAttack(outcome);
        }
      });
      return;
    }

    if (!target && pathTo(this.reach, cell)) {
      await this.act(() => this.animateMove(hero, cell));
    }
  }

  /** Exécute une action du joueur en bloquant l'interface pendant l'animation. */
  private async act(fn: () => Promise<void>): Promise<void> {
    this.busy = true;
    this.pendingTap = null;
    this.tooltip.hide();
    this.hoverRing.clear();
    this.refresh();
    await fn();
    this.busy = false;
    this.refresh();
    this.checkEnd();
  }

  private onDash(): void {
    if (!this.canPlay()) return;
    const hero = this.hero();
    void this.act(async () => {
      if (dash(this.state, hero.id)) this.floatingText(this.cellCenter(hero.pos), 'Foncer !', THEME.gold);
    });
  }

  private onDisengage(): void {
    if (!this.canPlay()) return;
    const hero = this.hero();
    void this.act(async () => {
      if (disengage(this.state, hero.id)) this.floatingText(this.cellCenter(hero.pos), 'Désengagée', THEME.blue);
    });
  }

  private onSecondWind(): void {
    if (!this.canPlay()) return;
    const hero = this.hero();
    if (hero.hp >= hero.maxHp) return this.flashHint('Brunhilde a déjà tous ses PV.');
    void this.act(async () => {
      const healed = useSecondWind(this.state, hero.id, this.rng);
      if (healed !== null) await this.animateHeal(hero, healed);
    });
  }

  private async onEndTurn(): Promise<void> {
    if (!this.canPlay()) return;
    this.busy = true;
    this.tooltip.hide();
    endTurn(this.state);
    this.refresh();
    await this.runEnemyTurns();
    this.busy = false;
    this.refresh();
    this.checkEnd();
    this.startTurn();
  }

  private async runEnemyTurns(): Promise<void> {
    while (this.state.status === 'ongoing' && activeUnit(this.state).faction === 'enemies') {
      const enemy = activeUnit(this.state);
      this.startTurn();
      await this.wait(700);
      for (let i = 0; i < 10 && this.state.status === 'ongoing'; i++) {
        const step = nextAiStep(this.state, enemy);
        if (!step) break;
        if (step.type === 'move') {
          await this.animateMove(enemy, step.to);
        } else if (step.type === 'attack') {
          await this.wait(150);
          const outcome = performAttack(this.state, enemy.id, step.targetId, this.rng);
          if (!outcome) break;
          await this.animateAttack(outcome);
        } else {
          const hpBefore = enemy.hp;
          if (!applyAiStep(this.state, enemy, step, this.rng)) break;
          const c = this.cellCenter(enemy.pos);
          if (step.type === 'disengage') this.floatingText(c, 'Fuite agile', THEME.blue);
          if (step.type === 'dash') this.floatingText(c, 'Foncer !', THEME.gold);
          if (step.type === 'secondWind') await this.animateHeal(enemy, enemy.hp - hpBefore);
          this.refresh();
          await this.wait(450);
        }
      }
      if (this.state.status !== 'ongoing') return;
      await this.wait(250);
      endTurn(this.state);
      this.refresh();
    }
  }

  // ================================================================ animations

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => this.time.delayedCall(ms, resolve));
  }

  private tweenTo(target: object, props: Record<string, unknown>, duration: number, ease = 'Sine.easeInOut'): Promise<void> {
    return new Promise((resolve) => this.tweens.add({ targets: target, ...props, duration, ease, onComplete: () => resolve() }));
  }

  private async animateMove(unit: Unit, dest: Pos): Promise<void> {
    const events = moveUnit(this.state, unit.id, dest, this.rng);
    if (!events) return;
    await this.playMoveEvents(unit, events);
    this.refresh();
  }

  private async playMoveEvents(unit: Unit, events: MoveEvent[]): Promise<void> {
    this.highlight.clear();
    this.pathLayer.clear();
    this.activeRing.clear();
    const view = this.views.get(unit.id)!;
    for (const ev of events) {
      if (ev.type === 'step') {
        const c = this.cellCenter(ev.pos);
        view.container.setDepth(10 + c.y / 1000);
        await Promise.all([
          this.tweenTo(view.container, { x: c.x, y: c.y }, STEP_MS, 'Linear'),
          this.tweenTo(view.token, { y: -8 * this.k }, STEP_MS / 2).then(() => this.tweenTo(view.token, { y: -2 * this.k }, STEP_MS / 2)),
        ]);
      } else {
        this.refresh();
        await this.animateAttack(ev.outcome);
      }
    }
  }

  private async animateAttack(o: AttackOutcome): Promise<void> {
    const attacker = getUnit(this.state, o.attackerId);
    const target = getUnit(this.state, o.targetId);
    const view = this.views.get(attacker.id)!;
    const targetView = this.views.get(target.id)!;
    const from = { x: view.container.x, y: view.container.y };
    const to = { x: targetView.container.x, y: targetView.container.y };
    const angle = Phaser.Math.Angle.Between(from.x, from.y, to.x, to.y);
    this.log.update(this.state.log);

    if (o.opportunity) this.floatingText({ x: to.x, y: to.y + 40 }, 'Attaque d’opportunité !', THEME.red, 15);
    this.showDiceRoll(attacker, o);

    if (o.weapon.kind === 'ranged') {
      // Recul de l'archer et vol de la flèche.
      await this.tweenTo(view.container, { x: from.x - Math.cos(angle) * 5, y: from.y - Math.sin(angle) * 5 }, 120);
      const arrow = this.add.image(from.x, from.y, 'arrow').setRotation(angle).setDepth(600);
      const dist = Phaser.Math.Distance.Between(from.x, from.y, to.x, to.y);
      const end = o.result.hit ? to : { x: to.x + Math.cos(angle + 0.25) * 30, y: to.y + Math.sin(angle + 0.25) * 30 };
      void this.tweenTo(view.container, from, 150);
      await this.tweenTo(arrow, { x: end.x, y: end.y }, Math.max(160, dist * 0.9), 'Linear');
      if (o.result.hit) arrow.destroy();
      else this.tweens.add({ targets: arrow, alpha: 0, delay: 300, duration: 300, onComplete: () => arrow.destroy() });
    } else {
      // Élan vers la cible et entaille.
      await this.tweenTo(view.container, { x: from.x + (to.x - from.x) * 0.35, y: from.y + (to.y - from.y) * 0.35 }, 110, 'Quad.easeIn');
      const slash = this.add.image(to.x, to.y - 4, 'slash').setRotation(angle + Math.PI / 2).setDepth(600).setScale(0.6).setAlpha(0.95);
      slash.setTint(o.result.critical ? 0xffd860 : 0xffffff);
      this.tweens.add({ targets: slash, scale: 1.1, alpha: 0, duration: 260, onComplete: () => slash.destroy() });
      void this.tweenTo(view.container, from, 160);
    }

    if (o.result.hit) {
      targetView.token.setTintFill(0xffffff);
      this.time.delayedCall(90, () => targetView.token.clearTint());
      this.tweens.add({ targets: targetView.container, x: to.x + Math.cos(angle) * 6, y: to.y + Math.sin(angle) * 6, duration: 60, yoyo: true, repeat: 1 });
      this.burst(to, o.result.critical ? 0xffd860 : 0xb02020, o.result.critical ? 26 : 14);
      if (o.result.critical) {
        this.cameras.main.shake(260, 0.012);
        this.cameras.main.flash(120, 255, 220, 120);
        this.floatingText({ x: to.x, y: to.y - 34 }, 'CRITIQUE !', THEME.gold, 18);
      } else if (target.faction === 'heroes') {
        this.cameras.main.shake(140, 0.004);
      }
      this.floatingText(to, `−${o.result.damage}`, o.result.critical ? THEME.gold : THEME.red, 28);
    } else {
      this.tweens.add({ targets: targetView.container, x: to.x - Math.sin(angle) * 10, y: to.y + Math.cos(angle) * 10, duration: 110, yoyo: true });
      this.floatingText(to, 'Raté', THEME.textDim, 22);
    }
    this.drawHpBar(target);
    if (o.killed) await this.animateDeath(target);
    this.refresh();
    await this.wait(520);
  }

  /** Petit cartouche au-dessus de l'attaquant qui montre le jet de d20. */
  private showDiceRoll(attacker: Unit, o: AttackOutcome): void {
    const view = this.views.get(attacker.id)!;
    const r = o.result;
    const dice = r.d20.length > 1 ? `${r.d20[0]} | ${r.d20[1]} → ${r.natural}` : `${r.natural}`;
    const sign = r.bonus >= 0 ? '+' : '−';
    const text = `d20 ${dice} ${sign} ${Math.abs(r.bonus)} = ${r.total}   contre CA ${r.targetAc}`;
    const color = r.critical ? THEME.gold : r.hit ? THEME.green : THEME.red;
    const label = this.add.text(0, 0, text, textStyle(16, color, { fontStyle: 'bold' })).setOrigin(0.5);
    const bg = this.add.graphics();
    const bh = label.height + 8;
    bg.fillStyle(0x0d0a08, 0.92).fillRoundedRect(-label.width / 2 - 10, -bh / 2, label.width + 20, bh, 8);
    bg.lineStyle(1.5, Phaser.Display.Color.HexStringToColor(color).color, 0.8).strokeRoundedRect(-label.width / 2 - 10, -bh / 2, label.width + 20, bh, 8);
    const x = Phaser.Math.Clamp(view.container.x, this.gridX + label.width / 2 + 12, this.gridX + this.gridW - label.width / 2 - 12);
    const y = Math.max(this.gridY + fs(18), view.container.y - 48 * this.k);
    const c = this.add.container(x, y + 8, [bg, label]).setDepth(980).setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, y, duration: 160 });
    this.tweens.add({ targets: c, alpha: 0, delay: 1500, duration: 300, onComplete: () => c.destroy() });
  }

  private async animateDeath(unit: Unit): Promise<void> {
    const view = this.views.get(unit.id)!;
    view.container.setDepth(6);
    this.tweens.killTweensOf(view.token);
    view.token.setTint(0x6a6058);
    await Promise.all([
      this.tweenTo(view.token, { angle: 80, alpha: 0.55, scaleX: view.token.scaleX * 0.85, scaleY: view.token.scaleY * 0.85 }, 450, 'Back.easeIn'),
      this.tweenTo(view.shadow, { alpha: 0 }, 450),
    ]);
  }

  private async animateHeal(unit: Unit, amount: number): Promise<void> {
    const c = this.cellCenter(unit.pos);
    this.add.particles(c.x, c.y + 10, 'spark', {
      speedY: { min: -70, max: -30 },
      speedX: { min: -25, max: 25 },
      lifespan: 900,
      scale: { start: 1, end: 0 },
      tint: [0x9be07a, 0xe8ffd0],
      quantity: 2,
      frequency: 30,
      duration: 500,
      blendMode: 'ADD',
    }).setDepth(600);
    this.floatingText(c, `+${amount} PV`, THEME.green, 26);
    this.drawHpBar(unit);
    this.refresh();
    await this.wait(600);
  }

  private burst(at: { x: number; y: number }, color: number, quantity: number): void {
    const emitter = this.add.particles(at.x, at.y, 'spark', {
      speed: { min: 40, max: 160 },
      lifespan: 450,
      scale: { start: 0.9, end: 0 },
      tint: color,
      emitting: false,
    }).setDepth(600);
    emitter.explode(quantity);
    this.time.delayedCall(700, () => emitter.destroy());
  }

  private floatingText(at: { x: number; y: number }, text: string, color: string, size = 20): void {
    const t = this.add
      .text(at.x, at.y - 18, text, titleStyle(size, color, { fontStyle: 'bold', stroke: '#000000', strokeThickness: 5 }))
      .setOrigin(0.5)
      .setDepth(990)
      .setScale(0.6);
    this.tweens.add({ targets: t, scale: 1, duration: 140, ease: 'Back.easeOut' });
    this.tweens.add({ targets: t, y: at.y - 62, alpha: 0, delay: 500, duration: 900, onComplete: () => t.destroy() });
  }

  // ================================================================ fin

  private checkEnd(): void {
    if (this.state.status === 'ongoing') return;
    this.busy = true;
    const victory = this.state.status === 'victory';
    const hero = this.hero();
    this.time.delayedCall(700, () => {
      const cx = this.gridX + this.gridW / 2;
      const cy = this.gridY + this.gridH / 2;
      const shade = this.add.rectangle(cx, cy, this.gridW, this.gridH, 0x000000, 0.65).setDepth(1500).setAlpha(0);
      // Le cadre est dessiné à la taille de référence puis agrandi avec les textes.
      const z = this.L.fontScale;
      const box = this.add.container(cx, cy).setDepth(1501).setAlpha(0);
      const panel = drawPanel(this, -230 * z, -130 * z, 460 * z, 260 * z);
      box.add(panel);
      box.add(this.add.text(0, -84 * z, victory ? 'Victoire' : 'Défaite', titleStyle(54, victory ? THEME.gold : THEME.red, { stroke: '#000', strokeThickness: 4 })).setOrigin(0.5));
      box.add(
        this.add
          .text(
            0,
            -18 * z,
            victory
              ? `Les gobelins sont vaincus en ${this.state.round} round${this.state.round > 1 ? 's' : ''}.\n${hero.name} termine avec ${hero.hp} PV sur ${hero.maxHp}.`
              : `${hero.name} est tombée au round ${this.state.round}.\nLa Marche attendra sa revanche…`,
            textStyle(19, THEME.text, { align: 'center', lineSpacing: 4 }),
          )
          .setOrigin(0.5),
      );
      const btn = this.add.graphics();
      const drawBtn = (hover: boolean) => {
        btn.clear();
        btn.fillStyle(hover ? 0xf3e4bf : THEME.parchment).fillRoundedRect(-100 * z, 46 * z, 200 * z, 48 * z, 8);
        btn.lineStyle(2, 0x6b5536).strokeRoundedRect(-100 * z, 46 * z, 200 * z, 48 * z, 8);
      };
      drawBtn(false);
      box.add(btn);
      box.add(this.add.text(0, 70 * z, 'Rejouer', titleStyle(22, THEME.ink, { fontStyle: 'bold' })).setOrigin(0.5));
      const zone = this.add.zone(cx, cy + 70 * z, 200 * z, 48 * z).setInteractive({ useHandCursor: true }).setDepth(1502);
      const replay = () => {
        session.state = null;
        session.rng = null;
        this.scene.restart();
      };
      zone.on('pointerover', () => drawBtn(true));
      zone.on('pointerout', () => drawBtn(false));
      zone.on('pointerdown', () => {
        this.cameras.main.fadeOut(300, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', replay);
      });
      this.input.keyboard?.once('keydown-ENTER', replay);
      this.tweens.add({ targets: [shade, box], alpha: 1, duration: 400 });
      if (victory) this.burst({ x: cx, y: cy - 84 * z }, 0xf0cf72, 40);
    });
  }
}
