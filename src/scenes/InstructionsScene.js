import { GAME_WIDTH, GAME_HEIGHT, ENEMY_TYPES, POWERUP_TYPES, STAGES } from '../config.js';

export class InstructionsScene extends Phaser.Scene {
  constructor() {
    super('InstructionsScene');
  }

  create() {
    // Background
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x1a0a2e);

    const headerStyle = {
      fontSize: '20px',
      fontFamily: 'Bungee',
      color: '#ffff88',
    };
    const labelStyle = {
      fontSize: '12px',
      fontFamily: 'monospace',
      color: '#ffffff',
    };
    const dimStyle = {
      fontSize: '11px',
      fontFamily: 'monospace',
      color: '#aaaaaa',
    };
    const scoreStyle = {
      fontSize: '12px',
      fontFamily: 'Audiowide',
      color: '#ffdd44',
    };

    // Title
    this.add.text(GAME_WIDTH / 2, 30, 'HOW TO PLAY', headerStyle).setOrigin(0.5);

    // Controls
    let y = 65;
    this.add.text(GAME_WIDTH / 2, y, 'CONTROLS', {
      fontSize: '14px', fontFamily: 'Bungee', color: '#44ffff',
    }).setOrigin(0.5);
    y += 25;
    this.add.text(GAME_WIDTH / 2, y, 'Arrow Keys / WASD to move', dimStyle).setOrigin(0.5);
    y += 18;
    this.add.text(GAME_WIDTH / 2, y, 'SPACE to shoot', dimStyle).setOrigin(0.5);
    y += 18;
    this.add.text(GAME_WIDTH / 2, y, 'Move up to scroll faster  •  Collect powerups to survive', dimStyle).setOrigin(0.5);

    // Enemies section — generated from ENEMY_TYPES (two compact columns)
    y += 35;
    this.add.text(GAME_WIDTH / 2, y, 'ENEMIES', {
      fontSize: '14px', fontFamily: 'Bungee', color: '#ff4444',
    }).setOrigin(0.5);

    const enemyNameStyle = { fontSize: '10px', fontFamily: 'monospace', color: '#ffffff' };
    const enemyDescStyle = { fontSize: '9px', fontFamily: 'monospace', color: '#888888' };

    Object.values(ENEMY_TYPES).forEach((e, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 16 + col * 240;
      const ey = 190 + row * 34;
      this.add.image(x + 12, ey, e.key).setScale(0.5).setOrigin(0.5);
      this.add.text(x + 26, ey - 9, e.name, enemyNameStyle).setOrigin(0, 0);
      this.add.text(x + 26, ey + 5, `${e.desc}  HP ${e.hp}`, enemyDescStyle).setOrigin(0, 0);
      this.add.text(x + 210, ey - 9,
        e.friendly ? (e.supply ? 'POD' : 'CIVILIAN') : `${e.score} pts`,
        { ...scoreStyle, fontSize: '9px' }).setOrigin(1, 0);
    });

    // Powerups section — generated from POWERUP_TYPES
    y = 370;
    this.add.text(GAME_WIDTH / 2, y, 'POWER-UPS', {
      fontSize: '14px', fontFamily: 'Bungee', color: '#44ff44',
    }).setOrigin(0.5);

    Object.values(POWERUP_TYPES).forEach((p, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 16 + col * 240;
      const py = 395 + row * 30;
      const color = '#' + p.color.toString(16).padStart(6, '0');
      this.add.image(x + 12, py, p.icon).setScale(0.9).setOrigin(0.5);
      this.add.text(x + 26, py - 9, p.label, { ...labelStyle, fontSize: '10px', color }).setOrigin(0, 0);
      this.add.text(x + 26, py + 4, p.desc, { ...dimStyle, fontSize: '9px' }).setOrigin(0, 0);
    });

    // Goal
    y = 610;
    this.add.text(GAME_WIDTH / 2, y, `Survive all ${STAGES.length} stages and reach the egg!`, {
      fontSize: '12px', fontFamily: 'Bungee', color: '#ff88aa',
    }).setOrigin(0.5);

    // Back prompt
    const backText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 35, 'Press any key to return', {
      fontSize: '14px',
      fontFamily: 'monospace',
      color: '#ffff88',
    }).setOrigin(0.5);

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
