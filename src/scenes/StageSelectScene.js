import { GAME_WIDTH, GAME_HEIGHT, STAGES, CHARACTERS, MUSIC_CUES } from '../config.js';
import { getRunState, startRun } from '../utils/RunState.js';
import { createBackButton, createPillButton, drawPanel, fadeInScene, transitionTo } from '../utils/UiControls.js';
import { UI, headerStyle, valueStyle, bodyStyle } from '../utils/UiStyle.js';

const CX = GAME_WIDTH / 2;
const PAGE_SIZE = 5;
const PAGE_COUNT = Math.ceil(STAGES.length / PAGE_SIZE);
const ROW_TOP = 222;
const ROW_GAP = 68;
const ROW_H = 62;
const ROW_X = 40;
const ROW_W = 400;
const PAGE_Y = 630;

export class StageSelectScene extends Phaser.Scene {
  constructor() {
    super('StageSelectScene');
  }

  create() {
    fadeInScene(this);
    this.save = this.registry.get('save');
    this.audio = this.registry.get('audio');
    this.unlocked = this.save.getUnlockedStages();
    this.selected = 0;
    this.page = 0;
    this.musicTrack = null;

    this.bg = this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'bgTile').setOrigin(0, 0);

    // Header
    this.add.text(CX, 46, 'STAGE SELECT', headerStyle(26, UI.colors.gold)).setOrigin(0.5);
    this.add.text(CX, 82, 'UP/DOWN select  •  LEFT/RIGHT page  •  ENTER to swim  •  ESC back',
      bodyStyle(12, UI.colors.muted)).setOrigin(0.5);

    // Career-star chip (top-right, clear of the title and back button)
    const chipText = `★ ${this.save.getTotalStars()}/${STAGES.length * 3}`;
    const chipG = this.add.graphics();
    drawPanel(chipG, {
      x: 380, y: 34, w: 80, h: 24, radius: 12,
      fill: UI.hex.bgDeep, fillAlpha: 0.62,
      stroke: 0xffffff, strokeAlpha: 0.14,
    });
    this.add.text(420, 46, chipText, valueStyle(12, UI.colors.gold)).setOrigin(0.5);

    // Preview + rows layers
    this.preview = null;
    this.rowContainer = this.add.container(0, 0);
    this.selector = this.add.graphics().setDepth(3);

    // Pagination
    this.pageText = this.add.text(CX, PAGE_Y, '', valueStyle(13, UI.colors.cyan)).setOrigin(0.5);
    createPillButton(this, {
      x: 112, y: PAGE_Y, width: 52, height: 40, label: '', icon: 'left',
      variant: 'secondary', accent: UI.colors.cyan, fontSize: 12,
      onPress: () => this.changePage(-1), depth: 10,
    });
    createPillButton(this, {
      x: GAME_WIDTH - 112, y: PAGE_Y, width: 52, height: 40, label: '', icon: 'right',
      variant: 'secondary', accent: UI.colors.cyan, fontSize: 12,
      onPress: () => this.changePage(1), depth: 10,
    });

    createBackButton(this, () => this.goBack());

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

    this.buildRows();
    this.renderSelection();
  }

  // --- Rows -------------------------------------------------------------

  buildRows() {
    this.rowContainer.removeAll(true);
    const start = this.page * PAGE_SIZE;
    const end = Math.min(STAGES.length, start + PAGE_SIZE);

    for (let i = start; i < end; i++) {
      this.buildRow(STAGES[i], i, i - start);
    }
    this.pageText.setText(`PAGE ${this.page + 1}/${PAGE_COUNT}`);
  }

  buildRow(stage, i, slot) {
    const top = ROW_TOP + slot * ROW_GAP;
    const locked = i >= this.unlocked;
    const rec = this.save.getStageRecord(i);
    const items = [];

    // Panel + left stage-colour accent
    const g = this.add.graphics();
    drawPanel(g, {
      x: ROW_X, y: top, w: ROW_W, h: ROW_H, radius: 12,
      fill: UI.hex.bgDeep, fillAlpha: locked ? 0.55 : 0.78,
      stroke: 0xffffff, strokeAlpha: locked ? 0.06 : 0.12,
    });
    g.fillStyle(stage.color, locked ? 0.25 : 0.95);
    g.fillRoundedRect(ROW_X + 10, top + 10, 4, ROW_H - 20, 2);
    items.push(g);

    // Line 1: number + name (left), par / LOCKED (right)
    items.push(this.add.text(64, top + 18, `${i + 1}. ${stage.name}`, headerStyle(15,
      locked ? UI.colors.muted : UI.colors.white)).setOrigin(0, 0.5));

    if (locked) {
      items.push(this.add.text(ROW_X + ROW_W - 16, top + 18, 'LOCKED',
        headerStyle(12, UI.colors.muted)).setOrigin(1, 0.5));

      // Line 2: lock glyph + unlock requirement
      const lockG = this.add.graphics();
      this.drawLock(lockG, 73, top + 43, UI.colors.muted);
      items.push(lockG);
      items.push(this.add.text(88, top + 43, `Clear Stage ${i} to unlock`,
        bodyStyle(12, UI.colors.muted)).setOrigin(0, 0.5));
    } else {
      items.push(this.add.text(ROW_X + ROW_W - 16, top + 18, `PAR ${this.formatTime(stage.parTime)}`,
        bodyStyle(12, UI.colors.muted)).setOrigin(1, 0.5));

      // Line 2: earned stars + best time
      for (let s = 0; s < 3; s++) {
        items.push(this.add.image(72 + s * 18, top + 43, s < rec.stars ? 'starFull' : 'starEmpty')
          .setScale(0.32).setAlpha(s < rec.stars ? 1 : 0.4));
      }
      items.push(this.add.text(124, top + 43,
        `BEST ${rec.bestTime ? this.formatTime(rec.bestTime) : '--:--'}`,
        bodyStyle(12, UI.colors.secondary)).setOrigin(0, 0.5));
    }

    // Interaction
    const zone = this.add.zone(CX, top + ROW_H / 2, ROW_W, ROW_H)
      .setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => {
      this.setSelected(i);
      if (locked) {
        this.flashMessage(`Clear Stage ${i} to unlock`);
      } else {
        this.launch(i);
      }
    });
    items.push(zone);

    this.rowContainer.add(items);
  }

  drawLock(g, cx, cy, color) {
    const css = Phaser.Display.Color.HexStringToColor(color).color;
    g.lineStyle(2, css, 1);
    g.beginPath();
    g.arc(cx, cy - 2, 4.5, Math.PI, Math.PI * 2, false);
    g.strokePath();
    g.fillStyle(css, 1);
    g.fillRoundedRect(cx - 7, cy - 2, 14, 11, 3);
  }

  formatTime(seconds) {
    if (seconds === null || seconds === undefined) return '--:--';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${String(secs).padStart(2, '0')}`;
  }

  // --- Selection preview ------------------------------------------------

  refreshPreview() {
    if (this.preview) this.preview.destroy(true);

    const i = this.selected;
    const stage = STAGES[i];
    const locked = i >= this.unlocked;
    const rec = this.save.getStageRecord(i);

    const x = 40;
    const y = 114;
    const w = 400;
    const h = 92;
    const items = [];

    const g = this.add.graphics();
    drawPanel(g, {
      x, y, w, h, radius: 12,
      fill: UI.hex.surface, fillAlpha: 0.82,
      stroke: stage.color, strokeAlpha: locked ? 0.25 : 0.55, highlight: true,
    });

    // Stage palette thumbnail
    const tx = 54;
    const ty = 130;
    const ts = 60;
    g.fillStyle(stage.bgColor, 1);
    g.fillRoundedRect(tx, ty, ts, ts, 10);
    g.fillStyle(stage.color, locked ? 0.16 : 0.35);
    g.fillCircle(tx + 18, ty + 18, 9);
    g.fillCircle(tx + 42, ty + 38, 11);
    g.fillCircle(tx + 20, ty + 46, 5);
    g.lineStyle(1.5, stage.color, locked ? 0.35 : 0.9);
    g.strokeRoundedRect(tx, ty, ts, ts, 10);
    if (locked) this.drawLock(g, tx + ts / 2, ty + ts / 2 + 2, UI.colors.muted);
    items.push(g);

    // Kicker + name
    items.push(this.add.text(128, 132, `STAGE ${i + 1}`, headerStyle(12, UI.colors.gold))
      .setOrigin(0, 0.5));
    items.push(this.add.text(128, 152, stage.name, headerStyle(17,
      locked ? UI.colors.muted : UI.colors.white)).setOrigin(0, 0.5));

    // Music cue / unlock hint
    if (locked) {
      items.push(this.add.text(128, 174, `Clear Stage ${i} to unlock`,
        bodyStyle(12, UI.colors.muted)).setOrigin(0, 0.5));
    } else {
      const cue = MUSIC_CUES[stage.cuePowerup];
      const cueLabel = cue ? cue.label.charAt(0) + cue.label.slice(1).toLowerCase() : '—';
      items.push(this.add.text(128, 174, `Music cue: ${cueLabel}`,
        bodyStyle(12, UI.colors.secondary)).setOrigin(0, 0.5));
    }

    // Right block: stars + best time + par (or LOCKED)
    const right = x + w - 18; // 422
    if (locked) {
      items.push(this.add.text(right, 152, 'LOCKED', headerStyle(12, UI.colors.muted))
        .setOrigin(1, 0.5));
    } else {
      for (let s = 0; s < 3; s++) {
        const star = this.add.image(right - 6 - (2 - s) * 14, 138,
          s < rec.stars ? 'starFull' : 'starEmpty').setScale(0.28)
          .setAlpha(s < rec.stars ? 1 : 0.4);
        items.push(star);
      }
      items.push(this.add.text(right, 160, rec.bestTime ? this.formatTime(rec.bestTime) : '--:--',
        valueStyle(15, UI.colors.white)).setOrigin(1, 0.5));
      items.push(this.add.text(right, 180, `PAR ${this.formatTime(stage.parTime)}`,
        bodyStyle(12, UI.colors.muted)).setOrigin(1, 0.5));
    }

    this.preview = this.add.container(0, 0, items).setDepth(1);
  }

  // --- Navigation -------------------------------------------------------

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
    const slot = this.selected - this.page * PAGE_SIZE;
    const top = ROW_TOP + slot * ROW_GAP;
    this.selector.clear();
    drawPanel(this.selector, {
      x: ROW_X - 4, y: top - 3, w: ROW_W + 8, h: ROW_H + 6, radius: 14,
      fill: 0xffffff, fillAlpha: 0.03,
      stroke: UI.hex.focus, strokeAlpha: 0.95, strokeWidth: 2,
    });
    this.refreshPreview();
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
    transitionTo(this, 'GameScene', { stage: i, score: 0, lives: ch.lives, character: id });
  }

  flashMessage(text) {
    const msg = this.add.text(CX, 594, text, headerStyle(12, UI.colors.red))
      .setOrigin(0.5).setDepth(20);
    this.tweens.add({
      targets: msg, alpha: 0, y: 584, duration: 1300,
      onComplete: () => msg.destroy(),
    });
  }

  goBack() {
    transitionTo(this, 'TitleScene');
  }

  update() {
    this.bg.tilePositionY -= 0.4;
  }
}
