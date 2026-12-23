import { GAME_WIDTH, GAME_HEIGHT, STAGES, CHARACTERS } from '../config.js';
import { getRunState, startRun } from '../utils/RunState.js';

const ROW_START = 140;
const ROW_GAP = 78;

export class StageSelectScene extends Phaser.Scene {
  constructor() {
    super('StageSelectScene');
  }

  create() {
    this.save = this.registry.get('save');
    this.audio = this.registry.get('audio');
    this.unlocked = this.save.getUnlockedStages();
    this.selected = 0;

    this.bg = this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'bgTile').setOrigin(0, 0);

    this.add.text(GAME_WIDTH / 2, 55, 'STAGE SELECT', {
      fontSize: '30px', fontFamily: 'Bungee', color: '#ffff88',
    }).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 92, 'UP/DOWN select  •  ENTER to swim  •  ESC back', {
      fontSize: '11px', fontFamily: 'monospace', color: '#aaaaaa',
    }).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 112, `★ ${this.save.getTotalStars()}/${STAGES.length * 3} earned`, {
      fontSize: '12px', fontFamily: 'Audiowide', color: '#ffdd44',
    }).setOrigin(0.5);

    STAGES.forEach((stage, i) => this.buildRow(stage, i));

    this.selector = this.add.graphics();

    const back = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 40, 'Tap here or press ESC to go back', {
      fontSize: '13px', fontFamily: 'monospace', color: '#ffff88',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    back.on('pointerdown', this.goBack, this);

    this.input.keyboard.on('keydown-UP', this.prevRow, this);
    this.input.keyboard.on('keydown-DOWN', this.nextRow, this);
    this.input.keyboard.on('keydown-ENTER', this.confirm, this);
    this.input.keyboard.on('keydown-ESC', this.goBack, this);

    this.events.once('shutdown', () => {
      this.input.keyboard.off('keydown-UP', this.prevRow, this);
      this.input.keyboard.off('keydown-DOWN', this.nextRow, this);
      this.input.keyboard.off('keydown-ENTER', this.confirm, this);
      this.input.keyboard.off('keydown-ESC', this.goBack, this);
    });

    this.renderSelection();
  }

  buildRow(stage, i) {
    const y = ROW_START + i * ROW_GAP;
    const locked = i >= this.unlocked;
    const rec = this.save.getStageRecord(i);

    const panel = this.add.rectangle(GAME_WIDTH / 2, y, 400, 68, 0x000000, 0.45);
    panel.setStrokeStyle(1, locked ? 0x555555 : stage.color, 0.8);

    this.add.text(55, y - 20, `${i + 1}. ${stage.name}`, {
      fontSize: '16px', fontFamily: 'Bungee', color: locked ? '#777777' : '#ffffff',
    }).setOrigin(0, 0.5);

    // Star rating (Phase 1 fills these in)
    for (let s = 0; s < 3; s++) {
      this.add.image(62 + s * 20, y + 16, s < rec.stars ? 'starFull' : 'starEmpty')
        .setScale(0.35).setAlpha(locked ? 0.4 : 1);
    }

    this.add.text(GAME_WIDTH - 55, y + 16, locked ? 'LOCKED' : this.formatTime(rec.bestTime), {
      fontSize: '12px', fontFamily: 'Audiowide', color: locked ? '#777777' : '#88ffaa',
    }).setOrigin(1, 0.5);

    const zone = this.add.zone(GAME_WIDTH / 2, y, 400, 68).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => {
      this.selected = i;
      this.renderSelection();
      this.launch(i);
    });
  }

  formatTime(seconds) {
    if (seconds === null || seconds === undefined) return '--:--';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${String(secs).padStart(2, '0')}`;
  }

  prevRow() { this.selected = (this.selected - 1 + STAGES.length) % STAGES.length; this.renderSelection(); }
  nextRow() { this.selected = (this.selected + 1) % STAGES.length; this.renderSelection(); }
  confirm() { this.launch(this.selected); }

  renderSelection() {
    const y = ROW_START + this.selected * ROW_GAP;
    this.selector.clear();
    this.selector.lineStyle(2, 0xffff88, 0.9);
    this.selector.strokeRoundedRect(GAME_WIDTH / 2 - 202, y - 36, 404, 72, 6);
  }

  launch(i) {
    if (i >= this.unlocked) {
      this.flashMessage('Clear earlier stages to unlock');
      return;
    }

    const run = getRunState(this);
    const id = run.character || 'happy';
    const ch = CHARACTERS[id] || CHARACTERS.happy;
    startRun(this, {
      stage: i,
      character: id,
      lives: ch.lives,
      difficulty: this.save.getSetting('difficulty'),
    });

    if (this.audio) this.audio.playSfx('sfxPowerup', { volume: 0.4 });
    this.scene.start('GameScene', { stage: i, score: 0, lives: ch.lives, character: id });
  }

  flashMessage(text) {
    const msg = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 80, text, {
      fontSize: '13px', fontFamily: 'Bungee', color: '#ff8888',
    }).setOrigin(0.5);
    this.tweens.add({
      targets: msg, alpha: 0, y: GAME_HEIGHT - 100, duration: 1200,
      onComplete: () => msg.destroy(),
    });
  }

  goBack() {
    this.scene.start('TitleScene');
  }

  update() {
    this.bg.tilePositionY -= 0.4;
  }
}
