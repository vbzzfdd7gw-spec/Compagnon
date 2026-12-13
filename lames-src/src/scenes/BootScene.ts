import Phaser from 'phaser';
import { seededRng, type Rng } from '../rules/dice';
import warriorUrl from '../assets/warrior.svg?url';
import goblinUrl from '../assets/goblin.svg?url';
import goblinArcherUrl from '../assets/goblin-archer.svg?url';
import iconAttack from '../assets/icon-attack.svg?url';
import iconDash from '../assets/icon-dash.svg?url';
import iconDisengage from '../assets/icon-disengage.svg?url';
import iconSecondWind from '../assets/icon-secondwind.svg?url';
import iconEndTurn from '../assets/icon-endturn.svg?url';

/** Taille des textures générées ; l'affichage les met à l'échelle de la case. */
export const CELL = 52;
export const FLOOR_VARIANTS = 6;

/** Charge les images et génère les textures du décor (dessinées par programme). */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload(): void {
    const token = { width: 128, height: 128 };
    this.load.svg('token-warrior', warriorUrl, token);
    this.load.svg('token-goblin', goblinUrl, token);
    this.load.svg('token-goblin-archer', goblinArcherUrl, token);
    const icon = { width: 64, height: 64 };
    this.load.svg('icon-attack', iconAttack, icon);
    this.load.svg('icon-dash', iconDash, icon);
    this.load.svg('icon-disengage', iconDisengage, icon);
    this.load.svg('icon-secondwind', iconSecondWind, icon);
    this.load.svg('icon-endturn', iconEndTurn, icon);
  }

  create(): void {
    const rng = seededRng(1234);
    for (let i = 0; i < FLOOR_VARIANTS; i++) this.makeFloor(`floor-${i}`, rng);
    this.makeWall(rng);
    this.makeCrate();
    this.makeRocks(rng);
    this.makeBrambles(rng);
    this.makeTorch();
    this.makeRadial('light', 160, [
      [0, 'rgba(255,190,110,0.55)'],
      [0.4, 'rgba(255,150,70,0.18)'],
      [1, 'rgba(255,120,40,0)'],
    ]);
    this.makeRadial('glow', 64, [
      [0, 'rgba(255,255,255,1)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    this.makeShadow();
    this.makeArrow();
    this.makeSlash();
    this.makeDot('spark', 4, 0xffffff);
    this.makeDot('ember', 3, 0xffb060);
    this.scene.start('battle');
  }

  // ------------------------------------------------------------------ outils

  private graphics(): Phaser.GameObjects.Graphics {
    return this.make.graphics({ x: 0, y: 0 }, false);
  }

  private shade(color: number, amount: number): number {
    const c = Phaser.Display.Color.IntegerToColor(color);
    const f = (v: number) => Phaser.Math.Clamp(Math.round(v + amount), 0, 255);
    return Phaser.Display.Color.GetColor(f(c.red), f(c.green), f(c.blue));
  }

  private jitter(rng: Rng, base: number, spread: number): number {
    return this.shade(base, (rng() - 0.5) * spread);
  }

  // ------------------------------------------------------------------ sol

  /** Dalles de pierre irrégulières, joints sombres, usure et fissures. */
  private makeFloor(key: string, rng: Rng): void {
    const g = this.graphics();
    g.fillStyle(0x221c17).fillRect(0, 0, CELL, CELL);
    // Découpe de la case en 2 à 4 dalles.
    const split = rng() < 0.5;
    const cut = Math.round(CELL * (0.35 + rng() * 0.3));
    const stones: [number, number, number, number][] = split
      ? [[0, 0, cut, CELL], [cut, 0, CELL - cut, CELL]]
      : [[0, 0, CELL, cut], [0, cut, CELL, CELL - cut]];
    if (rng() < 0.5) {
      const [x, y, w, h] = stones.pop()!;
      const c2 = Math.round((split ? h : w) * (0.4 + rng() * 0.2));
      stones.push(split ? [x, y, w, c2] : [x, y, c2, h]);
      stones.push(split ? [x, y + c2, w, h - c2] : [x + c2, y, w - c2, h]);
    }
    for (const [x, y, w, h] of stones) {
      const base = this.jitter(rng, 0x625444, 22);
      g.fillStyle(base).fillRect(x + 1, y + 1, w - 2, h - 2);
      g.fillStyle(this.shade(base, 14), 0.8).fillRect(x + 1, y + 1, w - 2, 2);
      g.fillStyle(this.shade(base, -16), 0.8).fillRect(x + 1, y + h - 3, w - 2, 2);
      // Grain de la pierre.
      for (let i = 0; i < 10; i++) {
        g.fillStyle(this.shade(base, (rng() - 0.5) * 30), 0.5);
        g.fillCircle(x + 2 + rng() * (w - 4), y + 2 + rng() * (h - 4), 0.6 + rng() * 1.6);
      }
    }
    if (rng() < 0.35) {
      g.lineStyle(1, 0x1a1511, 0.8);
      let px = rng() * CELL;
      let py = rng() * CELL;
      g.beginPath();
      g.moveTo(px, py);
      for (let i = 0; i < 4; i++) {
        px += (rng() - 0.5) * 16;
        py += (rng() - 0.5) * 16;
        g.lineTo(px, py);
      }
      g.strokePath();
    }
    if (rng() < 0.25) {
      g.fillStyle(0x5c6b3a, 0.35).fillCircle(rng() * CELL, rng() * CELL, 3 + rng() * 4); // mousse
    }
    g.generateTexture(key, CELL, CELL);
    g.destroy();
  }

  /** Mur : dessus en gros blocs sombres et bleutés, bien distinct du sol. */
  private makeWall(rng: Rng): void {
    const g = this.graphics();
    g.fillStyle(0x0c0a09).fillRect(0, 0, CELL, CELL);
    const rows = 2;
    const rh = CELL / rows;
    for (let r = 0; r < rows; r++) {
      const offset = r % 2 === 0 ? 0 : CELL / 4;
      for (let bx = -offset; bx < CELL; bx += CELL / 2) {
        const base = this.jitter(rng, 0x3c3a3e, 16);
        const x = Math.max(0, bx) + 1;
        const w = Math.min(CELL, bx + CELL / 2) - x - 1;
        g.fillStyle(base).fillRect(x, r * rh + 1, w, rh - 2);
        g.fillStyle(this.shade(base, 22), 0.9).fillRect(x, r * rh + 1, w, 2);
        g.fillStyle(this.shade(base, -25), 0.9).fillRect(x, r * rh + rh - 3, w, 2);
      }
    }
    g.generateTexture('wall', CELL, CELL);
    g.destroy();
    // Face avant : bande sombre avec rangée de briques.
    const f = this.graphics();
    f.fillStyle(0x16131a).fillRect(0, 0, CELL, 12);
    for (let bx = 0; bx < CELL; bx += 13) f.fillStyle(this.jitter(rng, 0x26222a, 10)).fillRect(bx + 1, 2, 11, 8);
    f.fillStyle(0x000000, 0.5).fillRect(0, 10, CELL, 2);
    f.generateTexture('wall-face', CELL, 12);
    f.destroy();
  }

  private makeCrate(): void {
    const g = this.graphics();
    const m = 7;
    const s = CELL - 2 * m;
    g.fillStyle(0x000000, 0.35).fillRect(m + 4, m + 5, s, s);
    g.fillStyle(0x8a5e32).fillRect(m, m, s, s);
    g.lineStyle(2, 0x4a2e14);
    for (let i = 1; i < 4; i++) g.lineBetween(m, m + (s * i) / 4, m + s, m + (s * i) / 4);
    g.lineStyle(5, 0x6b4422).lineBetween(m + 3, m + 3, m + s - 3, m + s - 3);
    g.lineStyle(4, 0x5a3a1c).strokeRect(m + 2, m + 2, s - 4, s - 4);
    g.lineStyle(2, 0x2a1a0c).strokeRect(m, m, s, s);
    g.fillStyle(0xb08850, 0.7).fillRect(m + 2, m + 2, s - 4, 2);
    g.generateTexture('crate', CELL, CELL);
    g.destroy();
  }

  private makeRocks(rng: Rng): void {
    const g = this.graphics();
    const rocks = [
      [20, 28, 14],
      [34, 22, 11],
      [33, 36, 9],
    ];
    for (const [x, y, r] of rocks) g.fillStyle(0x000000, 0.35).fillCircle(x + 3, y + 4, r);
    for (const [x, y, r] of rocks) {
      const base = this.jitter(rng, 0x6e675d, 16);
      g.fillStyle(this.shade(base, -30)).fillCircle(x, y, r);
      g.fillStyle(base).fillCircle(x - 1, y - 1, r - 2);
      g.fillStyle(this.shade(base, 30), 0.8).fillCircle(x - r / 3, y - r / 3, r / 3);
    }
    g.generateTexture('rocks', CELL, CELL);
    g.destroy();
  }

  /** Broussailles (terrain difficile) : touffes épineuses posées sur le sol. */
  private makeBrambles(rng: Rng): void {
    const g = this.graphics();
    for (let t = 0; t < 7; t++) {
      const cx = 6 + rng() * (CELL - 12);
      const cy = 6 + rng() * (CELL - 12);
      g.fillStyle(0x1e2a12, 0.6).fillCircle(cx + 1, cy + 2, 7);
      for (let i = 0; i < 9; i++) {
        const a = rng() * Math.PI * 2;
        const len = 4 + rng() * 7;
        g.lineStyle(2, rng() < 0.5 ? 0x5d7a2e : 0x7a6a34, 0.95);
        g.lineBetween(cx, cy, cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      }
      g.fillStyle(0x8a2a2a, 0.9).fillCircle(cx + (rng() - 0.5) * 6, cy + (rng() - 0.5) * 6, 1.5);
    }
    g.generateTexture('brambles', CELL, CELL);
    g.destroy();
  }

  private makeTorch(): void {
    const g = this.graphics();
    g.fillStyle(0x2a2a2a).fillRect(10, 14, 8, 4);
    g.fillStyle(0x5a3a1c).fillRect(12, 8, 4, 12);
    g.fillStyle(0xff9a3a).fillTriangle(9, 9, 19, 9, 14, -2 + 2);
    g.fillStyle(0xffe08a).fillTriangle(11, 9, 17, 9, 14, 2);
    g.generateTexture('torch', 28, 22);
    g.destroy();
  }

  private makeRadial(key: string, size: number, stops: [number, string][]): void {
    const tex = this.textures.createCanvas(key, size, size)!;
    const ctx = tex.getContext();
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    for (const [o, c] of stops) grad.addColorStop(o, c);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    tex.refresh();
  }

  private makeShadow(): void {
    const tex = this.textures.createCanvas('shadow', 64, 32)!;
    const ctx = tex.getContext();
    const grad = ctx.createRadialGradient(32, 16, 0, 32, 16, 32);
    grad.addColorStop(0, 'rgba(0,0,0,0.65)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.scale(1, 0.5);
    ctx.fillRect(0, 0, 64, 64);
    tex.refresh();
  }

  private makeArrow(): void {
    const g = this.graphics();
    g.lineStyle(2, 0xc9a26a).lineBetween(2, 4, 26, 4);
    g.fillStyle(0xdedede).fillTriangle(26, 0, 32, 4, 26, 8);
    g.fillStyle(0xe8e0d0).fillTriangle(0, 0, 6, 4, 0, 8);
    g.generateTexture('arrow', 32, 8);
    g.destroy();
  }

  private makeSlash(): void {
    const g = this.graphics();
    for (let i = 0; i < 3; i++) {
      g.lineStyle(6 - i * 2, 0xffffff, 0.4 + i * 0.3);
      g.beginPath();
      g.arc(32, 64, 50 - i * 2, Phaser.Math.DegToRad(-135), Phaser.Math.DegToRad(-45));
      g.strokePath();
    }
    g.generateTexture('slash', 64, 40);
    g.destroy();
  }

  private makeDot(key: string, r: number, color: number): void {
    const g = this.graphics();
    g.fillStyle(color).fillCircle(r, r, r);
    g.generateTexture(key, r * 2, r * 2);
    g.destroy();
  }
}
