import Phaser from 'phaser';
import { drawPanel } from './Panel';
import { fs, textStyle, THEME } from './theme';

export interface ActionSlotDef {
  id: string;
  icon: string;
  label: string;
  hotkey: string;
  /** Coût affiché : action (●) ou action bonus (▲). */
  cost: 'action' | 'bonus' | 'none';
  onClick: () => void;
  tooltip: string[];
}

interface Slot {
  def: ActionSlotDef;
  frame: Phaser.GameObjects.Graphics;
  icon: Phaser.GameObjects.Image;
  zone: Phaser.GameObjects.Zone;
  enabled: boolean;
  x: number;
  y: number;
}

/** Barre d'actions façon BG3 : emplacements, ressources du tour et bouton de fin de tour. */
export class ActionBar {
  private slots: Slot[] = [];
  private resources: Phaser.GameObjects.Graphics;
  private moveText: Phaser.GameObjects.Text;
  private origin: { x: number; y: number; barW: number; rowH: number };

  constructor(
    private scene: Phaser.Scene,
    x: number,
    y: number,
    width: number,
    height: number,
    private size: number,
    private showResources: boolean,
    defs: ActionSlotDef[],
    onHover: (lines: string[] | null, x: number, y: number) => void,
  ) {
    drawPanel(scene, x, y, width, height);
    const gap = Math.round(size * 0.2);
    const cy = y + 14 + size / 2;
    defs.forEach((def, i) => {
      const sx = x + 18 + i * (size + gap) + size / 2;
      const frame = scene.add.graphics();
      const icon = scene.add.image(sx, cy, def.icon).setDisplaySize(size * 0.65, size * 0.65);
      scene.add
        .text(sx, cy + size / 2 + 4, def.label, textStyle(13, THEME.textDim, { align: 'center', wordWrap: { width: size + gap - 2 } }))
        .setOrigin(0.5, 0)
        .setLineSpacing(-4);
      scene.add.text(sx - size / 2 + 5, cy - size / 2 + 2, def.hotkey, textStyle(13, THEME.gold, { fontStyle: 'bold' }));
      if (def.cost !== 'none') this.drawCost(sx + size / 2 - 10, cy - size / 2 + 10, def.cost);
      const zone = scene.add.zone(sx, cy, size, size).setInteractive({ useHandCursor: true });
      const slot: Slot = { def, frame, icon, zone, enabled: true, x: sx, y: cy };
      zone.on('pointerover', (p: Phaser.Input.Pointer) => {
        this.drawFrame(slot, true);
        // Au doigt, pas d'infobulle : on agit directement.
        if (!p.wasTouch) onHover(def.tooltip, p.x, p.y - 90);
      });
      zone.on('pointerout', () => {
        this.drawFrame(slot, false);
        onHover(null, 0, 0);
      });
      zone.on('pointerdown', () => slot.enabled && def.onClick());
      this.slots.push(slot);
      this.drawFrame(slot, false);
    });

    // Ressources du tour : action, action bonus, déplacement.
    const rx = x + 18 + defs.length * (size + gap) + 14;
    const rowH = fs(24);
    this.origin = { x: rx, y: y + 16, barW: Math.max(60, x + width - rx - 18), rowH };
    this.resources = scene.add.graphics();
    this.moveText = scene.add.text(rx, y + 16 + rowH * 2 - fs(9), '', textStyle(14, THEME.textDim));
    // Sans place pour les ressources, les boutons grisés et les cases bleues suffisent à les montrer.
    if (showResources) {
      scene.add.text(rx + fs(22), y + 16 - fs(9), 'Action', textStyle(14, THEME.textDim));
      scene.add.text(rx + fs(22), y + 16 + rowH - fs(9), 'Action bonus', textStyle(14, THEME.textDim));
    }
  }

  private drawCost(x: number, y: number, cost: 'action' | 'bonus'): void {
    const g = this.scene.add.graphics().setDepth(5);
    const r = Math.round(this.size / 12);
    if (cost === 'action') g.fillStyle(0x6ad06a).fillCircle(x, y, r);
    else g.fillStyle(0xf0a040).fillTriangle(x - r - 1, y + r, x + r + 1, y + r, x, y - r - 1);
  }

  private drawFrame(slot: Slot, hover: boolean): void {
    const g = slot.frame;
    const size = this.size;
    g.clear();
    const half = size / 2;
    g.fillStyle(slot.enabled ? (hover ? 0x3a2f24 : 0x2a221a) : 0x1a1612).fillRoundedRect(slot.x - half, slot.y - half, size, size, 8);
    g.lineStyle(2, slot.enabled ? (hover ? 0xf0cf72 : 0x8a6a40) : 0x3a3026).strokeRoundedRect(slot.x - half, slot.y - half, size, size, 8);
    slot.icon.setAlpha(slot.enabled ? 1 : 0.25);
  }

  setEnabled(id: string, enabled: boolean): void {
    const slot = this.slots.find((s) => s.def.id === id);
    if (!slot || slot.enabled === enabled) return;
    slot.enabled = enabled;
    this.drawFrame(slot, false);
  }

  setResources(action: boolean, bonus: boolean, movement: number, speed: number, visible: boolean): void {
    const g = this.resources;
    const { x, y, barW, rowH } = this.origin;
    g.clear();
    if (!visible || !this.showResources) {
      this.moveText.setText('');
      return;
    }
    const r = fs(7);
    g.fillStyle(action ? 0x6ad06a : 0x2a3a2a).fillCircle(x + r, y + 3, r);
    g.lineStyle(1.5, 0x0a0a0a).strokeCircle(x + r, y + 3, r);
    const ty = y + rowH;
    g.fillStyle(bonus ? 0xf0a040 : 0x3a2e1e).fillTriangle(x, ty + r, x + 2 * r, ty + r, x + r, ty - r - 2);
    this.moveText.setText(`Déplacement : ${movement} case${movement > 1 ? 's' : ''}`);
    if (this.moveText.width > barW) this.moveText.setText(`Déplacement : ${movement}`);
    const by = y + rowH * 3 - fs(4);
    g.fillStyle(0x2a2218).fillRoundedRect(x, by, barW, fs(8), 3);
    g.fillStyle(0xf0cf72).fillRoundedRect(x, by, Math.max(0, (barW * Math.min(movement, speed)) / speed), fs(8), 3);
  }
}
