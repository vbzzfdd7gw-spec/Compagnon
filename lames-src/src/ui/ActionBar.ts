import Phaser from 'phaser';
import { drawPanel } from './Panel';
import { textStyle, THEME } from './theme';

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

const SIZE = 62;

/** Barre d'actions façon BG3 : emplacements, ressources du tour et bouton de fin de tour. */
export class ActionBar {
  private slots: Slot[] = [];
  private resources: Phaser.GameObjects.Graphics;
  private moveText: Phaser.GameObjects.Text;

  constructor(
    private scene: Phaser.Scene,
    x: number,
    y: number,
    width: number,
    height: number,
    defs: ActionSlotDef[],
    onHover: (lines: string[] | null, x: number, y: number) => void,
  ) {
    drawPanel(scene, x, y, width, height);
    const cy = y + height / 2 - 6;
    defs.forEach((def, i) => {
      const sx = x + 22 + i * (SIZE + 14) + SIZE / 2;
      const frame = scene.add.graphics();
      const icon = scene.add.image(sx, cy, def.icon).setDisplaySize(40, 40);
      scene.add.text(sx, cy + SIZE / 2 + 4, def.label, textStyle(13, THEME.textDim)).setOrigin(0.5, 0);
      scene.add.text(sx - SIZE / 2 + 5, cy - SIZE / 2 + 2, def.hotkey, textStyle(13, THEME.gold, { fontStyle: 'bold' }));
      if (def.cost !== 'none') this.drawCost(sx + SIZE / 2 - 10, cy - SIZE / 2 + 10, def.cost);
      const zone = scene.add.zone(sx, cy, SIZE, SIZE).setInteractive({ useHandCursor: true });
      const slot: Slot = { def, frame, icon, zone, enabled: true, x: sx, y: cy };
      zone.on('pointerover', (p: Phaser.Input.Pointer) => {
        this.drawFrame(slot, true);
        onHover(def.tooltip, p.x, p.y - 90);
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
    const rx = x + 22 + defs.length * (SIZE + 14) + 18;
    this.resources = scene.add.graphics();
    this.resourceOrigin = { x: rx, y: y + 20 };
    scene.add.text(rx + 24, y + 14, 'Action', textStyle(14, THEME.textDim));
    scene.add.text(rx + 24, y + 38, 'Action bonus', textStyle(14, THEME.textDim));
    this.moveText = scene.add.text(rx, y + 62, '', textStyle(14, THEME.textDim));
  }

  private resourceOrigin = { x: 0, y: 0 };

  private drawCost(x: number, y: number, cost: 'action' | 'bonus'): void {
    const g = this.scene.add.graphics().setDepth(5);
    if (cost === 'action') g.fillStyle(0x6ad06a).fillCircle(x, y, 5);
    else g.fillStyle(0xf0a040).fillTriangle(x - 6, y + 5, x + 6, y + 5, x, y - 6);
  }

  private drawFrame(slot: Slot, hover: boolean): void {
    const g = slot.frame;
    g.clear();
    const half = SIZE / 2;
    g.fillStyle(slot.enabled ? (hover ? 0x3a2f24 : 0x2a221a) : 0x1a1612).fillRoundedRect(slot.x - half, slot.y - half, SIZE, SIZE, 8);
    g.lineStyle(2, slot.enabled ? (hover ? 0xf0cf72 : 0x8a6a40) : 0x3a3026).strokeRoundedRect(slot.x - half, slot.y - half, SIZE, SIZE, 8);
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
    const { x, y } = this.resourceOrigin;
    g.clear();
    if (!visible) {
      this.moveText.setText('');
      return;
    }
    g.fillStyle(action ? 0x6ad06a : 0x2a3a2a).fillCircle(x + 8, y + 3, 7);
    g.lineStyle(1.5, 0x0a0a0a).strokeCircle(x + 8, y + 3, 7);
    g.fillStyle(bonus ? 0xf0a040 : 0x3a2e1e).fillTriangle(x + 1, y + 32, x + 15, y + 32, x + 8, y + 18);
    this.moveText.setText(`Déplacement : ${movement} case${movement > 1 ? 's' : ''}`);
    const bx = x;
    const by = y + 66;
    const bw = 170;
    g.fillStyle(0x2a2218).fillRoundedRect(bx, by, bw, 8, 3);
    g.fillStyle(0xf0cf72).fillRoundedRect(bx, by, Math.max(0, (bw * Math.min(movement, speed)) / speed), 8, 3);
  }
}
