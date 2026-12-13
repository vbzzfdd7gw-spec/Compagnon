import Phaser from 'phaser';
import { THEME } from './theme';

/** Bouton façon parchemin. */
export class Button extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Rectangle;
  private label: Phaser.GameObjects.Text;
  private enabled = true;

  constructor(scene: Phaser.Scene, x: number, y: number, text: string, width: number, onClick: () => void) {
    super(scene, x, y);
    this.bg = scene.add.rectangle(0, 0, width, 40, THEME.parchment).setStrokeStyle(2, 0x6b5536);
    this.label = scene.add
      .text(0, 0, text, { fontFamily: THEME.titleFont, fontSize: '18px', color: THEME.ink, fontStyle: 'bold' })
      .setOrigin(0.5);
    this.add([this.bg, this.label]);
    this.setSize(width, 40);
    this.setInteractive({ useHandCursor: true });
    this.on('pointerover', () => this.enabled && this.bg.setFillStyle(0xf0e0bb));
    this.on('pointerout', () => this.enabled && this.bg.setFillStyle(THEME.parchment));
    this.on('pointerdown', () => this.enabled && onClick());
    scene.add.existing(this);
  }

  setEnabled(enabled: boolean): this {
    this.enabled = enabled;
    this.setAlpha(enabled ? 1 : 0.4);
    this.bg.setFillStyle(THEME.parchment);
    return this;
  }

  setText(text: string): this {
    this.label.setText(text);
    return this;
  }
}
