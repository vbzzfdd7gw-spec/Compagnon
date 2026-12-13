import Phaser from 'phaser';
import { THEME } from './theme';

/** Journal de combat : affiche les dernières lignes, la plus récente en bas. */
export class CombatLog {
  private text: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, x: number, y: number, width: number, private height: number, private maxLines = 12) {
    scene.add
      .rectangle(x, y, width, height, 0x1f1a15)
      .setOrigin(0)
      .setStrokeStyle(1, 0x4a3f33);
    scene.add.text(x + 10, y + 8, 'Journal de combat', {
      fontFamily: THEME.titleFont,
      fontSize: '15px',
      color: THEME.gold,
    });
    this.text = scene.add.text(x + 10, y + 32, '', {
      fontFamily: THEME.bodyFont,
      fontSize: '13px',
      color: THEME.text,
      lineSpacing: 3,
      wordWrap: { width: width - 20 },
    });
  }

  update(lines: string[]): void {
    // On retire des lignes anciennes jusqu'à ce que le texte tienne dans le cadre.
    let shown = lines.slice(-this.maxLines);
    this.text.setText(shown.join('\n'));
    while (shown.length > 1 && this.text.height > this.height - 42) {
      shown = shown.slice(1);
      this.text.setText(shown.join('\n'));
    }
  }
}
