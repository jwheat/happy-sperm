import { GAME_WIDTH, GAME_HEIGHT, STAGES, POWERUP_TYPES } from '../config.js';
import { evaluateStage, starString, nextStarText } from '../utils/Rating.js';

const POWERUP_BAR_COLORS = {
  speedBoost: 0x44ff44,
  rapidFire:  0xff4444,
  shield:     0x4488ff,
  tripleShot: 0xff44ff,
};

const POWERUP_LABELS = {
  speedBoost: 'SPD',
  rapidFire:  'RAP',
  shield:     'SHD',
  tripleShot: 'TRI',
};

const POWERUP_CONFIG_KEYS = {
  speedBoost: 'SPEED_BOOST',
  rapidFire:  'RAPID_FIRE',
  shield:     'SHIELD',
  tripleShot: 'TRIPLE_SHOT',
};

const BAR_WIDTH = 100;
const BAR_HEIGHT = 8;
const BAR_SPACING = 14;
const BAR_TOP = 40;

export class HudScene extends Phaser.Scene {
  constructor() {
    super('HudScene');
  }

  init(data) {
    this.gameScene = data.gameScene || this.scene.get('GameScene');
    this.currentStage = data.stage || 0;
  }

  create() {
    this.save = this.registry.get('save');
    this.ratingTimer = 0;

    // Semi-transparent background panel behind top HUD
    this.hudBg = this.add.rectangle(0, 0, GAME_WIDTH, 36, 0x000000, 0.45)
      .setOrigin(0, 0);

    const textStyle = {
      fontSize: '14px',
      fontFamily: 'Audiowide',
      color: '#ffffff',
    };

    // Score
    this.scoreText = this.add.text(10, 8, '000000', textStyle);

    // Lives (sperm icons — use character-specific texture)
    const charId = this.gameScene.characterId || 'happy';
    this.livesIcons = [];
    this.maxLives = 5; // max we'll ever show
    for (let i = 0; i < this.maxLives; i++) {
      const icon = this.add.image(
        GAME_WIDTH - 12 - i * 20, 16, `player_${charId}`
      ).setScale(0.35).setOrigin(1, 0.5);
      icon.setVisible(false);
      this.livesIcons.push(icon);
    }

    // Stage name
    const stage = STAGES[this.currentStage] || STAGES[0];
    this.stageText = this.add.text(GAME_WIDTH / 2, 8, stage.name, {
      ...textStyle,
      color: '#ffff88',
    }).setOrigin(0.5, 0);

    // Progress bar (distance through stage)
    this.progressBg = this.add.rectangle(GAME_WIDTH / 2, 28, 200, 6, 0x333333)
      .setOrigin(0.5, 0.5);
    this.progressBar = this.add.rectangle(
      GAME_WIDTH / 2 - 100, 28, 0, 6, 0x44ff44
    ).setOrigin(0, 0.5);

    // Powerup timer bars
    this.powerupBarsBg = this.add.rectangle(0, 34, 140, 4 * BAR_SPACING + 4, 0x000000, 0.45)
      .setOrigin(0, 0).setAlpha(0);
    this.powerupBars = {};
    const barKeys = ['speedBoost', 'rapidFire', 'shield', 'tripleShot'];
    barKeys.forEach((key, i) => {
      const y = BAR_TOP + i * BAR_SPACING;
      const label = this.add.text(8, y, POWERUP_LABELS[key], {
        fontSize: '9px',
        fontFamily: 'monospace',
        color: '#' + POWERUP_BAR_COLORS[key].toString(16).padStart(6, '0'),
      }).setOrigin(0, 0.5).setAlpha(0);

      const bg = this.add.rectangle(32, y, BAR_WIDTH, BAR_HEIGHT, 0x222222)
        .setOrigin(0, 0.5).setAlpha(0);
      const fill = this.add.rectangle(32, y, BAR_WIDTH, BAR_HEIGHT, POWERUP_BAR_COLORS[key])
        .setOrigin(0, 0.5).setAlpha(0);

      this.powerupBars[key] = { label, bg, fill, active: false };
    });

    // Live star-rating progress
    this.starText = this.add.text(GAME_WIDTH - 10, 44, '', {
      fontSize: '11px',
      fontFamily: 'Audiowide',
      color: '#ffdd44',
    }).setOrigin(1, 0);
    this.starHintText = this.add.text(GAME_WIDTH - 10, 60, '', {
      fontSize: '9px',
      fontFamily: 'monospace',
      color: '#aaaaaa',
    }).setOrigin(1, 0);

    // Zone warning indicator
    this.zoneText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 50, '', {
      fontSize: '14px',
      fontFamily: 'Audiowide',
      color: '#ffaa33',
      fontStyle: 'bold',
    }).setOrigin(0.5).setAlpha(0);

    // Center message
    this.messageText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.35, '', {
      fontSize: '24px',
      fontFamily: 'monospace',
      color: '#ffff44',
      fontStyle: 'bold',
    }).setOrigin(0.5).setAlpha(0);

    // Stage timer
    this.timerText = this.add.text(GAME_WIDTH - 10, GAME_HEIGHT - 24, '0:00', {
      fontSize: '14px',
      fontFamily: 'monospace',
      color: '#aaaaaa',
    }).setOrigin(1, 0);

    // Named handler functions so we can remove them later
    const gs = this.gameScene;

    this.onScoreChanged = (score) => {
      this.scoreText.setText(String(score).padStart(8, '0'));
    };

    this.onLivesChanged = (lives) => {
      for (let i = 0; i < this.maxLives; i++) {
        this.livesIcons[i].setVisible(i < lives);
      }
      // Tint last life red as a warning
      if (lives === 1) {
        this.livesIcons[0].setTint(0xff4444);
      } else {
        this.livesIcons.forEach((icon) => icon.clearTint());
      }
    };

    this.onProgressChanged = (pct) => {
      const width = Math.min(pct, 1) * 200;
      this.progressBar.setSize(width, 6);
    };

    this.onShowMessage = (msg) => {
      this.showMessage(msg);
    };

    this.onPowerupChanged = () => {
      // handled in update
    };

    this.onTimerChanged = (stageTime, totalTime) => {
      const mins = Math.floor(stageTime / 60);
      const secs = Math.floor(stageTime % 60);
      this.timerText.setText(`${mins}:${String(secs).padStart(2, '0')}`);
    };

    this.onZoneChanged = (zone) => {
      if (zone === 'SLOW') {
        this.zoneText.setText('~ SLOW ZONE ~').setColor('#ddaa33').setAlpha(1);
      } else if (zone === 'TURBULENT') {
        this.zoneText.setText('~ TURBULENCE ~').setColor('#6699ff').setAlpha(1);
      } else {
        // Fade out when leaving zone
        this.tweens.add({
          targets: this.zoneText,
          alpha: 0,
          duration: 300,
        });
      }
    };

    gs.events.on('scoreChanged', this.onScoreChanged);
    gs.events.on('livesChanged', this.onLivesChanged);
    gs.events.on('progressChanged', this.onProgressChanged);
    gs.events.on('showMessage', this.onShowMessage);
    gs.events.on('powerupChanged', this.onPowerupChanged);
    gs.events.on('timerChanged', this.onTimerChanged);
    gs.events.on('zoneChanged', this.onZoneChanged);

    // Clean up listeners on GameScene's emitter when HudScene shuts down
    this.events.once('shutdown', () => {
      gs.events.off('scoreChanged', this.onScoreChanged);
      gs.events.off('livesChanged', this.onLivesChanged);
      gs.events.off('progressChanged', this.onProgressChanged);
      gs.events.off('showMessage', this.onShowMessage);
      gs.events.off('powerupChanged', this.onPowerupChanged);
      gs.events.off('timerChanged', this.onTimerChanged);
      gs.events.off('zoneChanged', this.onZoneChanged);
    });

    // Set initial lives display
    if (gs.lives !== undefined) {
      this.onLivesChanged(gs.lives);
    }

    // Stage entrance animation + intro card (best stars / time / par)
    this.showMessage(stage.name);
    this.showStageIntro(stage);
  }

  /** Brief card showing the stage's saved best rating and par time. */
  showStageIntro(stage) {
    const rec = this.save ? this.save.getStageRecord(this.currentStage)
      : { stars: 0, bestTime: null };
    const par = stage.parTime || 90;

    const card = this.add.container(GAME_WIDTH / 2, GAME_HEIGHT * 0.2);
    const bg = this.add.rectangle(0, 18, 360, 92, 0x000000, 0.65)
      .setStrokeStyle(1, 0xffff88, 0.5);
    const title = this.add.text(0, -14, `STAGE ${this.currentStage + 1} — ${stage.name}`, {
      fontSize: '16px', fontFamily: 'Bungee', color: '#ffff88',
    }).setOrigin(0.5);
    const best = this.add.text(0, 12,
      `BEST  ${starString(rec.stars)}   ${rec.bestTime ? this.formatTime(rec.bestTime) : '--:--'}`, {
        fontSize: '13px', fontFamily: 'Audiowide', color: '#88ffaa',
      }).setOrigin(0.5);
    const parText = this.add.text(0, 38, `PAR  ${this.formatTime(par)}`, {
      fontSize: '11px', fontFamily: 'monospace', color: '#aaaaaa',
    }).setOrigin(0.5);

    const restY = GAME_HEIGHT * 0.2;
    card.add([bg, title, best, parText]).setY(restY - 90).setAlpha(0);
    this.tweens.add({
      targets: card,
      y: restY,
      alpha: 1,
      duration: 450,
      ease: 'Back.easeOut',
      hold: 1600,
      yoyo: true,
      onComplete: () => card.destroy(),
    });
  }

  formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${String(secs).padStart(2, '0')}`;
  }

  showMessage(text) {
    this.messageText.setText(text).setAlpha(1);
    this.tweens.killTweensOf(this.messageText);
    this.tweens.add({
      targets: this.messageText,
      alpha: 0,
      y: GAME_HEIGHT * 0.3,
      duration: 2000,
      ease: 'Power2',
      onComplete: () => {
        this.messageText.setY(GAME_HEIGHT * 0.35);
      },
    });
  }

  update(time, delta) {
    const gs = this.gameScene;
    if (!gs.player) return;

    const player = gs.player;

    // Live rating progress (throttled — evaluation is cheap but not needed every frame)
    this.ratingTimer += delta;
    if (this.ratingTimer >= 300 && gs.stageStats && gs.stageConfig) {
      this.ratingTimer = 0;
      const rating = evaluateStage(gs.stageStats, gs.stageConfig, gs.realStageTime);
      this.starText.setText(`★ POWER  ${rating.points}/${rating.star3}`);
      this.starHintText.setText(nextStarText(rating));
    }

    // Update powerup timer bars
    for (const key of Object.keys(this.powerupBars)) {
      const bar = this.powerupBars[key];
      const isActive = player.powerups[key];

      if (isActive && player.powerupTimers[key]) {
        const timer = player.powerupTimers[key];
        const elapsed = timer.getElapsed();
        const total = timer.delay;
        const remaining = Math.max(0, 1 - elapsed / total);

        bar.label.setAlpha(1);
        bar.bg.setAlpha(0.6);
        bar.fill.setAlpha(0.9);
        bar.fill.setSize(BAR_WIDTH * remaining, BAR_HEIGHT);

        // Flash when almost expired (last 20%)
        if (remaining < 0.2) {
          bar.fill.setAlpha(Math.sin(elapsed * 0.01) * 0.4 + 0.5);
        }

        bar.active = true;
      } else if (bar.active) {
        // Just expired — hide
        bar.label.setAlpha(0);
        bar.bg.setAlpha(0);
        bar.fill.setAlpha(0);
        bar.active = false;
      }
    }

    // Show/hide powerup panel background
    const anyActive = Object.values(this.powerupBars).some((b) => b.active);
    this.powerupBarsBg.setAlpha(anyActive ? 1 : 0);
  }
}
