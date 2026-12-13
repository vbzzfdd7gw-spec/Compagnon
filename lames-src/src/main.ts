import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { BattleScene, GAME_HEIGHT, GAME_WIDTH } from './scenes/BattleScene';

/** On attend les polices (Cinzel, EB Garamond) avant de dessiner, sans bloquer plus d'1,5 s. */
async function loadFonts(): Promise<void> {
  const fonts = ['30px Cinzel', 'bold 18px Cinzel', '16px "EB Garamond"', 'italic 16px "EB Garamond"', 'bold 16px "EB Garamond"'];
  await Promise.race([
    Promise.all(fonts.map((f) => document.fonts.load(f))),
    new Promise((resolve) => setTimeout(resolve, 1500)),
  ]);
}

void loadFonts().then(() => {
  new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'jeu',
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: '#0f0c0a',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [BootScene, BattleScene],
  });
});
