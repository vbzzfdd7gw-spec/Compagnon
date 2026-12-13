import Phaser from 'phaser';
import { abilityModifier, formatModifier, type Ability } from '../rules/abilities';
import { attackBonus, estimateDamage } from '../rules/attack';
import type { Unit } from '../rules/combat';
import { drawPanel } from './Panel';
import { textStyle, titleStyle, THEME } from './theme';

const ABILITIES: Ability[] = ['FOR', 'DEX', 'CON', 'INT', 'SAG', 'CHA'];

/** Fiche du héros : portrait, PV, CA, caractéristiques, arme. */
export class CharacterPanel {
  private hpBar: Phaser.GameObjects.Graphics;
  private hpText: Phaser.GameObjects.Text;
  private info: Phaser.GameObjects.Text;

  constructor(
    scene: Phaser.Scene,
    private x: number,
    private y: number,
    private width: number,
    unit: Unit,
  ) {
    drawPanel(scene, x, y, width, 214);
    scene.add.image(x + 58, y + 60, 'glow').setDisplaySize(130, 130).setTint(0x4f78b0).setAlpha(0.5);
    scene.add.image(x + 58, y + 60, unit.token).setDisplaySize(92, 92);
    scene.add.text(x + 116, y + 16, unit.name, titleStyle(24));
    scene.add.text(x + 116, y + 46, unit.title, textStyle(16, THEME.textDim, { fontStyle: 'italic' }));
    this.hpBar = scene.add.graphics();
    this.hpText = scene.add.text(x + 116 + (width - 132) / 2, y + 79, '', textStyle(14, '#ffffff', { fontStyle: 'bold' })).setOrigin(0.5);
    const shield = scene.add.graphics();
    shield.fillStyle(0x6b7684).fillRoundedRect(x + 116, y + 98, 40, 34, { tl: 4, tr: 4, bl: 16, br: 16 });
    shield.lineStyle(2, 0xc9a24a).strokeRoundedRect(x + 116, y + 98, 40, 34, { tl: 4, tr: 4, bl: 16, br: 16 });
    scene.add.text(x + 136, y + 113, `${unit.armorClass}`, titleStyle(17, '#ffffff')).setOrigin(0.5);
    scene.add.text(x + 164, y + 106, 'CA', textStyle(14, THEME.textDim));
    this.info = scene.add.text(x + 196, y + 98, '', textStyle(14, THEME.text, { lineSpacing: 1 }));

    // Caractéristiques.
    ABILITIES.forEach((a, i) => {
      const cx = x + 30 + i * ((width - 40) / 6);
      scene.add.text(cx, y + 148, a, textStyle(13, THEME.textDim)).setOrigin(0.5, 0);
      scene.add.text(cx, y + 164, formatModifier(abilityModifier(unit.abilities[a])), titleStyle(17, THEME.text)).setOrigin(0.5, 0);
      scene.add.text(cx, y + 186, `${unit.abilities[a]}`, textStyle(12, THEME.textDim)).setOrigin(0.5, 0);
    });
    this.update(unit);
  }

  update(unit: Unit): void {
    const bx = this.x + 116;
    const by = this.y + 70;
    const bw = this.width - 132;
    const ratio = unit.hp / unit.maxHp;
    const g = this.hpBar;
    g.clear();
    g.fillStyle(0x2a1010).fillRoundedRect(bx, by, bw, 18, 4);
    g.fillStyle(ratio > 0.5 ? 0x4f9a3a : ratio > 0.25 ? 0xc9a23a : 0xc0402e).fillRoundedRect(bx, by, Math.max(0, bw * ratio), 18, 4);
    g.lineStyle(1.5, 0x0a0806).strokeRoundedRect(bx, by, bw, 18, 4);
    this.hpText.setText(`${unit.hp} / ${unit.maxHp} PV`);
    const w = unit.weapons[0];
    const dmg = estimateDamage(unit, w);
    this.info.setText([
      `${w.name} ${formatModifier(attackBonus(unit, w))}`,
      `${dmg.min}–${dmg.max} dégâts ${w.damageType}`,
    ]);
  }
}
