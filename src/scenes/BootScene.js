import { generateTextures } from '../utils/TextureGenerator.js';
import { generateSounds } from '../utils/SoundGenerator.js';
import { MusicPlayer } from '../utils/MusicPlayer.js';
import characterSheet from '../images/sprite-sheet-character-selector.png';
import characterIcons from '../images/ss-character-icons.png';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    // Character selector spritesheet: 4 columns x 5 rows
    // 320px wide, 233px tall per frame
    this.load.spritesheet('characterSheet', characterSheet, {
      frameWidth: 320,
      frameHeight: 233,
      spacing: 0,
    });

    // Character icons: 1 row x 5 columns, 290x261 per frame
    this.load.spritesheet('characterIcons', characterIcons, {
      frameWidth: 290,
      frameHeight: 261,
      spacing: 0,
    });
  }

  create() {
    generateTextures(this);

    // Create global music player
    const music = new MusicPlayer();
    music.init(this.sound.context);
    this.registry.set('music', music);

    // Wait for both sounds and fonts before starting
    const fontsReady = Promise.all([
      document.fonts.load('16px "Rubik Wet Paint"'),
      document.fonts.load('16px "Bungee"'),
      document.fonts.load('16px "Aladin"'),
      document.fonts.load('16px "Oswald"'),
      document.fonts.load('16px "Audiowide"'),
    ]).catch(() => {
      // If fonts fail to load, continue anyway with fallback fonts
      console.warn('Some Google Fonts failed to load, using fallbacks');
    });

    Promise.all([generateSounds(this), fontsReady]).then(() => {
      this.scene.start('TitleScene');
    });
  }
}
