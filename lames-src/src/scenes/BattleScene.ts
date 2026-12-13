import Phaser from 'phaser';
import { PROTOTYPE_ENCOUNTER } from '../data/encounters';
import { attackBonus, estimateDamage, hitChance } from '../rules/attack';
import { planMeleeTurn } from '../rules/ai';
import {
  activeUnit,
  canAttack,
  createCombat,
  endTurn,
  getUnit,
  isAlive,
  moveUnit,
  performAttack,
  reachableFor,
  unitAt,
  type CombatState,
  type Unit,
} from '../rules/combat';
import { defaultRng, type Rng } from '../rules/dice';
import { formatModifier } from '../rules/abilities';
import { gridDistance, pathTo, type Pos, type ReachNode } from '../rules/grid';
import { Button } from '../ui/Button';
import { CombatLog } from '../ui/CombatLog';
import { Tooltip } from '../ui/Tooltip';
import { THEME } from '../ui/theme';

export const GAME_WIDTH = 1200;
export const GAME_HEIGHT = 760;

const CELL = 52;
const GRID_X = 24;
const GRID_Y = 70;
const PANEL_X = 880;
const PANEL_W = 296;
const STEP_MS = 110;

interface UnitView {
  container: Phaser.GameObjects.Container;
  hpBar: Phaser.GameObjects.Rectangle;
}

export class BattleScene extends Phaser.Scene {
  private state!: CombatState;
  private rng: Rng = defaultRng;
  private views = new Map<string, UnitView>();
  private highlight!: Phaser.GameObjects.Graphics;
  private pathLayer!: Phaser.GameObjects.Graphics;
  private activeRing!: Phaser.GameObjects.Arc;
  private tooltip!: Tooltip;
  private log!: CombatLog;
  private endTurnButton!: Button;
  private turnText!: Phaser.GameObjects.Text;
  private heroText!: Phaser.GameObjects.Text;
  /** Vrai pendant une animation ou le tour des ennemis : le joueur ne peut rien faire. */
  private busy = false;
  private reach: Map<string, ReachNode> = new Map();

  constructor() {
    super('battle');
  }

  create(): void {
    this.state = createCombat(PROTOTYPE_ENCOUNTER);
    // Débogage : l'état du combat est consultable dans la console en mode développement.
    if (import.meta.env.DEV) (window as unknown as { combat: CombatState }).combat = this.state;
    this.views.clear();
    this.busy = false;
    this.cameras.main.setBackgroundColor(THEME.background);

    this.add.text(GRID_X, 18, 'Les Lames de la Marche', {
      fontFamily: THEME.titleFont,
      fontSize: '28px',
      color: THEME.gold,
    });
    this.add.text(GRID_X + 330, 28, `— ${PROTOTYPE_ENCOUNTER.title}`, {
      fontFamily: THEME.titleFont,
      fontSize: '17px',
      color: THEME.textDim,
      fontStyle: 'italic',
    });

    this.drawMap();
    this.highlight = this.add.graphics();
    this.pathLayer = this.add.graphics();
    this.activeRing = this.add.circle(0, 0, CELL * 0.44).setStrokeStyle(3, 0xe8c66a).setFillStyle();
    this.tweens.add({ targets: this.activeRing, alpha: 0.35, duration: 700, yoyo: true, repeat: -1 });
    for (const unit of this.state.units) this.createUnitView(unit);

    this.buildPanel();
    this.tooltip = new Tooltip(this);

    this.add.text(
      GRID_X,
      GRID_Y + this.state.map.height * CELL + 14,
      'Clic sur une case bleue : se déplacer  ·  Clic sur un gobelin : attaquer (le guerrier s’approche si besoin)  ·  Espace : fin du tour',
      { fontFamily: THEME.bodyFont, fontSize: '13px', color: THEME.textDim },
    );

    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.onHover(p));
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.onClick(p));
    this.input.keyboard?.on('keydown-SPACE', () => this.onEndTurn());
    this.input.keyboard?.on('keydown-ENTER', () => this.onEndTurn());

    this.refresh();
  }

  // ---------------------------------------------------------------- rendu

  private cellCenter(p: Pos): { x: number; y: number } {
    return { x: GRID_X + p.x * CELL + CELL / 2, y: GRID_Y + p.y * CELL + CELL / 2 };
  }

  private pointerToCell(p: Phaser.Input.Pointer): Pos | null {
    const x = Math.floor((p.worldX - GRID_X) / CELL);
    const y = Math.floor((p.worldY - GRID_Y) / CELL);
    if (x < 0 || y < 0 || x >= this.state.map.width || y >= this.state.map.height) return null;
    return { x, y };
  }

  private drawMap(): void {
    const g = this.add.graphics();
    const { map } = this.state;
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const px = GRID_X + x * CELL;
        const py = GRID_Y + y * CELL;
        if (map.tiles[y][x] === 'wall') {
          g.fillStyle(THEME.wall).fillRect(px, py, CELL, CELL);
          g.fillStyle(THEME.wallEdge).fillRect(px, py + CELL - 6, CELL, 6);
        } else {
          g.fillStyle((x + y) % 2 === 0 ? THEME.floor : 0x37302a).fillRect(px, py, CELL, CELL);
          g.lineStyle(1, THEME.gridLine).strokeRect(px, py, CELL, CELL);
        }
      }
    }
  }

  private createUnitView(unit: Unit): void {
    const { x, y } = this.cellCenter(unit.pos);
    const radius = CELL * 0.36;
    const body = this.add.circle(0, 0, radius, unit.color).setStrokeStyle(2, 0x0b0907);
    const glyph = this.add
      .text(0, -2, unit.glyph, { fontFamily: THEME.titleFont, fontSize: '22px', color: '#f5ecd6', fontStyle: 'bold' })
      .setOrigin(0.5);
    const barW = CELL * 0.76;
    const barBg = this.add.rectangle(-barW / 2, radius + 3, barW, 5, 0x1a1010).setOrigin(0, 0.5);
    const hpBar = this.add
      .rectangle(-barW / 2, radius + 3, barW, 5, unit.faction === 'heroes' ? 0x6ac04f : 0xd04f4f)
      .setOrigin(0, 0.5);
    const container = this.add.container(x, y, [body, glyph, barBg, hpBar]).setDepth(10);
    this.views.set(unit.id, { container, hpBar });
  }

  private buildPanel(): void {
    const hero = this.hero();
    this.add.rectangle(PANEL_X, GRID_Y, PANEL_W, 150, THEME.parchment).setOrigin(0).setStrokeStyle(2, 0x6b5536);
    this.add.text(PANEL_X + 14, GRID_Y + 10, `${hero.name} — Guerrière`, {
      fontFamily: THEME.titleFont,
      fontSize: '19px',
      color: THEME.ink,
      fontStyle: 'bold',
    });
    this.heroText = this.add.text(PANEL_X + 14, GRID_Y + 40, '', {
      fontFamily: THEME.bodyFont,
      fontSize: '14px',
      color: THEME.ink,
      lineSpacing: 4,
    });
    this.turnText = this.add.text(PANEL_X, GRID_Y + 162, '', {
      fontFamily: THEME.titleFont,
      fontSize: '17px',
      color: THEME.gold,
    });
    this.log = new CombatLog(this, PANEL_X, GRID_Y + 196, PANEL_W, 370);
    this.endTurnButton = new Button(this, PANEL_X + PANEL_W / 2, GRID_Y + 600, 'Fin du tour', PANEL_W, () =>
      this.onEndTurn(),
    );
  }

  private hero(): Unit {
    return this.state.units.find((u) => u.faction === 'heroes')!;
  }

  private isPlayerTurn(): boolean {
    return this.state.status === 'ongoing' && activeUnit(this.state).faction === 'heroes';
  }

  /** Met à jour tout l'affichage à partir de l'état des règles. */
  private refresh(): void {
    const hero = this.hero();
    const atk = estimateDamage(hero);
    this.heroText.setText([
      `PV : ${hero.hp} / ${hero.maxHp}      CA : ${hero.armorClass}`,
      `${hero.weapon.name} : ${formatModifier(attackBonus(hero))} au toucher, ${atk.min}–${atk.max} dégâts`,
      `Déplacement : ${hero.movementLeft} / ${hero.speed} cases`,
      `Action : ${hero.hasAction ? 'disponible' : 'utilisée'}`,
    ]);
    const active = activeUnit(this.state);
    this.turnText.setText(
      this.state.status !== 'ongoing'
        ? ''
        : `Round ${this.state.round} — ${this.isPlayerTurn() ? 'à vous de jouer' : `tour de ${active.name}`}`,
    );
    this.log.update(this.state.log);

    for (const unit of this.state.units) {
      const view = this.views.get(unit.id);
      if (!view) continue;
      view.hpBar.width = (CELL * 0.76 * unit.hp) / unit.maxHp;
      if (!isAlive(unit) && view.container.alpha === 1) {
        this.tweens.add({ targets: view.container, alpha: 0, scale: 0.6, duration: 400 });
      }
    }

    if (this.state.status === 'ongoing' && isAlive(active)) {
      const c = this.cellCenter(active.pos);
      this.activeRing.setPosition(c.x, c.y).setVisible(true);
    } else {
      this.activeRing.setVisible(false);
    }

    this.endTurnButton.setEnabled(this.isPlayerTurn() && !this.busy);
    this.drawHighlights();
  }

  private drawHighlights(): void {
    this.highlight.clear();
    this.pathLayer.clear();
    this.reach = new Map();
    if (!this.isPlayerTurn() || this.busy) return;
    const hero = activeUnit(this.state);
    this.reach = reachableFor(this.state, hero);
    for (const node of this.reach.values()) {
      if (node.cost === 0 || !node.canStop) continue;
      const px = GRID_X + node.pos.x * CELL;
      const py = GRID_Y + node.pos.y * CELL;
      this.highlight.fillStyle(THEME.reachable, 0.22).fillRect(px + 1, py + 1, CELL - 2, CELL - 2);
    }
    for (const enemy of this.state.units) {
      if (canAttack(this.state, hero, enemy)) {
        const px = GRID_X + enemy.pos.x * CELL;
        const py = GRID_Y + enemy.pos.y * CELL;
        this.highlight.lineStyle(3, THEME.attackable, 0.9).strokeRect(px + 2, py + 2, CELL - 4, CELL - 4);
      }
    }
  }

  private drawPath(path: Pos[]): void {
    this.pathLayer.clear();
    const hero = activeUnit(this.state);
    const points = [hero.pos, ...path].map((p) => this.cellCenter(p));
    this.pathLayer.lineStyle(4, THEME.path, 0.8);
    this.pathLayer.beginPath();
    this.pathLayer.moveTo(points[0].x, points[0].y);
    for (const pt of points.slice(1)) this.pathLayer.lineTo(pt.x, pt.y);
    this.pathLayer.strokePath();
    const last = points[points.length - 1];
    this.pathLayer.fillStyle(THEME.path, 0.9).fillCircle(last.x, last.y, 6);
  }

  // ------------------------------------------------------------ interaction

  /** Case libre la plus proche (en déplacement) d'où l'on peut frapper `target`. */
  private approachCell(hero: Unit, target: Unit): Pos | null {
    let best: ReachNode | null = null;
    for (const node of this.reach.values()) {
      if (!node.canStop || gridDistance(node.pos, target.pos) > hero.weapon.reach) continue;
      if (!best || node.cost < best.cost) best = node;
    }
    return best ? best.pos : null;
  }

  private onHover(pointer: Phaser.Input.Pointer): void {
    const cell = this.pointerToCell(pointer);
    this.pathLayer.clear();
    if (!cell || !this.isPlayerTurn() || this.busy) {
      this.tooltip.hide();
      return;
    }
    const hero = activeUnit(this.state);
    const target = unitAt(this.state, cell);
    if (target && target.faction !== hero.faction) {
      const chance = Math.round(hitChance(hero, target) * 100);
      const dmg = estimateDamage(hero);
      const lines = [
        `${target.name} — PV ${target.hp}/${target.maxHp}, CA ${target.armorClass}`,
        `Chance de toucher : ${chance} %`,
        `Dégâts : ${dmg.min}–${dmg.max} ${hero.weapon.damageType}`,
      ];
      if (!hero.hasAction) {
        lines.push('Action déjà utilisée ce tour-ci.');
      } else if (!canAttack(this.state, hero, target)) {
        const approach = this.approachCell(hero, target);
        if (approach) {
          this.drawPath(pathTo(this.reach, approach) ?? []);
          lines.push('Clic : s’approcher puis attaquer.');
        } else {
          lines.push('Hors de portée ce tour-ci.');
        }
      }
      this.tooltip.show(pointer.x, pointer.y, lines);
      return;
    }
    if (target) {
      this.tooltip.show(pointer.x, pointer.y, [`${target.name} — PV ${target.hp}/${target.maxHp}, CA ${target.armorClass}`]);
      return;
    }
    this.tooltip.hide();
    const path = pathTo(this.reach, cell);
    if (path && path.length > 0) this.drawPath(path);
  }

  private async onClick(pointer: Phaser.Input.Pointer): Promise<void> {
    const cell = this.pointerToCell(pointer);
    if (!cell || !this.isPlayerTurn() || this.busy) return;
    const hero = activeUnit(this.state);
    const target = unitAt(this.state, cell);

    if (target && target.faction !== hero.faction) {
      if (!hero.hasAction) return;
      this.busy = true;
      this.tooltip.hide();
      if (!canAttack(this.state, hero, target)) {
        const approach = this.approachCell(hero, target);
        if (!approach) {
          this.busy = false;
          return;
        }
        await this.animateMove(hero, approach);
      }
      await this.animateAttack(hero, target);
      this.busy = false;
      this.refresh();
      this.checkEnd();
      return;
    }

    if (!target) {
      const path = pathTo(this.reach, cell);
      if (!path || path.length === 0) return;
      this.busy = true;
      this.tooltip.hide();
      await this.animateMove(hero, cell);
      this.busy = false;
      this.refresh();
    }
  }

  private async onEndTurn(): Promise<void> {
    if (!this.isPlayerTurn() || this.busy) return;
    this.busy = true;
    this.tooltip.hide();
    endTurn(this.state);
    this.refresh();
    await this.runEnemyTurns();
    this.busy = false;
    this.refresh();
    this.checkEnd();
  }

  private async runEnemyTurns(): Promise<void> {
    while (this.state.status === 'ongoing' && activeUnit(this.state).faction === 'enemies') {
      const enemy = activeUnit(this.state);
      await this.wait(350);
      const plan = planMeleeTurn(this.state, enemy);
      if (plan.moveTo) await this.animateMove(enemy, plan.moveTo);
      if (plan.attackTargetId) {
        await this.wait(150);
        await this.animateAttack(enemy, getUnit(this.state, plan.attackTargetId));
      }
      if (this.state.status !== 'ongoing') return;
      endTurn(this.state);
      this.refresh();
    }
  }

  // -------------------------------------------------------------- animations

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => this.time.delayedCall(ms, resolve));
  }

  private tweenTo(target: Phaser.GameObjects.GameObject, props: Record<string, number>, duration: number): Promise<void> {
    return new Promise((resolve) => this.tweens.add({ targets: target, ...props, duration, onComplete: () => resolve() }));
  }

  private async animateMove(unit: Unit, dest: Pos): Promise<void> {
    const path = moveUnit(this.state, unit.id, dest);
    if (!path) return;
    this.highlight.clear();
    this.pathLayer.clear();
    this.activeRing.setVisible(false);
    const view = this.views.get(unit.id)!;
    for (const step of path) {
      const c = this.cellCenter(step);
      await this.tweenTo(view.container, { x: c.x, y: c.y }, STEP_MS);
    }
    this.refresh();
  }

  private async animateAttack(attacker: Unit, target: Unit): Promise<void> {
    const result = performAttack(this.state, attacker.id, target.id, this.rng);
    if (!result) return;
    const view = this.views.get(attacker.id)!;
    const from = { x: view.container.x, y: view.container.y };
    const to = this.cellCenter(target.pos);
    // Petit élan vers la cible.
    await this.tweenTo(view.container, { x: from.x + (to.x - from.x) * 0.3, y: from.y + (to.y - from.y) * 0.3 }, 90);
    this.floatingText(
      to,
      result.hit ? `${result.critical ? 'Critique ! ' : ''}−${result.damage}` : 'Raté',
      result.hit ? (result.critical ? THEME.gold : THEME.red) : THEME.textDim,
    );
    if (result.hit) {
      const targetView = this.views.get(target.id)!;
      this.tweens.add({ targets: targetView.container, x: targetView.container.x + 4, duration: 50, yoyo: true, repeat: 2 });
    }
    await this.tweenTo(view.container, from, 120);
    this.refresh();
    await this.wait(250);
  }

  private floatingText(at: { x: number; y: number }, text: string, color: string): void {
    const t = this.add
      .text(at.x, at.y - 20, text, {
        fontFamily: THEME.titleFont,
        fontSize: '20px',
        color,
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(500);
    this.tweens.add({ targets: t, y: at.y - 56, alpha: 0, duration: 1100, onComplete: () => t.destroy() });
  }

  // -------------------------------------------------------------- fin

  private checkEnd(): void {
    if (this.state.status === 'ongoing') return;
    const victory = this.state.status === 'victory';
    const cx = GRID_X + (this.state.map.width * CELL) / 2;
    const cy = GRID_Y + (this.state.map.height * CELL) / 2;
    this.add.rectangle(cx, cy, this.state.map.width * CELL, this.state.map.height * CELL, 0x000000, 0.55).setDepth(800);
    this.add.rectangle(cx, cy, 420, 200, THEME.parchment).setStrokeStyle(3, 0x6b5536).setDepth(801);
    this.add
      .text(cx, cy - 50, victory ? 'Victoire !' : 'Défaite…', {
        fontFamily: THEME.titleFont,
        fontSize: '40px',
        color: victory ? '#3d6b2a' : '#8a2a1e',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(802);
    this.add
      .text(cx, cy, victory ? `Les gobelins sont vaincus en ${this.state.round} rounds.` : `${this.hero().name} est tombée au combat.`, {
        fontFamily: THEME.bodyFont,
        fontSize: '17px',
        color: THEME.ink,
      })
      .setOrigin(0.5)
      .setDepth(802);
    new Button(this, cx, cy + 55, 'Rejouer', 200, () => this.scene.restart()).setDepth(803);
  }
}
