import { GAME_WIDTH, GAME_HEIGHT, STAGES, CHARACTERS } from '../config.js';
import { getRunState, startRun } from '../utils/RunState.js';

const ROW_START = 160;
const ROW_GAP = 78;
const PAGE_SIZE = 5;
const PAGE_COUNT = Math.ceil(STAGES.length / PAGE_SIZE);

export class StageSelectScene extends Phaser.Scene {
  constructor() {
    super('StageSelectScene');
  }

  create() {
    this.save = this.registry.get('save');
    this.audio = this.registry.get('audio');
    this.unlocked = this.save.getUnlockedStages();
    this.selected = 0;
    this.page = 0;
    this.musicTrack = null;

    this.bg = this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'bgTile').setOrigin(0, 0);

    this.add.text(GAME_WIDTH / 2, 55, 'STAGE SELECT', {
      fontSize: '30px', fontFamily: 'Bungee', color: '#ffff88',
    }).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 92, 'UP/DOWN select  •  LEFT/RIGHT page  •  ENTER to swim  •  ESC back', {
      fontSize: '10px', fontFamily: 'monospace', color: '#aaaaaa',
    }).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 112, `★ ${this.save.getTotalStars()}/${STAGES.length * 3} earned`, {
      fontSize: '12px', fontFamily: 'Audiowide', color: '#ffdd44',
    }).setOrigin(0.5);

    // Page controls (created before buildRows, which updates pageText)
    const pageY = 610;
    this.pageText = this.add.text(GAME_WIDTH / 2, pageY, '', {
      fontSize: '13px', fontFamily: 'Audiowide', color: '#88ffcc',
    }).setOrigin(0.5);

    this.rowContainer = this.add.container(0, 0);
    this.selector = this.add.graphics();
    this.buildRows();

    const prev = this.add.text(70, pageY, '◀', {
      fontSize: '24px', fontFamily: 'monospace', color: '#ffffff',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    prev.on('pointerdown', () => this.changePage(-1));

    const next = this.add.text(GAME_WIDTH - 70, pageY, '▶', {
      fontSize: '24px', fontFamily: 'monospace', color: '#ffffff',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    next.on('pointerdown', () => this.changePage(1));

    const back = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 40, 'Tap here or press ESC to go back', {
      fontSize: '13px', fontFamily: 'monospace', color: '#ffff88',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    back.on('pointerdown', this.goBack, this);

    this.input.keyboard.on('keydown-UP', this.prevRow, this);
    this.input.keyboard.on('keydown-DOWN', this.nextRow, this);
    this.input.keyboard.on('keydown-LEFT', this.prevPage, this);
    this.input.keyboard.on('keydown-RIGHT', this.nextPage, this);
    this.input.keyboard.on('keydown-ENTER', this.confirm, this);
    this.input.keyboard.on('keydown-ESC', this.goBack, this);

    this.events.once('shutdown', () => {
      this.input.keyboard.off('keydown-UP', this.prevRow, this);
      this.input.keyboard.off('keydown-DOWN', this.nextRow, this);
      this.input.keyboard.off('keydown-LEFT', this.prevPage, this);
      this.input.keyboard.off('keydown-RIGHT', this.nextPage, this);
      this.input.keyboard.off('keydown-ENTER', this.confirm, this);
      this.input.keyboard.off('keydown-ESC', this.goBack, this);
    });

    this.renderSelection();
  }

  buildRows() {
    this.rowContainer.removeAll(true);
    const end = Math.min(STAGES.length, (this.page + 1) * PAGE_SIZE);

    for (let i = this.page * PAGE_SIZE; i < end; i++) {
      this.buildRow(STAGES[i], i);
    }
    this.pageText.setText(`PAGE ${this.page + 1}/${PAGE_COUNT}`);
  }

  buildRow(stage, i) {
    const y = ROW_START + (i - this.page * PAGE_SIZE) * ROW_GAP;
    const locked = i >= this.unlocked;
    const rec = this.save.getStageRecord(i);
    const items = [];

    const panel = this.add.rectangle(GAME_WIDTH / 2, y, 400, 68, 0x000000, 0.45);
    panel.setStrokeStyle(1, locked ? 0x555555 : stage.color, 0.8);
    items.push(panel);

    items.push(this.add.text(55, y - 20, `${i + 1}. ${stage.name}`, {
      fontSize: '16px', fontFamily: 'Bungee', color: locked ? '#777777' : '#ffffff',
    }).setOrigin(0, 0.5));

    // Star rating + par time
    for (let s = 0; s < 3; s++) {
      items.push(this.add.image(62 + s * 20, y + 16, s < rec.stars ? 'starFull' : 'starEmpty')
        .setScale(0.35).setAlpha(locked ? 0.4 : 1));
    }

    items.push(this.add.text(GAME_WIDTH - 55, y + 16,
      locked ? 'LOCKED' : `${this.formatTime(rec.bestTime)}  /  par ${this.formatTime(stage.parTime)}`, {
        fontSize: '11px', fontFamily: 'Audiowide', color: locked ? '#777777' : '#88ffaa',
      }).setOrigin(1, 0.5));

    const zone = this.add.zone(GAME_WIDTH / 2, y, 400, 68).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => {
      this.setSelected(i);
      this.launch(i);
    });
    items.push(zone);

    this.rowContainer.add(items);
  }

  formatTime(seconds) {
    if (seconds === null || seconds === undefined) return '--:--';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${String(secs).padStart(2, '0')}`;
  }

  setSelected(i) {
    this.selected = (i + STAGES.length) % STAGES.length;
    const p = Math.floor(this.selected / PAGE_SIZE);
    if (p !== this.page) {
      this.page = p;
      this.buildRows();
    }
    this.renderSelection();
  }

  prevRow() { this.setSelected(this.selected - 1); }
  nextRow() { this.setSelected(this.selected + 1); }
  prevPage() { this.changePage(-1); }
  nextPage() { this.changePage(1); }
  confirm() { this.launch(this.selected); }

  changePage(dir) {
    const page = (this.page + dir + PAGE_COUNT) % PAGE_COUNT;
    if (page === this.page) return;
    this.page = page;
    this.selected = Math.min(page * PAGE_SIZE, STAGES.length - 1);
    this.buildRows();
    this.renderSelection();
    if (this.audio) this.audio.playSfx('sfxMenuMove', { volume: 0.3 });
  }

  renderSelection() {
    const y = ROW_START + (this.selected - this.page * PAGE_SIZE) * ROW_GAP;
    this.selector.clear();
    this.selector.lineStyle(2, 0xffff88, 0.9);
    this.selector.strokeRoundedRect(GAME_WIDTH / 2 - 202, y - 36, 404, 72, 6);
    this.playStageMusic();
  }

  /** Preview the highlighted stage's theme. Arranged cues loop here (menu only). */
  playStageMusic() {
    const track = STAGES[this.selected]?.musicTrack || 'title';
    if (track === this.musicTrack) return;
    this.musicTrack = track;
    if (this.audio) this.audio.playMusic(track, { loop: true });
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

    if (this.audio) this.audio.playSfx('sfxMenuSelect', { volume: 0.45 });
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
