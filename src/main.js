import Phaser from 'phaser';
import './styles/fonts.css';
import { GAME_WIDTH, GAME_HEIGHT } from './config.js';
import { BootScene } from './scenes/BootScene.js';
import { TitleScene } from './scenes/TitleScene.js';
import { GameScene } from './scenes/GameScene.js';
import { HudScene } from './scenes/HudScene.js';
import { GameOverScene } from './scenes/GameOverScene.js';
import { StageClearScene } from './scenes/StageClearScene.js';
import { BonusRoundScene } from './scenes/BonusRoundScene.js';
import { InstructionsScene } from './scenes/InstructionsScene.js';
import { OptionsScene } from './scenes/OptionsScene.js';
import { StageSelectScene } from './scenes/StageSelectScene.js';

const config = {
  type: Phaser.AUTO,
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#140a24',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  input: {
    activePointers: 3,  // support simultaneous joystick + fire button
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 0 },
      // debug: true,
    },
  },
  scene: [
    BootScene, TitleScene, InstructionsScene, GameScene, HudScene,
    GameOverScene, StageClearScene, BonusRoundScene, OptionsScene, StageSelectScene,
  ],
};

const game = new Phaser.Game(config);

// Dev-only handle for scripted verification; stripped from production builds.
if (import.meta.env.DEV) window.__game = game;

// Mute audio when tab loses focus, resume when it returns
document.addEventListener('visibilitychange', () => {
  if (!game.sound || !game.sound.context) return;
  if (document.hidden) {
    game.sound.context.suspend();
  } else {
    game.sound.context.resume();
  }
});
