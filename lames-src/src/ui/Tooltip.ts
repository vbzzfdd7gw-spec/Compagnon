import Phaser from 'phaser';
import { textStyle, THEME } from './theme';

export interface TooltipLine {
  text: string;
  color?: string;
  bold?: boolean;
}

/** Infobulle qui suit le pointeur. */
export class Tooltip {
  private container: Phaser.GameObjects.Container;
  private bg: Phaser.GameObjects.Graphics;
  private texts: Phaser.GameObjects.Text[] = [];

  constructor(private scene: Phaser.Scene) {
    this.bg = scene.add.graphics();
    this.container = scene.add.container(0, 0, [this.bg]).setDepth(1000).setVisible(false);
  }

  /** `above` : place l'infobulle au-dessus du point (pour ne pas être cachée par le doigt). */
  show(x: number, y: number, lines: (TooltipLine | string)[], above = false): void {
    for (const t of this.texts) t.destroy();
    this.texts = [];
    let cy = 8;
    let w = 0;
    for (const raw of lines) {
      const line = typeof raw === 'string' ? { text: raw } : raw;
      const t = this.scene.add.text(12, cy, line.text, textStyle(16, line.color ?? THEME.text, { fontStyle: line.bold ? 'bold' : 'normal' }));
      this.container.add(t);
      this.texts.push(t);
      cy += t.height + 1;
      w = Math.max(w, t.width);
    }
    const width = w + 24;
    const height = cy + 8;
    this.bg.clear();
    this.bg.fillStyle(0x15110d, 0.96).fillRoundedRect(0, 0, width, height, 6);
    this.bg.lineStyle(1.5, THEME.parchmentDark).strokeRoundedRect(0, 0, width, height, 6);
    const sw = this.scene.scale.width;
    const sh = this.scene.scale.height;
    let px = x + 20 + width > sw ? x - width - 12 : x + 20;
    let py = Math.min(y + 16, sh - height - 4);
    if (above) {
      px = Math.min(Math.max(4, x - width / 2), sw - width - 4);
      py = y - height - 40 >= 4 ? y - height - 40 : Math.min(y + 50, sh - height - 4);
    }
    this.container.setPosition(px, py).setVisible(true);
  }

  hide(): void {
    this.container.setVisible(false);
  }
}
