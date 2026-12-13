import { describe, expect, it } from 'vitest';
import { canEquip, canLevelUp, canTakeTalent, equip, heroActions, heroArmorClass, heroMaxHp, levelUp, levelUpNeeds, longRest, maxSlots, shortRest, takeTalent, XP_THRESHOLDS } from './character';
import { ITEMS } from '../data/items';
import { hero } from './testing';

describe('fiche de départ', () => {
  it('PV et CA conformes aux règles', () => {
    expect(heroMaxHp(hero('guerrier'))).toBe(12);
    expect(heroArmorClass(hero('guerrier'))).toBe(18);
    expect(heroMaxHp(hero('magicien'))).toBe(7);
    expect(heroArmorClass(hero('magicien'))).toBe(12);
    expect(heroArmorClass(hero('clerc'))).toBe(16);
    expect(heroArmorClass(hero('roublard'))).toBe(14);
  });
  it('actions de classe', () => {
    expect(heroActions(hero('guerrier'))).toContain('secondWind');
    expect(heroActions(hero('magicien'))).toEqual(expect.arrayContaining(['fireBolt', 'magicMissile', 'sleep', 'shield']));
    expect(heroActions(hero('clerc'))).toEqual(expect.arrayContaining(['sacredFlame', 'cureWounds', 'bless']));
    expect(heroActions(hero('clerc'))).not.toContain('spiritualWeapon');
  });
});

describe('progression', () => {
  it('montée de niveau : PV, emplacements, choix', () => {
    const h = hero('magicien');
    expect(canLevelUp(h)).toBe(false);
    h.xp = XP_THRESHOLDS[1];
    expect(levelUpNeeds(h)).toEqual({ subclass: false, asiOrFeat: false, spell: true });
    expect(() => levelUp(h, {})).toThrow();
    levelUp(h, { spell: 'burningHands' });
    expect(h.level).toBe(2);
    expect(heroMaxHp(h)).toBe(7 + 5);
    expect(maxSlots(h)).toEqual([3]);
    expect(h.slotsLeft).toEqual([3]);
    expect(heroActions(h)).toContain('burningHands');
  });
  it('sous-classe au niveau 3, amélioration ou don au niveau 4', () => {
    const h = hero('guerrier');
    h.xp = 99999;
    levelUp(h, {});
    expect(h.resources.actionSurge).toBe(1);
    levelUp(h, { subclass: 'champion' });
    expect(h.subclass).toBe('champion');
    levelUp(h, { asi: 'FOR' });
    expect(h.asi.FOR).toBe(2);
    levelUp(h, {});
    expect(h.level).toBe(5);
    expect(canLevelUp(h)).toBe(false);
  });
  it('talents : un point par niveau, rangs à débloquer', () => {
    const h = hero('guerrier');
    expect(canTakeTalent(h, 'g-souffle')).toBe(false);
    takeTalent(h, 'g-robuste');
    expect(heroMaxHp(h)).toBe(14);
    expect(h.hp).toBe(14);
    expect(canTakeTalent(h, 'g-garde')).toBe(false);
    h.level = 2;
    expect(canTakeTalent(h, 'g-souffle')).toBe(true);
  });
});

describe('équipement', () => {
  it('maîtrises de classe', () => {
    expect(canEquip(hero('magicien'), ITEMS['cotte-mailles']).ok).toBe(false);
    expect(canEquip(hero('roublard'), ITEMS['rapiere-1']).ok).toBe(true);
    expect(canEquip(hero('roublard'), ITEMS.hache).ok).toBe(false);
    expect(canEquip(hero('clerc'), ITEMS.harnois).ok).toBe(false);
    const c = hero('clerc');
    c.level = 3;
    c.subclass = 'vie';
    expect(canEquip(c, ITEMS.harnois).ok).toBe(true);
  });
  it('une arme à deux mains retire le bouclier', () => {
    const h = hero('guerrier');
    const removed = equip(h, 'epee-2m');
    expect(removed.sort()).toEqual(['bouclier', 'epee-longue']);
    expect(heroArmorClass(h)).toBe(16);
  });
  it('les objets fixent ou augmentent les valeurs', () => {
    const h = hero('guerrier');
    equip(h, 'anneau-protection');
    expect(heroArmorClass(h)).toBe(19);
    equip(h, 'gantelets-ogre');
    expect(h.equipment.acc2).toBe('gantelets-ogre');
  });
});

describe('repos', () => {
  it('repos court : dés de vie et ressources ; repos long : tout', () => {
    const h = hero('guerrier');
    h.hp = 2;
    h.resources.secondWind = 0;
    shortRest(h);
    expect(h.hp).toBe(10);
    expect(h.hitDiceLeft).toBe(0);
    expect(h.resources.secondWind).toBe(1);
    h.dead = true;
    longRest(h);
    expect(h.dead).toBe(false);
    expect(h.hp).toBe(12);
  });
  it('restauration arcanique du magicien', () => {
    const h = hero('magicien');
    h.slotsLeft = [0];
    shortRest(h);
    expect(h.slotsLeft).toEqual([1]);
    h.slotsLeft = [0];
    shortRest(h);
    expect(h.slotsLeft).toEqual([0]);
  });
});
