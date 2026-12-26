import {
  GAME_WIDTH, GAME_HEIGHT, ENEMY_TYPES, POWERUP_TYPES, STAGES, BOSSES, CHARACTERS,
} from '../config.js';
import { UI, headerStyle, valueStyle, bodyStyle } from '../utils/UiStyle.js';

export class InstructionsScene extends Phaser.Scene {
  constructor() {
    super('InstructionsScene');
  }

  create() {
    // Background
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x1a0a2e);

    const sectionStyle = (color) => headerStyle(14, color);

    // Title
    this.add.text(GAME_WIDTH / 2, 30, 'HOW TO PLAY', headerStyle(20, '#ffff88'))
      .setOrigin(0.5);

    // Controls
    this.add.text(GAME_WIDTH / 2, 62, 'CONTROLS', sectionStyle(UI.colors.cyan))
      .setOrigin(0.5);
    const controls = [
      'Arrow Keys / WASD to move  •  SPACE to shoot',
      'SHIFT = character special  •  Move up to scroll faster',
      'Title: H How To Play  •  O Options  •  S Stages',
      'Touch: drag to steer, tap FIRE  •  ESC to skip bonus round',
    ];
    controls.forEach((line, i) => {
      this.add.text(GAME_WIDTH / 2, 84 + i * 16, line, bodyStyle(11)).setOrigin(0.5);
    });

    // Enemies section — generated from ENEMY_TYPES (two compact columns)
    this.add.text(GAME_WIDTH / 2, 158, `ENEMIES (${Object.keys(ENEMY_TYPES).length})`,
      sectionStyle(UI.colors.red)).setOrigin(0.5);

    const enemyNameStyle = bodyStyle(10, UI.colors.white);
    const enemyDescStyle = bodyStyle(9, '#888888');

    Object.values(ENEMY_TYPES).forEach((e, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 16 + col * 240;
      const ey = 182 + row * 30;
      this.add.image(x + 12, ey, e.key).setScale(0.5).setOrigin(0.5);
      this.add.text(x + 26, ey - 9, e.name, enemyNameStyle).setOrigin(0, 0);
      this.add.text(x + 26, ey + 5, `${e.desc}  HP ${e.hp}`, enemyDescStyle).setOrigin(0, 0);
      this.add.text(x + 210, ey - 9,
        e.friendly ? (e.supply ? 'POD' : 'CIVILIAN') : `${e.score} pts`,
        { ...valueStyle(9, UI.colors.gold) }).setOrigin(1, 0);
    });

    // Powerups section — generated from POWERUP_TYPES
    this.add.text(GAME_WIDTH / 2, 340, `POWER-UPS (${Object.keys(POWERUP_TYPES).length})`,
      sectionStyle(UI.colors.green)).setOrigin(0.5);

    Object.values(POWERUP_TYPES).forEach((p, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 16 + col * 240;
      const py = 364 + row * 28;
      const color = '#' + p.color.toString(16).padStart(6, '0');
      this.add.image(x + 12, py, p.icon).setScale(0.9).setOrigin(0.5);
      this.add.text(x + 26, py - 9, p.label, bodyStyle(10, color)).setOrigin(0, 0);
      this.add.text(x + 26, py + 4, p.desc, bodyStyle(9)).setOrigin(0, 0);
    });

    // Goal — all counts come from config
    this.add.text(GAME_WIDTH / 2, 572,
      `Survive all ${STAGES.length} stages and reach the egg!`,
      headerStyle(12, UI.colors.pink)).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 594,
      `Beat ${Object.keys(BOSSES).length} bosses  •  Earn up to ${STAGES.length * 3} stars`,
      bodyStyle(11)).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 614,
      `SHIFT specials: ${Object.values(CHARACTERS).map((c) => c.special).join(' • ')}`,
      bodyStyle(9)).setOrigin(0.5);

    // Back prompt
    const backText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 35,
      'Press any key to return', { ...bodyStyle(14), color: '#ffff88' }).setOrigin(0.5);

    this.tweens.add({
      targets: backText,
      alpha: 0.3,
      duration: 600,
      yoyo: true,
      repeat: -1,
    });

    this.goBack = () => {
      this.scene.start('TitleScene');
    };
    this.input.keyboard.on('keydown', this.goBack, this);
    this.input.on('pointerdown', this.goBack, this);

    this.events.once('shutdown', () => {
      this.input.keyboard.off('keydown', this.goBack, this);
      this.input.off('pointerdown', this.goBack, this);
    });
  }
}
