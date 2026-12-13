/**
 * Mises en page de l'écran de combat.
 * - wide : ordinateur ou tablette à l'horizontale (plateau à gauche, panneaux à droite)
 * - portrait : téléphone tenu droit (plateau pivoté d'un quart de tour pour des cases plus grandes,
 *   textes et boutons agrandis, panneaux empilés sous le plateau)
 * - compact : téléphone à l'horizontale (plateau sur toute la hauteur, colonne étroite à droite)
 */
export type LayoutKind = 'wide' | 'portrait' | 'compact';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Layout {
  kind: LayoutKind;
  width: number;
  height: number;
  /** Taille d'une case à l'écran. */
  cell: number;
  /** Vrai : les colonnes de l'écran sont les lignes de la carte (plateau pivoté). */
  transpose: boolean;
  /** Coin haut gauche du plateau. */
  gridX: number;
  gridY: number;
  /** Multiplicateur de taille des textes. */
  fontScale: number;
  /** Titre du jeu (absent en mode compact). */
  title: { x: number; y: number; size: number; subtitle: boolean } | null;
  turnText: { x: number; y: number; originX: number; size: number };
  initiative: { rightX: number; y: number; size: number };
  hero: Rect & { compact: boolean };
  log: Rect;
  actionBar: Rect & { slot: number; resources: boolean };
}

export function layoutKindFor(viewWidth: number, viewHeight: number): LayoutKind {
  if (viewHeight > viewWidth * 1.05) return 'portrait';
  return viewHeight < 560 ? 'compact' : 'wide';
}

export function computeLayout(kind: LayoutKind, mapWidth: number, mapHeight: number, viewWidth: number, viewHeight: number): Layout {
  if (kind === 'wide') {
    const cell = 52;
    const gridX = 24;
    const gridY = 86;
    const gridH = mapHeight * cell;
    const gridW = mapWidth * cell;
    const width = 1280;
    const height = 824;
    const panelX = gridX + gridW + 24;
    const panelW = width - panelX - 24;
    return {
      kind, width, height, cell, transpose: false, gridX, gridY, fontScale: 1,
      title: { x: gridX, y: 12, size: 30, subtitle: true },
      turnText: { x: panelX + panelW / 2, y: gridY + 236, originX: 0.5, size: 18 },
      initiative: { rightX: gridX + gridW, y: 42, size: 46 },
      hero: { x: panelX, y: gridY, w: panelW, h: 214, compact: false },
      log: { x: panelX, y: gridY + 262, w: panelW, h: height - gridY - 262 - 12 },
      actionBar: { x: gridX, y: gridY + gridH + 12, w: gridW, h: height - (gridY + gridH + 12) - 12, slot: 62, resources: true },
    };
  }
  if (kind === 'compact') {
    // Téléphone à l'horizontale : le plateau prend toute la hauteur.
    const cell = 52;
    const gridX = 8;
    const gridY = 8;
    const gridW = mapWidth * cell;
    const gridH = mapHeight * cell;
    const colX = gridX + gridW + 14;
    const colW = 400;
    const width = colX + colW + 8;
    const height = gridH + 16;
    const barY = 70 + 104 + 10;
    const barH = 150;
    return {
      kind, width, height, cell, transpose: false, gridX, gridY, fontScale: 1.4,
      title: null,
      turnText: { x: colX, y: 34, originX: 0, size: 13 },
      initiative: { rightX: colX + colW, y: 30, size: 40 },
      hero: { x: colX, y: 70, w: colW, h: 104, compact: true },
      log: { x: colX, y: barY + barH + 10, w: colW, h: height - (barY + barH + 10) - 8 },
      actionBar: { x: colX, y: barY, w: colW, h: barH, slot: 62, resources: false },
    };
  }
  // Portrait : la carte est pivotée, sa hauteur devient la largeur de l'écran.
  const cols = mapHeight;
  const rows = mapWidth;
  const cell = 58;
  const margin = 12;
  const width = cols * cell + 2 * margin;
  const gridX = margin;
  const gridY = 100;
  const gridBottom = gridY + rows * cell;
  const heroY = gridBottom + 10;
  const heroH = 96;
  const barY = heroY + heroH + 10;
  const barH = 156;
  const logY = barY + barH + 10;
  const minLog = 86;
  // La hauteur suit la forme de l'écran, pour profiter de toute la place.
  const height = Math.round(Math.min(Math.max(width * (viewHeight / viewWidth), logY + minLog + 10), logY + 420));
  const inner = width - 2 * margin;
  return {
    kind, width, height, cell, transpose: true, gridX, gridY, fontScale: 1.55,
    title: { x: margin, y: 10, size: 21, subtitle: false },
    turnText: { x: margin, y: 62, originX: 0, size: 14 },
    initiative: { rightX: width - margin, y: 38, size: 54 },
    hero: { x: margin, y: heroY, w: inner, h: heroH, compact: true },
    log: { x: margin, y: logY, w: inner, h: height - logY - 10 },
    actionBar: { x: margin, y: barY, w: inner, h: barH, slot: 84, resources: true },
  };
}
