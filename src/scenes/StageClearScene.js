import { GAME_WIDTH, GAME_HEIGHT, STAGES } from '../config.js';
import { patchRunState } from '../utils/RunState.js';
import { evaluateStage, nextStarText } from '../utils/Rating.js';
import { Fx } from '../utils/Fx.js';
import { UI, headerStyle, valueStyle, bodyStyle } from '../utils/UiStyle.js';
import { drawPanel, fadeInScene, transitionTo } from '../utils/UiControls.js';

const CX = GAME_WIDTH / 2;
const CARD_X = 56;
const CARD_W = 368;

export class StageClearScene extends Phaser.Scene {
  constructor() {
    super('StageClearScene');
  }

  init(data) {
    this.nextStage = data.stage;
    this.score = data.score;
    this.lives = data.lives;
    this.totalTime = data.totalTime || 0;
    this.stageTime = data.stageTime || 0;
    this.stats = data.stats || {};
    this.characterId = data.character || 'happy';
    this.rating = data.rating || null;
    this.finale = !!data.finale;
    this.save = this.registry.get('save');
    this.audio = this.registry.get('audio');
    this.fx = new Fx(this);
    this.advanced = false;
  }

  create() {
    fadeInScene(this);
    const clearedStage = STAGES[this.nextStage - 1] || STAGES[0];
    const nextStage = STAGES[this.nextStage];

    // Backdrop (matches the rest of the menus, softened with a veil)
    this.bg = this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'bgTile').setOrigin(0, 0);
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x0c0618, 0.6).setOrigin(0, 0);

    // --- Header ---
    this.add.text(CX, 38, `STAGE ${this.nextStage}`, headerStyle(12, UI.colors.gold))
      .setOrigin(0.5);
    this.add.text(CX, 66, this.finale ? 'FERTILIZED!' : clearedStage.name,
      headerStyle(this.finale ? 32 : 28, this.finale ? UI.colors.gold : UI.colors.white)
    ).setOrigin(0.5);
    this.add.text(CX, 96, this.finale ? 'THE EGG IS YOURS!' : 'STAGE CLEARED!',
      headerStyle(14, UI.colors.green)).setOrigin(0.5);

    // --- Star rating ---
    const rating = this.getRating(clearedStage);
    this.displayStars(rating, CX, 140);

    // Star power + actionable next-star hint
    this.add.text(CX, 180, `STAR POWER ${rating.points}/${rating.star3}`,
      valueStyle(13, UI.colors.gold)).setOrigin(0.5);
    this.add.text(CX, 200, nextStarText(rating),
      bodyStyle(12, UI.colors.muted)).setOrigin(0.5);

    // --- Stats card ---
    const statsTop = 218;
    const statsH = 162;
    const cards = this.add.graphics();
    drawPanel(cards, {
      x: CARD_X, y: statsTop, w: CARD_W, h: statsH, radius: 12,
      fill: UI.hex.surface, fillAlpha: 0.78,
      stroke: 0xffffff, strokeAlpha: 0.12, highlight: true,
    });

    const statRows = [
      ['Enemies Killed', `${this.stats.enemiesKilled || 0}`],
      ['Powerups Collected', `${this.stats.powerupsCollected || 0}`],
      ['Distance Traveled', `${Math.floor((this.stats.distanceTraveled || 0) / 100)}m`],
      ['Stage Time', this.formatTime(this.stageTime)],
      ['Stage Score', `${this.stats.stageScore || 0}`],
    ];
    statRows.forEach(([label, value], i) => {
      const y = statsTop + 24 + i * 29;
      this.add.text(CARD_X + 20, y, label, bodyStyle(13, UI.colors.secondary)).setOrigin(0, 0.5);
      this.add.text(CARD_X + CARD_W - 20, y, value, valueStyle(14, UI.colors.white)).setOrigin(1, 0.5);
      if (i < statRows.length - 1) {
        cards.lineStyle(1, 0xffffff, 0.06);
        cards.lineBetween(CARD_X + 16, y + 14.5, CARD_X + CARD_W - 16, y + 14.5);
      }
    });

    // --- Objectives card ---
    const objTop = 392;
    const objH = 152;
    drawPanel(cards, {
      x: CARD_X, y: objTop, w: CARD_W, h: objH, radius: 12,
      fill: UI.hex.surface, fillAlpha: 0.78,
      stroke: 0xffffff, strokeAlpha: 0.12, highlight: true,
    });
    this.add.text(CARD_X + 20, objTop + 18, 'STAR OBJECTIVES',
      headerStyle(12, UI.colors.cyan)).setOrigin(0, 0.5);
    cards.lineStyle(1, 0xffffff, 0.08);
    cards.lineBetween(CARD_X + 16, objTop + 31, CARD_X + CARD_W - 16, objTop + 31);

    this.displayCriteria(rating, objTop + 46);

    // --- Footer chips: total score / lives / career stars ---
    const chipY = 554;
    const chipH = 48;
    const chips = [
      { x: 56, w: 148, label: 'TOTAL SCORE' },
      { x: 212, w: 96, label: 'LIVES' },
      { x: 316, w: 108, label: 'STARS' },
    ];
    chips.forEach((c) => {
      drawPanel(cards, {
        x: c.x, y: chipY, w: c.w, h: chipH, radius: 10,
        fill: UI.hex.surface, fillAlpha: 0.82,
        stroke: 0xffffff, strokeAlpha: 0.12,
      });
      this.add.text(c.x + c.w / 2, chipY + 13, c.label, headerStyle(12, UI.colors.muted))
        .setOrigin(0.5);
    });

    // Total score
    this.add.text(56 + 74, chipY + 32, String(this.score).padStart(6, '0'),
      valueStyle(17, UI.colors.gold)).setOrigin(0.5);

    // Lives
    const lifeCount = Math.max(0, Math.min(5, this.lives));
    const lifeSpacing = 12;
    const lifeStart = 212 + 48 - ((lifeCount - 1) * lifeSpacing) / 2;
    for (let i = 0; i < lifeCount; i++) {
      this.add.image(lifeStart + i * lifeSpacing, chipY + 32, `player_${this.characterId}`)
        .setScale(0.3).setOrigin(0.5);
    }

    // Career stars
    const totalStars = this.save ? this.save.getTotalStars() : 0;
    this.add.text(316 + 54, chipY + 32, `★ ${totalStars}/${STAGES.length * 3}`,
      valueStyle(15, UI.colors.gold)).setOrigin(0.5);

    // Next stage / finale note
    const nextLabel = this.finale ? 'Run complete!' : (nextStage ? `NEXT: ${nextStage.name}` : '');
    if (nextLabel) {
      this.add.text(CX, 630, nextLabel, headerStyle(13, UI.colors.gold)).setOrigin(0.5);
    }

    // Continue prompt
    const promptText = this.add.text(CX, 684,
      this.finale ? 'Tap or Press ENTER for results' : 'Tap or Press ENTER to continue',
      bodyStyle(14, UI.colors.gold)).setOrigin(0.5);
    this.tweens.add({
      targets: promptText, alpha: 0.55, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });

    // Star-power fanfare
    if (this.audio) this.audio.playSfx('sfxFanfare', { volume: 0.45 });

    this.input.keyboard.on('keydown-ENTER', this.advance, this);
    this.input.keyboard.on('keydown-SPACE', this.advance, this);
    this.input.on('pointerdown', this.advance, this);

    this.events.once('shutdown', () => {
      this.input.keyboard.off('keydown-ENTER', this.advance, this);
      this.input.keyboard.off('keydown-SPACE', this.advance, this);
      this.input.off('pointerdown', this.advance, this);
    });
  }

  /** Prefer the rating computed at clear time; fall back to a fresh evaluation. */
  getRating(clearedStage) {
    if (this.rating) return this.rating;
    return evaluateStage(this.stats, clearedStage, this.stageTime);
  }

  displayStars(rating, cx, y) {
    const spacing = 52;
    const startX = cx - spacing;

    for (let i = 0; i < 3; i++) {
      const earned = i < rating.stars;
      if (!earned) {
        this.add.image(startX + i * spacing, y, 'starEmpty')
          .setScale(0.85).setAlpha(0.75);
        continue;
      }

      // Animate stars popping in with delay, chime + particle burst on landing
      const star = this.add.image(startX + i * spacing, y, 'starFull').setScale(0);
      this.tweens.add({
        targets: star,
        scaleX: 1.15,
        scaleY: 1.15,
        duration: 300,
        delay: 200 + i * 250,
        ease: 'Back.easeOut',
        onComplete: () => {
          this.tweens.add({
            targets: star,
            scaleX: 0.95,
            scaleY: 0.95,
            duration: 150,
          });
          if (this.audio) {
            this.audio.playSfx('sfxStar', { volume: 0.35 + i * 0.1, rate: 1 + i * 0.18 });
          }
          this.fx.starBurst(star.x, star.y, 10 + i * 4);
        },
      });
    }
  }

  displayCriteria(rating, top) {
    rating.criteria.forEach((row, i) => {
      const y = top + i * 18;
      const full = row.points >= row.max;
      const color = full ? UI.colors.green : UI.colors.secondary;

      // Status dot
      this.add.circle(CARD_X + 24, y, 3.5, full ? UI.hex.green : UI.hex.raised, 1);
      if (!full) {
        this.add.circle(CARD_X + 24, y, 3.5, UI.hex.raised, 1)
          .setStrokeStyle(1, 0xffffff, 0.3);
      }

      this.add.text(CARD_X + 36, y, `${row.label} (${row.detail})`, {
        ...bodyStyle(12, color),
      }).setOrigin(0, 0.5);
      this.add.text(CARD_X + CARD_W - 20, y, `+${row.points}/${row.max}`,
        valueStyle(12, color)).setOrigin(1, 0.5);
    });
  }

  formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${mins}:${String(secs).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
  }

  advance() {
    if (this.advanced) return;
    this.advanced = true;

    const data = {
      stage: this.nextStage,
      score: this.score,
      lives: this.lives,
      totalTime: this.totalTime,
      character: this.characterId,
    };

    if (this.finale) {
      // Final stage summary leads to the victory screen.
      transitionTo(this, 'GameOverScene', {
        win: true,
        score: this.score,
        stage: STAGES.length - 1,
        totalTime: this.totalTime,
        character: this.characterId,
        stars: this.save ? this.save.getTotalStars() : 0,
      });
      return;
    }

    patchRunState(this, {
      stage: this.nextStage,
      score: this.score,
      lives: this.lives,
      totalTime: this.totalTime,
      character: this.characterId,
    });

    // Bonus round between stages, but not before the final stage (the last
    // STAGES index). The finale path above always wins over this branch.
    if (this.nextStage < STAGES.length - 1) {
      transitionTo(this, 'BonusRoundScene', data);
    } else {
      transitionTo(this, 'GameScene', data);
    }
  }

  update() {
    if (this.bg) this.bg.tilePositionY -= 0.25;
  }
}
