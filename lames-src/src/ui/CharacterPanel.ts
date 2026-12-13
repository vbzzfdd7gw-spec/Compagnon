import Phaser from 'phaser';
import { abilityModifier, formatModifier, type Ability } from '../rules/abilities';
import { attackBonus, estimateDamage } from '../rules/attack';
import type { Unit } from '../rules/combat';
import { drawPanel } from './Panel';
import { fs, textStyle, titleStyle, THEME } from './theme';

const ABILITIES: Ability[] = ['FOR', 'DEX', 'CON', 'INT', 'SAG', 'CHA'];

/** Fiche du héros : portrait, PV, CA, caractéristiques, arme. Version compacte pour le téléphone. */
export class CharacterPanel {
  private hpBar: Phaser.GameObjects.Graphics;
  private hpText: Phaser.GameObjects.Text;
  private info: Phaser.GameObjects.Text | null = null;
  private bar: { x: number; y: number; w: number; h: number };

  constructor(scene: Phaser.Scene, x: number, y: number, width: number, height: number, unit: Unit, compact: boolean) {
    drawPanel(scene, x, y, width, height);
    if (compact) {
      const portrait = height - 20;
      scene.add.image(x + 10 + portrait / 2, y + height / 2, 'glow').setDisplaySize(portrait * 1.3, portrait * 1.3).setTint(0x4f78b0).setAlpha(0.5);
      scene.add.image(x + 10 + portrait / 2, y + height / 2, unit.token).setDisplaySize(portrait, portrait);
      const tx = x + portrait + 24;
      const name = scene.add.text(tx, y + 8, unit.name, titleStyle(20));
      const w = unit.weapons[0];
      const dmg = estimateDamage(unit, w);
      const weapon = scene.add.text(tx + name.width + 12, y + 8 + name.height - fs(18), `${w.name} ${formatModifier(attackBonus(unit, w))} · ${dmg.min}–${dmg.max}`, textStyle(13, THEME.textDim));
      // Écusson de CA à droite.
      const sw = fs(32);
      const sx = x + width - sw - 14;
      // Pas la place pour l'arme : on la retire (l'infobulle d'attaque la donne).
      if (weapon.x + weapon.width > sx - 8) weapon.setVisible(false);
      this.drawShield(scene, sx, y + 10, sw, unit.armorClass);
      this.bar = { x: tx, y: y + height - fs(20) - 12, w: sx - tx - 14, h: fs(20) };
    } else {
      scene.add.image(x + 58, y + 60, 'glow').setDisplaySize(130, 130).setTint(0x4f78b0).setAlpha(0.5);
      scene.add.image(x + 58, y + 60, unit.token).setDisplaySize(92, 92);
      scene.add.text(x + 116, y + 16, unit.name, titleStyle(24));
      scene.add.text(x + 116, y + 46, unit.title, textStyle(16, THEME.textDim, { fontStyle: 'italic' }));
      this.drawShield(scene, x + 116, y + 98, 40, unit.armorClass);
      scene.add.text(x + 164, y + 106, 'CA', textStyle(14, THEME.textDim));
      this.info = scene.add.text(x + 196, y + 98, '', textStyle(14, THEME.text, { lineSpacing: 1 }));
      ABILITIES.forEach((a, i) => {
        const cx = x + 30 + i * ((width - 40) / 6);
        scene.add.text(cx, y + 148, a, textStyle(13, THEME.textDim)).setOrigin(0.5, 0);
        scene.add.text(cx, y + 164, formatModifier(abilityModifier(unit.abilities[a])), titleStyle(17, THEME.text)).setOrigin(0.5, 0);
        scene.add.text(cx, y + 186, `${unit.abilities[a]}`, textStyle(12, THEME.textDim)).setOrigin(0.5, 0);
      });
      this.bar = { x: x + 116, y: y + 70, w: width - 132, h: 18 };
    }
    this.hpBar = scene.add.graphics();
    this.hpText = scene.add.text(this.bar.x + this.bar.w / 2, this.bar.y + this.bar.h / 2, '', textStyle(14, '#ffffff', { fontStyle: 'bold' })).setOrigin(0.5);
    this.update(unit);
  }

  private drawShield(scene: Phaser.Scene, x: number, y: number, w: number, ac: number): void {
    const h = w * 0.85;
    const g = scene.add.graphics();
    const r = { tl: 4, tr: 4, bl: w * 0.4, br: w * 0.4 };
    g.fillStyle(0x6b7684).fillRoundedRect(x, y, w, h, r);
    g.lineStyle(2, 0xc9a24a).strokeRoundedRect(x, y, w, h, r);
    scene.add.text(x + w / 2, y + h / 2, `${ac}`, titleStyle(17, '#ffffff')).setOrigin(0.5);
  }

  update(unit: Unit): void {
    const { x, y, w, h } = this.bar;
    const ratio = unit.hp / unit.maxHp;
    const g = this.hpBar;
    g.clear();
    g.fillStyle(0x2a1010).fillRoundedRect(x, y, w, h, 4);
    g.fillStyle(ratio > 0.5 ? 0x4f9a3a : ratio > 0.25 ? 0xc9a23a : 0xc0402e).fillRoundedRect(x, y, Math.max(0, w * ratio), h, 4);
    g.lineStyle(1.5, 0x0a0806).strokeRoundedRect(x, y, w, h, 4);
    this.hpText.setText(`${unit.hp} / ${unit.maxHp} PV`);
    if (this.info) {
      const weapon = unit.weapons[0];
      const dmg = estimateDamage(unit, weapon);
      this.info.setText([`${weapon.name} ${formatModifier(attackBonus(unit, weapon))}`, `${dmg.min}–${dmg.max} dégâts ${weapon.damageType}`]);
    }
  }
}
