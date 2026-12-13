import Phaser from 'phaser';
import { ACTIONS } from '../data/actions';
import { applyAiStep, nextAiStep } from '../rules/ai';
import { canUse, isValidTarget, performAction, previewAction, type ActionTarget } from '../rules/actions';
import {
  activeUnit,
  advanceTurn,
  areHostile,
  armorClassOf,
  getUnit,
  incapacitated,
  isDown,
  isUp,
  moveUnit,
  onBoard,
  opportunityThreats,
  reachableFor,
  unitAt,
  weaponFor,
  type ActionOutcome,
  type CombatState,
  type HitResult,
  type MoveEvent,
  type TurnEvent,
  type Unit,
} from '../rules/combat';
import type { Rng } from '../rules/dice';
import { pathTo, posKey, samePos, type Pos, type ReachNode } from '../rules/grid';
import type { BattleHud } from '../ui/hud';
import { CONDITION_LABELS } from '../ui/hud';
import { hideTip, showTip, type TipLine } from '../ui/tooltip';
import { FLOOR_VARIANTS } from './BootScene';

const STEP_MS = 110;

/** Ce que l'application confie à la scène de combat. */
export interface BattleBridge {
  state: CombatState;
  rng: Rng;
  hud: BattleHud;
  transpose: boolean;
  /** Appelé quand le combat est terminé (victoire ou défaite). */
  onEnd(): void;
}

interface UnitView {
  container: Phaser.GameObjects.Container;
  token: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
  ring: Phaser.GameObjects.Graphics;
  hpBar: Phaser.GameObjects.Graphics;
  badge: Phaser.GameObjects.Text;
  baseScale: number;
}

const COND_ICON: Partial<Record<string, string>> = {
  asleep: 'z', paralyzed: '⛓', blessed: '✠', hidden: '◐', slowed: '❄', guided: '✷', turned: '✝',
  shocked: 'ϟ', dodging: '◈', shielded: '⬡', blurred: '≋', prone: '⤓', frightened: '!', immobile: '⊘', spiritGuardians: '❂',
};

const hash = (x: number, y: number) => Math.abs((x * 73856093) ^ (y * 19349663)) % 1000;

export class BattleScene extends Phaser.Scene {
  private B!: BattleBridge;
  private cell = 52;
  private k = 1;
  private views = new Map<string, UnitView>();
  private highlight!: Phaser.GameObjects.Graphics;
  private areaLayer!: Phaser.GameObjects.Graphics;
  private pathLayer!: Phaser.GameObjects.Graphics;
  private activeRing!: Phaser.GameObjects.Graphics;
  private hoverRing!: Phaser.GameObjects.Graphics;
  private busy = true;
  private selected: string | null = null;
  private inspect: string | null = null;
  private pendingTap: string | null = null;
  private reach = new Map<string, ReachNode>();

  constructor() {
    super('battle');
  }

  private get state(): CombatState {
    return this.B.state;
  }

  create(): void {
    this.B = this.registry.get('bridge') as BattleBridge;
    this.cell = this.scale.width / this.cols;
    this.k = this.cell / 52;
    this.views.clear();
    this.busy = true;
    this.selected = null;
    this.pendingTap = null;
    this.cameras.main.setBackgroundColor('#0f0c0a');
    this.drawMap();
    this.areaLayer = this.add.graphics().setDepth(3);
    this.highlight = this.add.graphics().setDepth(3);
    this.pathLayer = this.add.graphics().setDepth(4);
    this.activeRing = this.add.graphics().setDepth(5);
    this.hoverRing = this.add.graphics().setDepth(5);
    this.tweens.add({ targets: this.activeRing, alpha: 0.45, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    for (const unit of this.state.units) if (onBoard(unit)) this.createUnitView(unit);
    this.drawAtmosphere();

    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!p.wasTouch) this.onHover(p);
    });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (p.rightButtonDown()) {
        this.select(null);
        return;
      }
      void this.onClick(p);
    });
    this.input.mouse?.disableContextMenu();
    const kb = this.input.keyboard;
    kb?.on('keydown-ESC', () => this.select(null));
    kb?.on('keydown-SPACE', () => void this.endTurn());

    // Débogage : l'état est consultable dans la console en développement.
    if (import.meta.env.DEV) (window as unknown as { combat: CombatState }).combat = this.state;

    this.cameras.main.fadeIn(400, 0, 0, 0);
    this.refresh();
    this.time.delayedCall(350, () => void this.resume());
  }

  // ================================================================ API pour l'interface

  /** Choix d'une action dans la barre (null : annuler). */
  select(id: string | null): void {
    if (this.busy) return;
    this.selected = id;
    this.pendingTap = null;
    hideTip();
    if (id) {
      const d = ACTIONS[id];
      const hero = activeUnit(this.state);
      if (d.target === 'none' || d.target === 'self') {
        this.selected = null;
        void this.act(async () => {
          const out = performAction(this.state, hero.id, id, {}, this.B.rng);
          if (out) await this.playOutcome(out);
        });
        return;
      }
      this.B.hud.hint(this.hintFor(id));
    } else this.B.hud.hint(null);
    this.refresh();
  }

  inspectUnit(id: string | null): void {
    this.inspect = this.inspect === id ? null : id;
    this.refresh();
  }

  async endTurn(): Promise<void> {
    if (this.busy || !this.isPlayerTurn()) return;
    this.selected = null;
    this.B.hud.hint(null);
    hideTip();
    this.busy = true;
    await this.advance();
    await this.resume();
  }

  /** L'IA joue le tour du héros actif. */
  async autoTurn(): Promise<void> {
    if (this.busy || !this.isPlayerTurn()) return;
    this.selected = null;
    this.B.hud.hint(null);
    this.busy = true;
    await this.playAiTurn(activeUnit(this.state));
    if (this.state.status === 'ongoing') await this.advance();
    await this.resume();
  }

  // ================================================================ boucle des tours

  private isPlayerTurn(): boolean {
    return this.state.status === 'ongoing' && activeUnit(this.state).faction === 'heroes' && activeUnit(this.state).ai === 'hero';
  }

  /** Fait jouer les ennemis jusqu'au prochain tour d'un héros. */
  private async resume(): Promise<void> {
    this.busy = true;
    if (this.state.round === 0) await this.advance();
    let guard = 0;
    while (this.state.status === 'ongoing' && !this.isPlayerTurn() && guard++ < 200) {
      await this.playAiTurn(activeUnit(this.state));
      if (this.state.status !== 'ongoing') break;
      await this.advance();
    }
    if (this.state.status !== 'ongoing') {
      this.finish();
      return;
    }
    this.busy = false;
    this.selected = null;
    this.refresh();
  }

  private async advance(): Promise<void> {
    const before = this.state.round;
    const events = advanceTurn(this.state, this.B.rng);
    this.refresh();
    await this.playTurnEvents(events);
    if (this.state.status !== 'ongoing') return;
    const u = activeUnit(this.state);
    if (this.state.round !== before && this.state.round > 1) this.B.hud.banner(`Round ${this.state.round}`);
    else if (u.faction === 'heroes') this.B.hud.banner(`Au tour de ${u.name}`);
    if (u.faction === 'heroes') await this.wait(250);
  }

  private async playAiTurn(unit: Unit): Promise<void> {
    this.refresh();
    await this.wait(unit.faction === 'heroes' ? 200 : 320);
    for (let i = 0; i < 16 && this.state.status === 'ongoing'; i++) {
      const step = nextAiStep(this.state, unit);
      if (!step) break;
      if (step.type === 'move') {
        const events = moveUnit(this.state, unit.id, step.to, this.B.rng);
        if (!events) break;
        await this.playMoveEvents(unit, events);
      } else if (step.type === 'action') {
        const out = performAction(this.state, unit.id, step.actionId, step.target, this.B.rng);
        if (!out) break;
        await this.playOutcome(out);
      } else {
        if (!applyAiStep(this.state, unit, step, this.B.rng)) break;
        this.floatingText(this.cellCenter(unit.pos), 'Agressif !', '#f0a070', 18);
        await this.wait(250);
      }
      this.refresh();
    }
  }

  private finish(): void {
    this.busy = true;
    this.refresh();
    const victory = this.state.status === 'victory';
    this.B.hud.banner(victory ? 'Victoire !' : 'Défaite…', !victory);
    if (victory) this.burst({ x: this.scale.width / 2, y: this.scale.height / 2 }, 0xf0cf72, 50);
    this.time.delayedCall(1300, () => this.B.onEnd());
  }

  /** Exécute une action du joueur en bloquant l'interface pendant l'animation. */
  private async act(fn: () => Promise<void>): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.highlight.clear();
    this.pathLayer.clear();
    this.areaLayer.clear();
    this.B.hud.hint(null);
    this.refresh();
    await fn();
    if (this.state.status !== 'ongoing') {
      this.finish();
      return;
    }
    // Un héros tombé pendant son propre tour (attaque d'opportunité) : on passe.
    if (!isUp(activeUnit(this.state)) || incapacitated(activeUnit(this.state))) {
      await this.advance();
      await this.resume();
      return;
    }
    this.busy = false;
    if (this.selected && !canUse(this.state, activeUnit(this.state), this.selected).ok) this.selected = null;
    if (this.selected) this.B.hud.hint(this.hintFor(this.selected));
    this.refresh();
  }

  // ================================================================ géométrie

  private get cols(): number {
    return this.B.transpose ? this.state.map.height : this.state.map.width;
  }

  private get rows(): number {
    return this.B.transpose ? this.state.map.width : this.state.map.height;
  }

  private swap(p: Pos): Pos {
    return this.B.transpose ? { x: p.y, y: p.x } : p;
  }

  private cellOrigin(p: Pos): { x: number; y: number } {
    const s = this.swap(p);
    return { x: s.x * this.cell, y: s.y * this.cell };
  }

  private cellCenter(p: Pos): { x: number; y: number } {
    const o = this.cellOrigin(p);
    return { x: o.x + this.cell / 2, y: o.y + this.cell / 2 };
  }

  private pointerToCell(p: Phaser.Input.Pointer): Pos | null {
    const sx = Math.floor(p.worldX / this.cell);
    const sy = Math.floor(p.worldY / this.cell);
    if (sx < 0 || sy < 0 || sx >= this.cols || sy >= this.rows) return null;
    return this.swap({ x: sx, y: sy });
  }

  /** Position à l'écran (CSS) d'un point du plateau, pour les infobulles HTML. */
  private screenPoint(x: number, y: number): { x: number; y: number } {
    const r = this.game.canvas.getBoundingClientRect();
    return { x: r.left + (x / this.scale.width) * r.width, y: r.top + (y / this.scale.height) * r.height };
  }

  // ================================================================ décor

  private drawMap(): void {
    const { map } = this.state;
    const C = this.cell;
    const k = this.k;
    const tile = (sx: number, sy: number) => {
      if (sx < 0 || sy < 0 || sx >= this.cols || sy >= this.rows) return 'wall';
      const p = this.swap({ x: sx, y: sy });
      return map.tiles[p.y][p.x];
    };
    const shadows = this.add.graphics().setDepth(1);
    for (let sy = 0; sy < this.rows; sy++) {
      for (let sx = 0; sx < this.cols; sx++) {
        const px = sx * C;
        const py = sy * C;
        const t = tile(sx, sy);
        const m = this.swap({ x: sx, y: sy });
        if (t === 'wall') {
          this.add.image(px, py, 'wall').setOrigin(0).setDisplaySize(C + 0.5, C + 0.5).setDepth(2);
          if (sy + 1 < this.rows && tile(sx, sy + 1) !== 'wall') this.add.image(px, py + C - 12 * k, 'wall-face').setOrigin(0).setDisplaySize(C + 0.5, 12 * k).setDepth(2);
          continue;
        }
        this.add.image(px, py, `floor-${hash(m.x, m.y) % FLOOR_VARIANTS}`).setOrigin(0).setDisplaySize(C + 0.5, C + 0.5);
        if (t === 'difficult') this.add.image(px, py, 'brambles').setOrigin(0).setDisplaySize(C, C).setDepth(1);
        if (t === 'low') this.add.image(px, py, hash(m.y, m.x) % 3 === 0 ? 'rocks' : 'crate').setOrigin(0).setDisplaySize(C, C).setDepth(2);
        const band = 4 * k;
        if (tile(sx, sy - 1) === 'wall') for (let i = 0; i < 4; i++) shadows.fillStyle(0x000000, 0.28 - i * 0.06).fillRect(px, py + i * band, C, band);
        if (tile(sx - 1, sy) === 'wall') for (let i = 0; i < 3; i++) shadows.fillStyle(0x000000, 0.22 - i * 0.06).fillRect(px + i * band, py, band, C);
      }
    }
    // Quadrillage discret pour lire les distances.
    const grid = this.add.graphics().setDepth(1);
    grid.lineStyle(1, 0x000000, 0.18);
    for (let x = 1; x < this.cols; x++) grid.lineBetween(x * C, 0, x * C, this.rows * C);
    for (let y = 1; y < this.rows; y++) grid.lineBetween(0, y * C, this.cols * C, y * C);
  }

  private drawAtmosphere(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    this.add.rectangle(0, 0, w, h, 0x0a0614, 0.3).setOrigin(0).setDepth(20);
    for (const t of this.state.torches) {
      const c = this.cellCenter(t);
      const light = this.add.image(c.x, c.y, 'light').setDisplaySize(360 * this.k, 360 * this.k).setBlendMode(Phaser.BlendModes.ADD).setDepth(21);
      this.tweens.add({ targets: light, alpha: { from: 0.75, to: 1 }, scale: light.scale * 1.06, duration: 140 + Math.random() * 160, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.add.image(c.x, c.y + 2, 'torch').setScale(this.k).setDepth(22);
      this.add.particles(c.x, c.y - 6 * this.k, 'ember', {
        speedY: { min: -40 * this.k, max: -15 * this.k }, speedX: { min: -10, max: 10 }, lifespan: 1400,
        scale: { start: 0.9 * this.k, end: 0 }, alpha: { start: 0.9, end: 0 }, frequency: 260, blendMode: 'ADD',
      }).setDepth(22);
    }
    const key = `vignette-${w}x${h}`;
    if (!this.textures.exists(key)) {
      const tex = this.textures.createCanvas(key, w, h)!;
      const ctx = tex.getContext();
      const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.65);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.55)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      tex.refresh();
    }
    this.add.image(0, 0, key).setOrigin(0).setDepth(23);
  }

  // ================================================================ unités

  private createUnitView(unit: Unit): void {
    const { x, y } = this.cellCenter(unit.pos);
    const k = this.k;
    const size = this.cell * (unit.boss ? 0.98 : 0.86);
    const shadow = this.add.image(0, 16 * k, 'shadow').setDisplaySize(50 * k, 20 * k);
    const ring = this.add.graphics();
    const token = this.add.image(0, -2 * k, unit.token).setDisplaySize(size, size);
    const hpBar = this.add.graphics();
    const badge = this.add.text(18 * k, -24 * k, '', { fontFamily: 'Cinzel, serif', fontSize: `${Math.round(13 * k)}px`, color: '#ffffff', stroke: '#000', strokeThickness: Math.max(2, 3 * k) }).setOrigin(0.5);
    const container = this.add.container(x, y, [shadow, ring, token, hpBar, badge]).setDepth(10 + y / 10000);
    const view: UnitView = { container, token, shadow, ring, hpBar, badge, baseScale: token.scaleX };
    this.views.set(unit.id, view);
    this.tweens.add({ targets: token, scaleX: token.scaleX * 1.03, scaleY: token.scaleY * 1.03, duration: 1400 + Math.random() * 400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.drawUnit(unit);
  }

  private drawUnit(unit: Unit): void {
    const view = this.views.get(unit.id);
    if (!view) return;
    const k = this.k;
    const g = view.hpBar;
    g.clear();
    view.ring.clear();
    if (!onBoard(unit)) return;
    const w = 40 * k;
    const ratio = Math.max(0, unit.hp) / unit.maxHp;
    g.fillStyle(0x000000, 0.85).fillRoundedRect(-w / 2 - 1, 22 * k, w + 2, 7 * k, 2);
    g.fillStyle(unit.faction === 'heroes' ? 0x5fc04a : 0xd8483a).fillRoundedRect(-w / 2, 23 * k, w * ratio, 5 * k, 2);
    if (unit.tempHp > 0) g.fillStyle(0x6aaeff).fillRoundedRect(-w / 2, 23 * k, w * Math.min(1, unit.tempHp / unit.maxHp), 2 * k, 1);
    view.ring.lineStyle(2 * k, unit.faction === 'heroes' ? 0xe8c66a : 0xc0402a, 0.7).strokeCircle(0, -2 * k, this.cell * 0.45);
    const icons = unit.conditions.map((c) => COND_ICON[c.id]).filter(Boolean).slice(0, 3).join('');
    view.badge.setText(isDown(unit) ? (unit.stable ? '✚' : '☠') : icons);
    view.badge.setColor(isDown(unit) ? '#f08070' : '#fff0c0');
    const down = isDown(unit);
    view.token.setAlpha(down ? 0.55 : hasHidden(unit) ? 0.6 : 1);
    view.token.setAngle(down ? 80 : 0);
    if (down) view.token.setTint(0x8a8078);
    else view.token.clearTint();
  }

  // ================================================================ rafraîchissement

  private refresh(): void {
    const state = this.state;
    for (const u of state.units) {
      const view = this.views.get(u.id);
      if (!view) continue;
      if (u.dead && view.container.visible && !this.busy) view.container.setVisible(false);
      this.drawUnit(u);
    }
    this.activeRing.clear();
    if (state.status === 'ongoing') {
      const active = activeUnit(state);
      const c = this.cellCenter(active.pos);
      this.activeRing.lineStyle(3 * this.k, active.faction === 'heroes' ? 0xf0cf72 : 0xe05040).strokeCircle(c.x, c.y - 2 * this.k, this.cell * 0.5);
    }
    this.reach = this.canPlay() ? reachableFor(state, activeUnit(state)) : new Map();
    this.drawHighlights();
    const inspect = this.inspect ? state.units.find((u) => u.id === this.inspect) ?? null : null;
    this.B.hud.render(state, { selected: this.selected, inspect, playerTurn: this.isPlayerTurn(), busy: this.busy });
  }

  private canPlay(): boolean {
    return this.isPlayerTurn() && !this.busy;
  }

  private drawHighlights(): void {
    const g = this.highlight;
    g.clear();
    this.areaLayer.clear();
    this.pathLayer.clear();
    if (!this.canPlay()) return;
    const hero = activeUnit(this.state);
    const C = this.cell;
    const d = this.selected ? ACTIONS[this.selected] : null;
    const weaponMode = !d || d.special === 'attack' || d.special === 'maneuver' || d.special === 'warPriest';
    if (weaponMode && hero.movementLeft > 0) {
      for (const node of this.reach.values()) {
        if (!node.canStop || node.cost === 0) continue;
        const o = this.cellOrigin(node.pos);
        g.fillStyle(0x6aaeff, 0.13).fillRect(o.x + 1, o.y + 1, C - 2, C - 2);
        g.lineStyle(1, 0x6aaeff, 0.32).strokeRect(o.x + 1.5, o.y + 1.5, C - 3, C - 3);
      }
    }
    if (d && d.target === 'point') {
      // Portée du sort.
      for (let y = 0; y < this.state.map.height; y++) {
        for (let x = 0; x < this.state.map.width; x++) {
          if (!isValidTarget(this.state, hero, d.id, { pos: { x, y } })) continue;
          const o = this.cellOrigin({ x, y });
          g.fillStyle(0xc48aff, 0.08).fillRect(o.x, o.y, C, C);
        }
      }
    }
    // Cibles possibles.
    const actionId = d?.id ?? 'attack';
    const ad = ACTIONS[actionId];
    if (ad.target === 'enemy' || ad.target === 'ally') {
      if (!d && !canUse(this.state, hero, 'attack').ok) return;
      for (const u of this.state.units) {
        if (!onBoard(u) || !isValidTarget(this.state, hero, actionId, { unitId: u.id })) continue;
        const c = this.cellCenter(u.pos);
        const color = areHostile(hero, u) ? 0xff5a40 : 0x7ed36a;
        g.lineStyle(3 * this.k, color, 0.9).strokeCircle(c.x, c.y - 2 * this.k, C * 0.47);
      }
    }
  }

  private hintFor(id: string): string {
    const d = ACTIONS[id];
    const touch = !this.sys.game.device.os.desktop;
    const verb = touch ? 'Touchez' : 'Cliquez sur';
    if (d.target === 'point') return `${d.name} : ${verb.toLowerCase() === 'touchez' ? 'touchez' : 'cliquez sur'} une case cible. ${touch ? '' : 'Clic droit : annuler.'}`;
    if (d.target === 'ally') return `${d.name} : ${touch ? 'touchez' : 'cliquez sur'} un allié.`;
    return `${d.name} : ${touch ? 'touchez' : 'cliquez sur'} une cible.`;
  }

  // ================================================================ survol et aperçus

  private onHover(pointer: Phaser.Input.Pointer): void {
    const cell = this.pointerToCell(pointer);
    this.hoverRing.clear();
    if (!cell) {
      hideTip();
      return;
    }
    const o = this.cellOrigin(cell);
    this.hoverRing.lineStyle(2, 0xffffff, 0.5).strokeRect(o.x + 1, o.y + 1, this.cell - 2, this.cell - 2);
    const lines = this.previewAt(cell);
    if (lines.length) {
      const p = this.screenPoint(pointer.worldX, pointer.worldY);
      showTip(lines, p.x, p.y, pointer.wasTouch);
    } else hideTip();
  }

  /** Dessine l'aperçu de ce qui se passerait en cliquant sur `cell` et renvoie l'infobulle. */
  private previewAt(cell: Pos): TipLine[] {
    this.pathLayer.clear();
    this.areaLayer.clear();
    const unit = unitAt(this.state, cell);
    if (!this.canPlay()) return unit ? this.unitTip(unit) : [];
    const hero = activeUnit(this.state);
    if (this.selected) {
      const d = ACTIONS[this.selected];
      const target: ActionTarget = d.target === 'point' ? { pos: cell } : { unitId: unit?.id };
      if (d.special === 'attack' || d.special === 'maneuver' || d.special === 'warPriest') {
        if (unit && areHostile(hero, unit)) return this.attackPreviewTip(hero, unit, d.id);
        return unit ? this.unitTip(unit) : this.moveTip(cell);
      }
      if (!isValidTarget(this.state, hero, d.id, target)) return unit ? [...this.unitTip(unit), { text: 'Cible invalide pour ce sort.', tone: 'bad' }] : [];
      const p = previewAction(this.state, hero, d.id, target);
      this.drawArea(p.area, d.color ?? 0xff8a30);
      const lines: TipLine[] = [{ text: d.name, tone: 'title' }, ...p.lines.map((t) => ({ text: t, tone: 'dim' as const }))];
      for (const t of p.targets) {
        lines.push({ text: `${t.unit.name}${t.ally ? ' (allié !)' : ''}`, tone: t.ally && !d.heal && d.special !== 'bless' && d.special !== 'potion' && d.special !== 'mageArmor' ? 'bad' : 'gold' });
        for (const l of t.lines) lines.push(l);
      }
      if (p.area.length && !p.targets.length) lines.push({ text: 'Personne dans la zone.', tone: 'dim' });
      return lines;
    }
    if (unit && areHostile(hero, unit) && isUp(unit)) return this.attackPreviewTip(hero, unit, 'attack');
    if (unit) return this.unitTip(unit);
    return this.moveTip(cell);
  }

  private moveTip(cell: Pos): TipLine[] {
    const hero = activeUnit(this.state);
    const node = this.reach.get(posKey(cell));
    if (!node || !node.canStop || node.cost === 0) return [];
    const path = pathTo(this.reach, cell) ?? [];
    const threats = opportunityThreats(this.state, hero, path);
    this.drawPath(path, threats.length > 0);
    const lines: TipLine[] = [`Se déplacer : ${node.cost} case${node.cost > 1 ? 's' : ''} (reste ${hero.movementLeft - node.cost})`];
    if (threats.length) lines.push({ text: `Attaque d’opportunité de ${threats.map((t) => t.name).join(', ')} !`, tone: 'bad' });
    return lines;
  }

  private unitTip(u: Unit): TipLine[] {
    const lines: TipLine[] = [{ text: u.name, tone: 'title' }, { text: u.title, tone: 'dim' }, `PV ${Math.max(0, u.hp)}/${u.maxHp}${u.tempHp ? ` (+${u.tempHp})` : ''} · CA ${armorClassOf(u)}`];
    if (u.weapons.length) lines.push(u.weapons.map((w) => `${w.name} ${w.damageDice}`).join(' · '));
    for (const c of u.conditions) lines.push({ text: `${CONDITION_LABELS[c.id].label} : ${CONDITION_LABELS[c.id].text}`, tone: CONDITION_LABELS[c.id].tone === 'good' ? 'good' : 'bad' });
    if (u.resistances.length) lines.push({ text: `Résistance : ${u.resistances.join(', ')}`, tone: 'dim' });
    if (u.vulnerabilities.length) lines.push({ text: `Vulnérable : ${u.vulnerabilities.join(', ')}`, tone: 'good' });
    if (u.immunities.length) lines.push({ text: `Immunité : ${u.immunities.join(', ')}`, tone: 'dim' });
    if (isDown(u)) lines.push({ text: `À terre — ${u.deathSaves.success} réussite(s), ${u.deathSaves.fail} échec(s)`, tone: 'bad' });
    return lines;
  }

  /** Case d'où attaquer `target` au corps à corps (ou à distance) en se déplaçant le moins possible. */
  private approachCell(hero: Unit, target: Unit): { pos: Pos; threats: Unit[] } | null {
    if (weaponFor(this.state, hero, target)) return { pos: hero.pos, threats: [] };
    let best: { pos: Pos; cost: number; threats: Unit[] } | null = null;
    for (const node of this.reach.values()) {
      if (!node.canStop || !weaponFor(this.state, hero, target, node.pos)) continue;
      const threats = opportunityThreats(this.state, hero, pathTo(this.reach, node.pos) ?? []);
      const cost = node.cost + threats.length * 100;
      if (!best || cost < best.cost) best = { pos: node.pos, cost, threats };
    }
    return best;
  }

  private attackPreviewTip(hero: Unit, target: Unit, actionId: string): TipLine[] {
    const lines = this.unitTip(target);
    const check = canUse(this.state, hero, actionId);
    if (!check.ok) return [...lines, { text: check.reason ?? '', tone: 'dim' }];
    const approach = this.approachCell(hero, target);
    if (!approach) return [...lines, { text: 'Hors de portée.', tone: 'dim' }];
    if (!samePos(approach.pos, hero.pos)) this.drawPath(pathTo(this.reach, approach.pos) ?? [], approach.threats.length > 0);
    const p = previewAction(this.state, hero, actionId, { unitId: target.id }, approach.pos);
    const t = p.targets[0];
    if (!t) return lines;
    lines.push({ text: ACTIONS[actionId].name, tone: 'gold' }, ...t.lines);
    if (!samePos(approach.pos, hero.pos)) lines.push({ text: 'Déplacement automatique avant l’attaque.', tone: 'dim' });
    if (approach.threats.length) lines.push({ text: `Attaque d’opportunité de ${approach.threats.map((u) => u.name).join(', ')} !`, tone: 'bad' });
    return lines;
  }

  private drawPath(path: Pos[], danger: boolean): void {
    const g = this.pathLayer;
    g.clear();
    if (!path.length) return;
    const color = danger ? 0xff5a40 : 0xf0cf72;
    const hero = activeUnit(this.state);
    let prev = this.cellCenter(hero.pos);
    for (const p of path) {
      const c = this.cellCenter(p);
      g.lineStyle(4 * this.k, color, 0.75).lineBetween(prev.x, prev.y, c.x, c.y);
      prev = c;
    }
    g.fillStyle(color, 0.9).fillCircle(prev.x, prev.y, 6 * this.k);
  }

  private drawArea(cells: Pos[], color: number): void {
    const g = this.areaLayer;
    g.clear();
    for (const c of cells) {
      const o = this.cellOrigin(c);
      g.fillStyle(color, 0.3).fillRect(o.x, o.y, this.cell, this.cell);
      g.lineStyle(1, color, 0.6).strokeRect(o.x + 0.5, o.y + 0.5, this.cell - 1, this.cell - 1);
    }
  }

  // ================================================================ clics

  private async onClick(pointer: Phaser.Input.Pointer): Promise<void> {
    const cell = this.pointerToCell(pointer);
    if (!cell) return;
    const unit = unitAt(this.state, cell);
    if (!this.canPlay()) {
      if (unit) this.inspectUnit(unit.id);
      return;
    }
    // Au doigt : un premier toucher montre l'aperçu, un second confirme.
    if (pointer.wasTouch) {
      const key = `${posKey(cell)}|${this.selected ?? ''}`;
      if (this.pendingTap !== key) {
        this.pendingTap = key;
        this.onHover(pointer);
        return;
      }
      this.pendingTap = null;
      hideTip();
    }
    const hero = activeUnit(this.state);
    if (this.selected) {
      const d = ACTIONS[this.selected];
      const weapon = d.special === 'attack' || d.special === 'maneuver' || d.special === 'warPriest';
      if (weapon && unit && areHostile(hero, unit)) {
        await this.attackWithApproach(hero, unit, d.id);
        return;
      }
      if (weapon && !unit) {
        await this.moveTo(cell);
        return;
      }
      const target: ActionTarget = d.target === 'point' ? { pos: cell } : { unitId: unit?.id };
      if (!isValidTarget(this.state, hero, d.id, target)) {
        this.B.hud.hint('Cible invalide.');
        return;
      }
      const id = d.id;
      await this.act(async () => {
        const out = performAction(this.state, hero.id, id, target, this.B.rng);
        if (out) await this.playOutcome(out);
      });
      return;
    }
    if (unit && areHostile(hero, unit) && isUp(unit)) {
      await this.attackWithApproach(hero, unit, 'attack');
      return;
    }
    if (unit) {
      this.inspectUnit(unit.id);
      return;
    }
    await this.moveTo(cell);
  }

  private async moveTo(cell: Pos): Promise<void> {
    const node = this.reach.get(posKey(cell));
    if (!node || !node.canStop || node.cost === 0) return;
    const hero = activeUnit(this.state);
    await this.act(async () => {
      const events = moveUnit(this.state, hero.id, cell, this.B.rng);
      if (events) await this.playMoveEvents(hero, events);
    });
  }

  private async attackWithApproach(hero: Unit, target: Unit, actionId: string): Promise<void> {
    if (!canUse(this.state, hero, actionId).ok) {
      this.B.hud.hint(canUse(this.state, hero, actionId).reason ?? null);
      return;
    }
    const approach = this.approachCell(hero, target);
    if (!approach) {
      this.B.hud.hint('Cible hors de portée.');
      return;
    }
    await this.act(async () => {
      if (!samePos(approach.pos, hero.pos)) {
        const events = moveUnit(this.state, hero.id, approach.pos, this.B.rng);
        if (events) await this.playMoveEvents(hero, events);
        if (!isUp(hero) || !isUp(target) || this.state.status !== 'ongoing') return;
      }
      const out = performAction(this.state, hero.id, actionId, { unitId: target.id }, this.B.rng);
      if (out) await this.playOutcome(out);
    });
  }

  // ================================================================ animations

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => this.time.delayedCall(ms, resolve));
  }

  private tweenTo(target: object, props: Record<string, unknown>, duration: number, ease = 'Sine.easeInOut'): Promise<void> {
    return new Promise((resolve) => this.tweens.add({ targets: target, ...props, duration, ease, onComplete: () => resolve() }));
  }

  private async playMoveEvents(unit: Unit, events: MoveEvent[]): Promise<void> {
    this.highlight.clear();
    this.pathLayer.clear();
    this.activeRing.clear();
    const view = this.views.get(unit.id)!;
    for (const ev of events) {
      if (ev.type === 'step') {
        const c = this.cellCenter(ev.pos);
        view.container.setDepth(10 + c.y / 10000);
        await Promise.all([
          this.tweenTo(view.container, { x: c.x, y: c.y }, STEP_MS, 'Linear'),
          this.tweenTo(view.token, { y: -8 * this.k }, STEP_MS / 2).then(() => this.tweenTo(view.token, { y: -2 * this.k }, STEP_MS / 2)),
        ]);
      } else {
        await this.playOutcome(ev.outcome);
      }
    }
  }

  private async playTurnEvents(events: TurnEvent[]): Promise<void> {
    for (const ev of events) {
      if (ev.type === 'aura') await this.playOutcome(ev.outcome);
      else if (ev.type === 'deathSave') {
        const u = getUnit(this.state, ev.unitId);
        const c = this.cellCenter(u.pos);
        const text = { success: `Contre la mort : ${ev.natural} ✓`, fail: `Contre la mort : ${ev.natural} ✗`, revive: '20 ! Se relève', stable: 'Stabilisé', dead: 'Mort…' }[ev.result];
        this.floatingText(c, text, ev.result === 'fail' || ev.result === 'dead' ? '#f08070' : '#b0e8a0', 18);
        if (ev.result === 'dead') await this.animateDeath(u);
        this.refresh();
        await this.wait(700);
      } else {
        const u = getUnit(this.state, ev.unitId);
        this.floatingText(this.cellCenter(u.pos), ev.text, '#e8dcc0', 16);
        await this.wait(450);
      }
    }
  }

  private viewCenter(id: string): { x: number; y: number } {
    const v = this.views.get(id);
    if (v) return { x: v.container.x, y: v.container.y };
    return this.cellCenter(getUnit(this.state, id).pos);
  }

  /** Anime le résultat d'une action : déplacement d'élan, projectile, zone, chiffres. */
  private async playOutcome(o: ActionOutcome): Promise<void> {
    const actor = getUnit(this.state, o.actorId);
    const view = this.views.get(actor.id);
    const from = view ? { x: view.container.x, y: view.container.y } : this.cellCenter(o.origin);
    const d = ACTIONS[o.actionId];
    const color = o.color ?? d?.color ?? 0xffffff;
    if (o.opportunity && o.targetPos) this.floatingText({ x: this.cellCenter(o.targetPos).x, y: this.cellCenter(o.targetPos).y + 34 * this.k }, 'Attaque d’opportunité !', '#f08070', 15);
    else if (d && o.actionId !== 'attack' && (d.spellLevel !== undefined || d.resource || d.special === 'hide' || d.special === 'dodge' || d.special === 'potion' || d.special === 'dash' || d.special === 'disengage')) {
      this.floatingText({ x: from.x, y: from.y - 30 * this.k }, d.name, d.spellLevel !== undefined ? '#d8b8ff' : '#f0dca0', 16);
    }

    const targets = o.results.map((r) => ({ r, pos: this.viewCenter(r.targetId) }));
    switch (o.fx) {
      case 'slash': {
        const to = targets[0]?.pos ?? from;
        if (view) {
          await this.tweenTo(view.container, { x: from.x + (to.x - from.x) * 0.35, y: from.y + (to.y - from.y) * 0.35 }, 110, 'Quad.easeIn');
          const angle = Phaser.Math.Angle.Between(from.x, from.y, to.x, to.y);
          const slash = this.add.image(to.x, to.y - 4, 'slash').setRotation(angle + Math.PI / 2).setDepth(600).setScale(0.6 * this.k).setAlpha(0.95);
          slash.setTint(targets[0]?.r.critical ? 0xffd860 : 0xffffff);
          this.tweens.add({ targets: slash, scale: 1.1 * this.k, alpha: 0, duration: 260, onComplete: () => slash.destroy() });
          void this.tweenTo(view.container, from, 160);
        }
        break;
      }
      case 'arrow': {
        const to = targets[0]?.pos ?? from;
        const angle = Phaser.Math.Angle.Between(from.x, from.y, to.x, to.y);
        const arrow = this.add.image(from.x, from.y, 'arrow').setRotation(angle).setDepth(600).setScale(this.k);
        const hit = targets[0]?.r.hit;
        const end = hit ? to : { x: to.x + Math.cos(angle + 0.25) * 30 * this.k, y: to.y + Math.sin(angle + 0.25) * 30 * this.k };
        await this.tweenTo(arrow, { x: end.x, y: end.y }, Math.max(160, Phaser.Math.Distance.Between(from.x, from.y, to.x, to.y) * 0.9 / this.k), 'Linear');
        if (hit) arrow.destroy();
        else this.tweens.add({ targets: arrow, alpha: 0, delay: 300, duration: 300, onComplete: () => arrow.destroy() });
        break;
      }
      case 'bolt': {
        const ends = targets.length ? [...new Map(targets.map((t) => [t.r.targetId, t.pos])).values()] : [];
        const shots = Math.max(1, Math.min(4, o.results.length || 1));
        for (let i = 0; i < shots; i++) {
          const to = ends[i % Math.max(1, ends.length)] ?? from;
          const orb = this.add.image(from.x, from.y - 8 * this.k, 'glow').setTint(color).setBlendMode(Phaser.BlendModes.ADD).setDepth(600).setScale(0.35 * this.k);
          this.add.particles(0, 0, 'spark', { follow: orb, lifespan: 260, scale: { start: 0.7 * this.k, end: 0 }, tint: color, frequency: 18, blendMode: 'ADD' }).setDepth(599);
          await this.tweenTo(orb, { x: to.x, y: to.y }, 220 + Phaser.Math.Distance.Between(from.x, from.y, to.x, to.y) * 0.5 / this.k, 'Quad.easeIn');
          orb.destroy();
          this.burst(to, color, 16);
        }
        break;
      }
      case 'burst': {
        const cells = o.area ?? [];
        const flashes = cells.map((c) => {
          const p = this.cellOrigin(c);
          return this.add.rectangle(p.x, p.y, this.cell, this.cell, color, 0.55).setOrigin(0).setDepth(590).setBlendMode(Phaser.BlendModes.ADD);
        });
        const center = o.targetPos ? this.cellCenter(o.targetPos) : from;
        this.burst(center, color, 40);
        if (cells.length > 12) this.cameras.main.shake(260, 0.01);
        this.tweens.add({ targets: flashes, alpha: 0, duration: 700, onComplete: () => flashes.forEach((f) => f.destroy()) });
        await this.wait(260);
        break;
      }
      case 'heal':
        for (const t of targets) this.sparkle(t.pos, [0x9be07a, 0xe8ffd0]);
        await this.wait(200);
        break;
      case 'buff':
      case 'debuff':
        for (const t of targets.length ? targets : [{ pos: from }]) {
          const ring = this.add.circle(t.pos.x, t.pos.y, this.cell * 0.3, color, 0).setStrokeStyle(3 * this.k, color, 0.9).setDepth(600);
          this.tweens.add({ targets: ring, radius: this.cell * 0.7, alpha: 0, duration: 600, onComplete: () => ring.destroy() });
        }
        await this.wait(250);
        break;
    }

    for (const { r, pos } of targets) this.showResult(r, pos, o);
    this.refresh();
    const deaths = targets.filter((t) => t.r.killed);
    await Promise.all(deaths.map((t) => this.animateDeath(getUnit(this.state, t.r.targetId))));
    await this.wait(targets.length ? 560 : 250);
  }

  private showResult(r: HitResult, at: { x: number; y: number }, o: ActionOutcome): void {
    const unit = getUnit(this.state, r.targetId);
    const view = this.views.get(unit.id);
    if (r.note && !r.damage) this.floatingText({ x: at.x, y: at.y - 22 * this.k }, r.note, '#9fc7ff', 18);
    if (r.healed !== undefined) {
      this.floatingText(at, `+${r.healed} PV`, '#9be07a', 24);
      return;
    }
    if (r.kind === 'attack' && !r.hit) {
      this.floatingText(at, 'Raté', '#bfb49c', 20);
      if (view) this.tweens.add({ targets: view.container, x: at.x + 8 * this.k, duration: 90, yoyo: true });
      return;
    }
    if (r.kind === 'save' && r.saved && !r.damage) {
      this.floatingText(at, 'Résiste', '#bfb49c', 18);
      return;
    }
    if (r.damage !== undefined && r.damage > 0) {
      if (view) {
        view.token.setTintFill(0xffffff);
        this.time.delayedCall(90, () => view.token.clearTint());
        const angle = Phaser.Math.Angle.Between(o.origin.x, o.origin.y, unit.pos.x, unit.pos.y);
        this.tweens.add({ targets: view.container, x: at.x + Math.cos(angle) * 6 * this.k, duration: 60, yoyo: true, repeat: 1 });
      }
      this.burst(at, r.critical ? 0xffd860 : 0xb02020, r.critical ? 26 : 12);
      if (r.critical) {
        this.cameras.main.shake(260, 0.012);
        this.floatingText({ x: at.x, y: at.y - 30 * this.k }, 'CRITIQUE !', '#ffd860', 18);
      } else if (unit.faction === 'heroes') this.cameras.main.shake(120, 0.004);
      this.floatingText(at, `−${r.damage}`, r.critical ? '#ffd860' : '#ff6a50', 28);
    } else if (r.damage === 0 && r.kind !== 'effect') this.floatingText(at, '0', '#bfb49c', 20);
    if (r.condition && CONDITION_LABELS[r.condition]) this.floatingText({ x: at.x, y: at.y + 26 * this.k }, CONDITION_LABELS[r.condition].label, CONDITION_LABELS[r.condition].tone === 'good' ? '#b0e8a0' : '#f0c070', 16);
    if (r.downed) this.floatingText({ x: at.x, y: at.y + 26 * this.k }, 'À terre !', '#f08070', 18);
  }

  private async animateDeath(unit: Unit): Promise<void> {
    const view = this.views.get(unit.id);
    if (!view || !view.container.visible) return;
    this.tweens.killTweensOf(view.token);
    view.token.setTint(0x6a6058);
    await Promise.all([
      this.tweenTo(view.token, { angle: 80, alpha: 0, scaleX: view.baseScale * 0.8, scaleY: view.baseScale * 0.8 }, 600, 'Back.easeIn'),
      this.tweenTo(view.shadow, { alpha: 0 }, 600),
      this.tweenTo(view.hpBar, { alpha: 0 }, 300),
    ]);
    view.container.setVisible(false);
  }

  private sparkle(at: { x: number; y: number }, tint: number[]): void {
    const e = this.add.particles(at.x, at.y + 10 * this.k, 'spark', {
      speedY: { min: -70 * this.k, max: -30 * this.k }, speedX: { min: -25 * this.k, max: 25 * this.k }, lifespan: 900,
      scale: { start: this.k, end: 0 }, tint, quantity: 2, frequency: 30, duration: 500, blendMode: 'ADD',
    }).setDepth(600);
    this.time.delayedCall(1500, () => e.destroy());
  }

  private burst(at: { x: number; y: number }, color: number, quantity: number): void {
    const emitter = this.add.particles(at.x, at.y, 'spark', {
      speed: { min: 40 * this.k, max: 160 * this.k }, lifespan: 450, scale: { start: 0.9 * this.k, end: 0 }, tint: color, emitting: false,
    }).setDepth(600);
    emitter.explode(quantity);
    this.time.delayedCall(700, () => emitter.destroy());
  }

  private floatingText(at: { x: number; y: number }, text: string, color: string, size = 20): void {
    const t = this.add
      .text(at.x, at.y - 18 * this.k, text, { fontFamily: 'Cinzel, serif', fontStyle: 'bold', fontSize: `${Math.round(size * this.k)}px`, color, stroke: '#000000', strokeThickness: Math.max(3, 5 * this.k) })
      .setOrigin(0.5)
      .setDepth(990)
      .setScale(0.6);
    // Reste dans le plateau.
    t.x = Phaser.Math.Clamp(t.x, t.width / 2 + 4, this.scale.width - t.width / 2 - 4);
    this.tweens.add({ targets: t, scale: 1, duration: 140, ease: 'Back.easeOut' });
    this.tweens.add({ targets: t, y: at.y - 62 * this.k, alpha: 0, delay: 600, duration: 900, onComplete: () => t.destroy() });
  }
}

function hasHidden(u: Unit): boolean {
  return u.conditions.some((c) => c.id === 'hidden');
}
