import { GAME_WIDTH, GAME_HEIGHT, STAGES, CHARACTERS } from '../config.js';
import { startRun } from '../utils/RunState.js';
import { UI, headerStyle } from '../utils/UiStyle.js';
import { createPillButton } from '../utils/UiControls.js';

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOverScene');
  }

  init(data) {
    this.win = data.win || false;
    this.finalScore = data.score || 0;
    this.finalStage = data.stage || 0;
    this.totalTime = data.totalTime || 0;
    this.characterId = data.character || 'happy';
    this.runStars = data.stars || 0;
  }

  create() {
    // Background
    this.bg = this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'bgTile')
      .setOrigin(0, 0);

    // Play appropriate music
    const audio = this.registry.get('audio');
    if (audio) {
      audio.crossfadeTo(this.win ? 'victory' : 'gameOver', 500);
      audio.setMusicIntensity(0);
      if (this.win) audio.playSfx('sfxFanfare', { volume: 0.5 });
    }
    const save = this.registry.get('save');
    const totalStars = save ? save.getTotalStars() : 0;

    if (this.win) {
      this.add.text(GAME_WIDTH / 2, 140, 'FERTILIZED!',
        { ...headerStyle(42, UI.colors.gold), fontStyle: 'bold' }
      ).setOrigin(0.5);

      // Additive glow behind the egg
      const eggGlow = this.add.image(GAME_WIDTH / 2, 310, 'glow')
        .setBlendMode(Phaser.BlendModes.ADD)
        .setTint(0xffffaa)
        .setScale(5)
        .setAlpha(0.55);
      this.tweens.add({ targets: eggGlow, alpha: 0.32, scale: 5.6, duration: 1000, yoyo: true, repeat: -1 });

      this.add.text(GAME_WIDTH / 2, 200, 'You made it to the egg!', {
        fontSize: '16px',
        fontFamily: 'monospace',
        color: '#88ff88',
      }).setOrigin(0.5);

      // Egg
      const egg = this.add.image(GAME_WIDTH / 2, 300, 'egg').setScale(1.2);
      this.tweens.add({
        targets: egg,
        scaleX: 1.7,
        scaleY: 1.7,
        duration: 1000,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    } else {
      this.add.text(GAME_WIDTH / 2, 140, 'GAME OVER', {
        fontSize: '42px',
        fontFamily: 'monospace',
        color: '#ff4444',
        fontStyle: 'bold',
      }).setOrigin(0.5);

      const stageName = STAGES[this.finalStage]?.name || 'Unknown';
      this.add.text(GAME_WIDTH / 2, 200, `Died in: ${stageName}`, {
        fontSize: '16px',
        fontFamily: 'monospace',
        color: '#ff8888',
      }).setOrigin(0.5);
    }

    // Score
    this.add.text(GAME_WIDTH / 2, 400, `Final Score: ${this.finalScore}`, {
      fontSize: '22px',
      fontFamily: 'monospace',
      color: '#ffffff',
    }).setOrigin(0.5);

    // Total time
    const mins = Math.floor(this.totalTime / 60);
    const secs = Math.floor(this.totalTime % 60);
    const ms = Math.floor((this.totalTime % 1) * 100);
    this.add.text(GAME_WIDTH / 2, 435, `Time: ${mins}:${String(secs).padStart(2, '0')}.${String(ms).padStart(2, '0')}`, {
      fontSize: '16px',
      fontFamily: 'monospace',
      color: '#44ffff',
    }).setOrigin(0.5);

    // Total stars earned (career)
    this.add.text(GAME_WIDTH / 2, 468,
      `STARS  ★ ${totalStars}/${STAGES.length * 3}`, {
        fontSize: '14px', fontFamily: 'Audiowide', color: '#ffdd44',
      }).setOrigin(0.5);

    // Local high-score table
    this.displayHighScores(save, 500);

    this.handleEnter = () => {
      const ch = CHARACTERS[this.characterId] || CHARACTERS.happy;
      const stage = this.win ? 0 : this.finalStage;
      startRun(this, { stage, character: this.characterId, lives: ch.lives });
      this.scene.start('GameScene', { stage, score: 0, lives: ch.lives, character: this.characterId });
    };
    this.handleSpace = () => {
      this.scene.start('TitleScene');
    };
    this.input.keyboard.on('keydown-ENTER', this.handleEnter, this);
    this.input.keyboard.on('keydown-SPACE', this.handleSpace, this);

    // Swim Again button; ENTER remains the keyboard shortcut.
    this.swimAgainRect = new Phaser.Geom.Rectangle(GAME_WIDTH / 2 - 80, 603, 160, 44);
    const swimAgainButton = createPillButton(this, {
      x: GAME_WIDTH / 2, y: 625, label: 'SWIM AGAIN',
      width: 160, height: 36, color: UI.colors.gold, onPress: this.handleEnter,
    });
    this.tweens.add({
      targets: swimAgainButton,
      alpha: 0.8,
      duration: 600,
      yoyo: true,
      repeat: -1,
    });

    // Title button (back arrow); SPACE remains the keyboard shortcut.
    this.titleRect = new Phaser.Geom.Rectangle(GAME_WIDTH / 2 - 50, 653, 100, 44);
    createPillButton(this, {
      x: GAME_WIDTH / 2, y: 675, label: 'TITLE', icon: 'back',
      width: 100, height: 30, onPress: this.handleSpace,
    });
    // Tap anywhere else still restarts, but don't double-fire the buttons.
    this.handlePointer = (pointer) => {
      if (Phaser.Geom.Rectangle.Contains(this.titleRect, pointer.x, pointer.y)) return;
      if (Phaser.Geom.Rectangle.Contains(this.swimAgainRect, pointer.x, pointer.y)) return;
      this.handleEnter();
    };
    this.input.on('pointerdown', this.handlePointer, this);

    // Clean up on shutdown
    this.events.once('shutdown', () => {
      this.input.keyboard.off('keydown-ENTER', this.handleEnter, this);
      this.input.keyboard.off('keydown-SPACE', this.handleSpace, this);
      this.input.off('pointerdown', this.handlePointer, this);
    });
  }

  displayHighScores(save, top) {
    const scores = save ? save.getHighScores() : [];
    this.add.text(GAME_WIDTH / 2, top, 'TOP SWIMMERS', {
      fontSize: '13px', fontFamily: 'Bungee', color: '#44ffff',
    }).setOrigin(0.5);

    if (scores.length === 0) {
      this.add.text(GAME_WIDTH / 2, top + 24, 'No records yet', {
        fontSize: '11px', fontFamily: 'monospace', color: '#777777',
      }).setOrigin(0.5);
      return;
    }

    scores.slice(0, 5).forEach((entry, i) => {
      const name = (CHARACTERS[entry.character] || CHARACTERS.happy).name;
      this.add.text(GAME_WIDTH / 2, top + 24 + i * 20,
        `${i + 1}. ${String(entry.score).padStart(7, '0')}   ${name.padEnd(8)}  ★${entry.stars}  ${entry.date}`, {
          fontSize: '11px', fontFamily: 'monospace',
          color: i === 0 ? '#ffff88' : '#aaaaaa',
        }).setOrigin(0.5);
    });
  }

  update() {
    this.bg.tilePositionY -= 0.3;
  }
}
