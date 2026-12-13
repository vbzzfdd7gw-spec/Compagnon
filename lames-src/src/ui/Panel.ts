import Phaser from 'phaser';
import { THEME } from './theme';

/** Cadre sombre à double bordure dorée. */
export function drawPanel(scene: Phaser.Scene, x: number, y: number, w: number, h: number): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.4).fillRoundedRect(x + 3, y + 4, w, h, 8);
  g.fillStyle(THEME.panel, 0.96).fillRoundedRect(x, y, w, h, 8);
  g.lineStyle(2, THEME.panelEdge).strokeRoundedRect(x, y, w, h, 8);
  g.lineStyle(1, 0x8a6a40, 0.5).strokeRoundedRect(x + 4, y + 4, w - 8, h - 8, 6);
  return g;
}
