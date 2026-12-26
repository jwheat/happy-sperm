import { generateTextures } from '../utils/TextureGenerator.js';
import { generateSounds } from '../utils/SoundGenerator.js';
import { SaveManager } from '../utils/SaveManager.js';
import { AudioManager } from '../utils/AudioManager.js';
import characterSheet from '../images/sprite-sheet-character-selector.png';
import characterIcons from '../images/ss-character-icons.png';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    // Character selector spritesheet: 4 columns x 5 rows (1280 x 1115)
    // 320px wide, 223px tall per frame — 20 frames, one row per character.
    this.load.spritesheet('characterSheet', characterSheet, {
      frameWidth: 320,
      frameHeight: 223,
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

    // Global persistence + audio (music player is owned by AudioManager)
    const save = new SaveManager();
    this.registry.set('save', save);

    const audio = new AudioManager(this);
    this.registry.set('audio', audio);
    // Kept for compatibility with any code still reading registry.get('music')
    this.registry.set('music', audio.music);

    // Wait for both sounds and fonts before starting
    const fontsReady = Promise.all([
      document.fonts.load('16px "Bungee"'),
      document.fonts.load('16px "Audiowide"'),
      document.fonts.load('400 16px "Fredoka"'),
      document.fonts.load('500 16px "Fredoka"'),
      document.fonts.load('600 16px "Fredoka"'),
      document.fonts.load('16px "Rubik Wet Paint"'),
    ]).catch(() => {
      // If fonts fail to load, continue anyway with fallback fonts
      console.warn('Some Google Fonts failed to load, using fallbacks');
    });

    Promise.all([generateSounds(this), fontsReady]).then(() => {
      this.scene.start('TitleScene');
    });
  }
}
