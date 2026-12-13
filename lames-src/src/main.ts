import Phaser from 'phaser';
import { BattleScene, GAME_HEIGHT, GAME_WIDTH } from './scenes/BattleScene';

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'jeu',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#14110f',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BattleScene],
});
