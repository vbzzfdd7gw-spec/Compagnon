import Phaser from 'phaser';
import { drawPanel } from './Panel';
import { textStyle, titleStyle, THEME } from './theme';

/** Journal de combat : les dernières lignes, la plus récente en bas, colorées selon le contenu. */
export class CombatLog {
  private lines: Phaser.GameObjects.Text[] = [];

  constructor(
    private scene: Phaser.Scene,
    private x: number,
    private y: number,
    private width: number,
    private height: number,
  ) {
    drawPanel(scene, x, y, width, height);
    const title = scene.add.text(x + 16, y + 12, 'Journal de combat', titleStyle(15));
    this.top = y + 12 + title.height + 6;
  }

  private top: number;

  update(entries: string[]): void {
    for (const t of this.lines) t.destroy();
    this.lines = [];
    const top = this.top;
    const bottom = this.y + this.height - 12;
    let cursor = bottom;
    for (let i = entries.length - 1; i >= 0 && cursor > top; i--) {
      const entry = entries[i];
      const t = this.scene.add.text(this.x + 16, 0, entry, {
        ...textStyle(15, colorFor(entry)),
        wordWrap: { width: this.width - 32 },
        lineSpacing: 1,
      });
      cursor -= t.height + 4;
      if (cursor < top) {
        t.destroy();
        break;
      }
      t.setY(cursor);
      // Les lignes anciennes s'estompent.
      t.setAlpha(Math.max(0.45, 1 - (entries.length - 1 - i) * 0.07));
      this.lines.push(t);
    }
  }
}

function colorFor(entry: string): string {
  if (/critique|Victoire/.test(entry)) return THEME.gold;
  if (/Défaite|tombe à terre|opportunité/.test(entry)) return THEME.red;
  if (/vaincu/.test(entry)) return THEME.green;
  if (/Second souffle|\+\d+ PV/.test(entry)) return THEME.green;
  if (/^Round|^Au tour|^Initiative/.test(entry)) return THEME.textDim;
  return THEME.text;
}
