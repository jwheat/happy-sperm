import { GAME_WIDTH, GAME_HEIGHT, STAGES, POWERUP_TYPES } from '../config.js';
import { evaluateStage, starString, nextStarText } from '../utils/Rating.js';
import { UI, headerStyle } from '../utils/UiStyle.js';

// Powerup bars are generated from POWERUP_TYPES (Phase 4).
const POWERUP_DEFS = Object.values(POWERUP_TYPES).filter((p) => p.category === 'timed');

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

    // Powerup timer bars — one hidden entry per timed config, stacked when active
    this.powerupBarsBg = this.add.rectangle(0, 34, 140, BAR_SPACING + 4, 0x000000, 0.45)
      .setOrigin(0, 0).setAlpha(0);
    this.powerupBars = {};
    POWERUP_DEFS.forEach((cfg, i) => {
      const y = BAR_TOP + i * BAR_SPACING;
      const color = '#' + cfg.color.toString(16).padStart(6, '0');
      const label = this.add.text(8, y, cfg.label.slice(0, 3).toUpperCase(), {
        fontSize: '9px',
        fontFamily: 'monospace',
        color,
      }).setOrigin(0, 0.5).setAlpha(0);

      const bg = this.add.rectangle(32, y, BAR_WIDTH, BAR_HEIGHT, 0x222222)
        .setOrigin(0, 0.5).setAlpha(0);
      const fill = this.add.rectangle(32, y, BAR_WIDTH, BAR_HEIGHT, cfg.color)
        .setOrigin(0, 0.5).setAlpha(0);

      this.powerupBars[cfg.effect] = { label, bg, fill, active: false };
    });

    // Boss HP bar + phase indicator (hidden until a boss starts)
    this.bossInfo = null;
    this.bossBar = this.add.graphics();
    this.bossText = this.add.text(GAME_WIDTH / 2, 88, '', {
      fontSize: '11px', fontFamily: 'Bungee', color: '#ff8888',
    }).setOrigin(0.5).setAlpha(0);

    // Combo meter
    this.comboText = this.add.text(GAME_WIDTH - 10, 78, '', {
      ...headerStyle(12, UI.colors.orange),
    }).setOrigin(1, 0).setAlpha(0);
    this.comboBar = this.add.graphics();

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
        if (this.gameScene.audio) this.gameScene.audio.playSfx('sfxWarning', { volume: 0.25 });
      } else if (zone === 'TURBULENT') {
        this.zoneText.setText('~ TURBULENCE ~').setColor('#6699ff').setAlpha(1);
        if (this.gameScene.audio) this.gameScene.audio.playSfx('sfxWarning', { volume: 0.25 });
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

    this.onBossStart = (data) => {
      this.bossInfo = { ...data, hp: data.maxHp, phase: 1 };
      this.bossText.setAlpha(1);
      this.drawBossBar();
      this.showMessage(data.name);
    };
    this.onBossHpChanged = (data) => {
      if (!this.bossInfo) return;
      this.bossInfo.hp = data.hp;
      this.bossInfo.phase = data.phase;
      this.drawBossBar();
    };
    this.onBossPhaseChanged = (phase) => {
      if (!this.bossInfo) return;
      this.bossInfo.phase = phase;
      this.drawBossBar();
      this.showMessage(`PHASE ${phase}`);
    };
    this.onBossDefeated = () => {
      this.bossInfo = null;
      this.bossBar.clear();
      this.bossText.setAlpha(0);
    };

    this.onComboChanged = (combo) => {
      if (combo > 1) {
        this.comboText.setText(`COMBO x${combo}`).setAlpha(1);
        this.comboBar.clear();
        this.comboBar.fillStyle(0x333333, 0.7);
        this.comboBar.fillRect(GAME_WIDTH - 110, 96, 100, 5);
        this.comboBar.fillStyle(0xffaa33, 0.95);
        this.comboBar.fillRect(GAME_WIDTH - 110, 96, Math.min(100, combo * 10), 5);
      } else {
        this.comboText.setAlpha(0);
        this.comboBar.clear();
      }
    };
    gs.events.on('comboChanged', this.onComboChanged);

    gs.events.on('bossStart', this.onBossStart);
    gs.events.on('bossHpChanged', this.onBossHpChanged);
    gs.events.on('bossPhaseChanged', this.onBossPhaseChanged);
    gs.events.on('bossDefeated', this.onBossDefeated);

    // Clean up listeners on GameScene's emitter when HudScene shuts down
    this.events.once('shutdown', () => {
      gs.events.off('scoreChanged', this.onScoreChanged);
      gs.events.off('livesChanged', this.onLivesChanged);
      gs.events.off('progressChanged', this.onProgressChanged);
      gs.events.off('showMessage', this.onShowMessage);
      gs.events.off('powerupChanged', this.onPowerupChanged);
      gs.events.off('timerChanged', this.onTimerChanged);
      gs.events.off('zoneChanged', this.onZoneChanged);
      gs.events.off('comboChanged', this.onComboChanged);
      gs.events.off('bossStart', this.onBossStart);
      gs.events.off('bossHpChanged', this.onBossHpChanged);
      gs.events.off('bossPhaseChanged', this.onBossPhaseChanged);
      gs.events.off('bossDefeated', this.onBossDefeated);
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

  drawBossBar() {
    if (!this.bossInfo) return;
    const g = this.bossBar;
    g.clear();
    const w = 300;
    const h = 12;
    const x = (GAME_WIDTH - w) / 2;
    const y = 104;
    const phases = this.bossInfo.phases || 3;
    const segW = w / phases;
    const ratio = Math.max(0, Math.min(1, this.bossInfo.hp / this.bossInfo.maxHp));
    const colors = [0xff4444, 0xffaa44, 0xffff44];

    g.fillStyle(0x000000, 0.6);
    g.fillRoundedRect(x - 2, y - 2, w + 4, h + 4, 3);

    for (let i = 0; i < phases; i++) {
      const fill = Math.max(0, Math.min(1, (ratio - i / phases) * phases));
      g.fillStyle(0x333333, 0.9);
      g.fillRect(x + i * segW + 1, y, segW - 2, h);
      if (fill > 0) {
        g.fillStyle(colors[i] || colors[colors.length - 1], 0.95);
        g.fillRect(x + i * segW + 1, y, (segW - 2) * fill, h);
      }
    }

    this.bossText.setText(`${this.bossInfo.name}  PHASE ${this.bossInfo.phase}/${phases}`);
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

    // Update powerup timer bars, stacking only the active ones
    let visible = 0;
    for (const key of Object.keys(this.powerupBars)) {
      const bar = this.powerupBars[key];
      const isActive = player.powerups[key];

      if (isActive && player.powerupTimers[key]) {
        const timer = player.powerupTimers[key];
        const elapsed = timer.getElapsed();
        const total = timer.delay;
        const remaining = Math.max(0, 1 - elapsed / total);
        const y = BAR_TOP + visible * BAR_SPACING;

        bar.label.setY(y).setAlpha(1);
        bar.bg.setY(y).setAlpha(0.6);
        bar.fill.setY(y).setAlpha(0.9);
        bar.fill.setSize(BAR_WIDTH * remaining, BAR_HEIGHT);

        // Flash when almost expired (last 20%)
        if (remaining < 0.2) {
          bar.fill.setAlpha(Math.sin(elapsed * 0.01) * 0.4 + 0.5);
        }

        bar.active = true;
        visible++;
      } else if (bar.active) {
        // Just expired — hide
        bar.label.setAlpha(0);
        bar.bg.setAlpha(0);
        bar.fill.setAlpha(0);
        bar.active = false;
      }
    }

    // Resize/show the panel to fit the visible bars
    this.powerupBarsBg.setSize(140, Math.max(1, visible) * BAR_SPACING + 4);
    this.powerupBarsBg.setAlpha(visible > 0 ? 1 : 0);
  }
}
