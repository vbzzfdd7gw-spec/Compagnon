import type Phaser from 'phaser';

/** Ambiance dark fantasy : fond sombre, parchemin, police à empattement. */
export const THEME = {
  background: 0x0f0c0a,
  parchment: 0xe3d2ab,
  parchmentDark: 0xb59b6a,
  panel: 0x1d1813,
  panelEdge: 0x5a4630,
  reachable: 0x6aa8e8,
  path: 0xf0cf72,
  danger: 0xe0503c,
  ink: '#2b2118',
  text: '#ecdfc2',
  textDim: '#a39477',
  gold: '#f0cf72',
  red: '#ff7a64',
  green: '#9be07a',
  blue: '#8cc4ff',
  titleFont: 'Cinzel, Georgia, serif',
  bodyFont: '"EB Garamond", Georgia, serif',
} as const;

let fontScale = 1;

/** Agrandit tous les textes (mise en page téléphone). */
export function setFontScale(scale: number): void {
  fontScale = scale;
}

/** Taille de police mise à l'échelle. */
export function fs(size: number): number {
  return Math.round(size * fontScale);
}

/** Style de texte par défaut. */
export function textStyle(size: number, color: string = THEME.text, extra: Phaser.Types.GameObjects.Text.TextStyle = {}) {
  return { fontFamily: THEME.bodyFont, fontSize: `${fs(size)}px`, color, ...extra };
}

export function titleStyle(size: number, color: string = THEME.gold, extra: Phaser.Types.GameObjects.Text.TextStyle = {}) {
  return { fontFamily: THEME.titleFont, fontSize: `${fs(size)}px`, color, ...extra };
}
