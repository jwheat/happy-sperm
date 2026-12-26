import { GAME_WIDTH, GAME_HEIGHT, STAGES } from '../config.js';
import { patchRunState } from '../utils/RunState.js';
import { evaluateStage, nextStarText } from '../utils/Rating.js';
import { Fx } from '../utils/Fx.js';
import { UI, headerStyle } from '../utils/UiStyle.js';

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
    const clearedStage = STAGES[this.nextStage - 1] || STAGES[0];
    const nextStage = STAGES[this.nextStage];

    // Plain background
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x1a0a2e);

    // Title
    this.add.text(GAME_WIDTH / 2, 52, this.finale ? 'FERTILIZED!' : clearedStage.name,
      headerStyle(this.finale ? 34 : 28, this.finale ? UI.colors.gold : UI.colors.green)
    ).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, 90, this.finale ? 'THE EGG IS YOURS!' : 'CLEARED!', {
      fontSize: '18px',
      fontFamily: 'Bungee',
      color: '#88ff88',
    }).setOrigin(0.5);

    // Star rating
    const rating = this.getRating(clearedStage);
    this.displayStars(rating, GAME_WIDTH / 2, 148);

    // Star power + actionable next-star hint
    this.add.text(GAME_WIDTH / 2, 185, `STAR POWER  ${rating.points}/${rating.star3}`, {
      fontSize: '13px', fontFamily: 'Audiowide', color: '#ffdd44',
    }).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 205, nextStarText(rating), {
      fontSize: '12px', fontFamily: UI.fonts.body, color: UI.colors.muted,
    }).setOrigin(0.5);

    // Stats panel
    const panelTop = 222;
    this.add.rectangle(GAME_WIDTH / 2, panelTop + 90, 340, 190, 0x000000, 0.4).setOrigin(0.5);

    const labelStyle = { fontSize: '13px', fontFamily: UI.fonts.body, color: UI.colors.secondary };
    const statValueStyle = { fontSize: '13px', fontFamily: UI.fonts.numerics, color: UI.colors.white };

    const statRows = [
      ['Enemies Killed', `${this.stats.enemiesKilled || 0}`],
      ['Powerups Collected', `${this.stats.powerupsCollected || 0}`],
      ['Distance Traveled', `${Math.floor((this.stats.distanceTraveled || 0) / 100)}m`],
      ['Stage Time', this.formatTime(this.stageTime)],
      ['Stage Score', `${this.stats.stageScore || 0}`],
    ];

    statRows.forEach(([label, value], i) => {
      const y = panelTop + 12 + i * 34;
      this.add.text(GAME_WIDTH / 2 - 155, y, label, labelStyle);
      this.add.text(GAME_WIDTH / 2 + 155, y, value, statValueStyle).setOrigin(1, 0);
    });

    // Total score and lives
    const bottomY = panelTop + 200;
    this.add.text(GAME_WIDTH / 2, bottomY, `Total: ${String(this.score).padStart(6, '0')}`, {
      fontSize: '18px', fontFamily: UI.fonts.numerics, color: UI.colors.gold,
    }).setOrigin(0.5);

    const livesY = bottomY + 30;
    this.add.text(GAME_WIDTH / 2 - 60, livesY, 'Lives:', {
      fontSize: '13px', fontFamily: UI.fonts.body, color: UI.colors.secondary,
    }).setOrigin(0, 0.5);
    for (let i = 0; i < this.lives; i++) {
      this.add.image(GAME_WIDTH / 2 - 10 + i * 22, livesY, `player_${this.characterId}`)
        .setScale(0.35).setOrigin(0, 0.5);
    }

    // Total stars earned across all stages
    const totalStars = this.save ? this.save.getTotalStars() : 0;
    this.add.text(GAME_WIDTH / 2, bottomY + 62,
      `TOTAL STARS  ★ ${totalStars}/${STAGES.length * 3}`, {
        fontSize: '12px', fontFamily: UI.fonts.numerics, color: UI.colors.gold,
      }).setOrigin(0.5);

    // Next stage / finale note
    const nextLabel = this.finale ? 'Run complete!' : (nextStage ? `Next: ${nextStage.name}` : '');
    if (nextLabel) {
      this.add.text(GAME_WIDTH / 2, bottomY + 86, nextLabel, {
        fontSize: '14px', fontFamily: UI.fonts.display, color: UI.colors.gold,
      }).setOrigin(0.5);
    }

    // Rating objectives breakdown
    this.displayCriteria(rating, 548);

    // Continue prompt
    const promptText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 42,
      this.finale ? 'Tap or Press ENTER for results' : 'Tap or Press ENTER to continue', {
        fontSize: '14px', fontFamily: UI.fonts.body, color: UI.colors.gold,
      }).setOrigin(0.5);

    this.tweens.add({
      targets: promptText,
      alpha: 0.3,
      duration: 600,
      yoyo: true,
      repeat: -1,
    });

    // Star-power fanfare (escalating chime SFX)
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
    const spacing = 50;
    const startX = cx - spacing;

    for (let i = 0; i < 3; i++) {
      const earned = i < rating.stars;
      const star = this.add.image(startX + i * spacing, y, earned ? 'starFull' : 'starEmpty');

      if (earned) {
        // Animate stars popping in with delay, chime + particle burst on landing
        star.setScale(0);
        this.tweens.add({
          targets: star,
          scaleX: 1.2,
          scaleY: 1.2,
          duration: 300,
          delay: 200 + i * 250,
          ease: 'Back.easeOut',
          onComplete: () => {
            this.tweens.add({
              targets: star,
              scaleX: 1,
              scaleY: 1,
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
  }

  displayCriteria(rating, top) {
    this.add.text(GAME_WIDTH / 2, top - 18, 'STAR OBJECTIVES', {
      fontSize: '12px', fontFamily: UI.fonts.display, color: UI.colors.cyan,
    }).setOrigin(0.5);

    rating.criteria.forEach((row, i) => {
      const y = top + i * 17;
      const full = row.points >= row.max;
      const color = full ? UI.colors.green : UI.colors.secondary;
      this.add.text(72, y, `${row.label} (${row.detail})`, {
        fontSize: '12px', fontFamily: UI.fonts.body, color,
      }).setOrigin(0, 0.5);
      this.add.text(GAME_WIDTH - 72, y, `+${row.points}/${row.max}`, {
        fontSize: '12px', fontFamily: UI.fonts.numerics, color,
      }).setOrigin(1, 0.5);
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
      this.scene.start('GameOverScene', {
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
      this.scene.start('BonusRoundScene', data);
    } else {
      this.scene.start('GameScene', data);
    }
  }
}
