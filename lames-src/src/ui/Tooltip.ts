import Phaser from 'phaser';
import { THEME } from './theme';

/** Infobulle qui suit le pointeur. */
export class Tooltip {
  private container: Phaser.GameObjects.Container;
  private bg: Phaser.GameObjects.Rectangle;
  private text: Phaser.GameObjects.Text;

  constructor(private scene: Phaser.Scene) {
    this.bg = scene.add.rectangle(0, 0, 10, 10, 0x1f1a15, 0.95).setOrigin(0).setStrokeStyle(1, THEME.parchmentDark);
    this.text = scene.add.text(8, 6, '', {
      fontFamily: THEME.bodyFont,
      fontSize: '14px',
      color: THEME.text,
      lineSpacing: 2,
    });
    this.container = scene.add.container(0, 0, [this.bg, this.text]).setDepth(1000).setVisible(false);
  }

  show(x: number, y: number, lines: string[]): void {
    this.text.setText(lines);
    this.bg.setSize(this.text.width + 16, this.text.height + 12);
    const { width, height } = this.scene.scale;
    const px = Math.min(x + 16, width - this.bg.width - 4);
    const py = Math.min(y + 16, height - this.bg.height - 4);
    this.container.setPosition(px, py).setVisible(true);
  }

  hide(): void {
    this.container.setVisible(false);
  }
}
