import Phaser from 'phaser';
import { isAlive, type CombatState } from '../rules/combat';
import { textStyle, THEME } from './theme';

/** Ordre d'initiative en haut de l'écran : portraits, celui qui joue est mis en avant. */
export class InitiativeBar {
  private items: Phaser.GameObjects.GameObject[] = [];

  constructor(
    private scene: Phaser.Scene,
    private rightX: number,
    private y: number,
    private size = 46,
  ) {}

  update(state: CombatState): void {
    for (const o of this.items) o.destroy();
    this.items = [];
    const size = this.size;
    const gap = Math.round(size / 4);
    const n = state.order.length;
    let x = this.rightX - n * (size + gap) + gap;
    state.order.forEach((id, i) => {
      const unit = state.units.find((u) => u.id === id)!;
      const active = i === state.turnIndex && state.status === 'ongoing';
      const cx = x + size / 2;
      const s = active ? size + 10 : size;
      if (active) {
        const glow = this.scene.add.image(cx, this.y, 'glow').setDisplaySize(s + 30, s + 30).setTint(0xf0cf72).setAlpha(0.6);
        this.items.push(glow);
      }
      const img = this.scene.add.image(cx, this.y, unit.token).setDisplaySize(s, s);
      if (!isAlive(unit)) img.setTint(0x555555).setAlpha(0.5);
      this.items.push(img);
      const label = this.scene.add
        .text(cx, this.y + s / 2 + 2, `${unit.initiative}`, textStyle(13, active ? THEME.gold : THEME.textDim, { fontStyle: 'bold' }))
        .setOrigin(0.5, 0);
      this.items.push(label);
      if (!isAlive(unit)) {
        const cross = this.scene.add.text(cx, this.y, '✕', textStyle(30, THEME.red)).setOrigin(0.5);
        this.items.push(cross);
      }
      x += size + gap;
    });
  }
}
