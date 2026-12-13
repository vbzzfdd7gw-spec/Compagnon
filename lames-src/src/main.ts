import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { BattleScene } from './scenes/BattleScene';
import { computeLayout, layoutKindFor, type LayoutKind } from './scenes/layout';
import { PROTOTYPE_ENCOUNTER } from './data/encounters';

/** On attend les polices (Cinzel, EB Garamond) avant de dessiner, sans bloquer plus d'1,5 s. */
async function loadFonts(): Promise<void> {
  const fonts = ['30px Cinzel', 'bold 18px Cinzel', '16px "EB Garamond"', 'italic 16px "EB Garamond"', 'bold 16px "EB Garamond"'];
  await Promise.race([
    Promise.all(fonts.map((f) => document.fonts.load(f))),
    new Promise((resolve) => setTimeout(resolve, 1500)),
  ]);
}

let game: Phaser.Game | null = null;
let currentKind: LayoutKind | null = null;

/** Crée le jeu avec la mise en page adaptée à l'écran (portrait sur téléphone, large ailleurs). */
function start(): void {
  // Un seul jeu à la fois.
  game?.destroy(true);
  game = null;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  currentKind = layoutKindFor(vw, vh);
  const mapWidth = PROTOTYPE_ENCOUNTER.map[0].length;
  const mapHeight = PROTOTYPE_ENCOUNTER.map.length;
  const layout = computeLayout(currentKind, mapWidth, mapHeight, vw, vh);
  // Débogage : la mise en page est consultable dans la console en mode développement.
  if (import.meta.env.DEV) (window as unknown as { __layout: unknown }).__layout = layout;
  game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'jeu',
    width: layout.width,
    height: layout.height,
    backgroundColor: '#0f0c0a',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    input: { activePointers: 2 },
    callbacks: {
      preBoot: (g) => g.registry.set('layout', layout),
    },
    scene: [BootScene, BattleScene],
  });
}

// Quand on tourne le téléphone, on recrée le jeu avec l'autre mise en page (la partie continue).
let resizeTimer: number | undefined;
window.addEventListener('resize', () => {
  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    // Pas encore démarré (polices en cours de chargement) : start() choisira la bonne mise en page.
    if (!game || layoutKindFor(window.innerWidth, window.innerHeight) === currentKind) return;
    start();
  }, 250);
});

void loadFonts().then(start);
