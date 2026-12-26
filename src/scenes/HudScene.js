import { GAME_WIDTH, GAME_HEIGHT, STAGES, POWERUP_TYPES } from '../config.js';
import { evaluateStage } from '../utils/Rating.js';
import { UI, headerStyle, valueStyle, bodyStyle } from '../utils/UiStyle.js';
import { drawPanel, fadeInScene } from '../utils/UiControls.js';

// Timed powerups become compact chips under the HUD, generated from config.
const POWERUP_DEFS = Object.values(POWERUP_TYPES).filter((p) => p.category === 'timed');

const CX = GAME_WIDTH / 2;
const HUD_H = 54;          // solid top bar height
const HUD_FADE = 12;       // gradient-ish fade bands below the bar
const CHIPS_TOP = 70;      // first chip row (below the fade)
const CHIP_W = 132;
const CHIP_H = 22;
const CHIP_GAP = 4;
const BOSS_X = 140;
const BOSS_Y = 24;
const BOSS_W = 200;
const BOSS_H = 10;

export class HudScene extends Phaser.Scene {
  constructor() {
    super('HudScene');
  }

  init(data) {
    this.gameScene = data.gameScene || this.scene.get('GameScene');
    this.currentStage = data.stage || 0;
  }

  create() {
    fadeInScene(this);
    this.save = this.registry.get('save');
    this.ratingTimer = 0;
    this.bossInfo = null;
    this.currentStarCount = -1;
    this.progressPct = 0;

    const gs = this.gameScene;
    const charId = gs.characterId || 'happy';

    // ---------------------------------------------------------------
    // Top HUD panel (solid bar + fade bands so nothing floats over art)
    // ---------------------------------------------------------------
    const bar = this.add.graphics().setDepth(1);
    bar.fillStyle(UI.hex.bgDeep, 0.92);
    bar.fillRect(0, 0, GAME_WIDTH, HUD_H);
    bar.fillStyle(UI.hex.bgDeep, 0.55);
    bar.fillRect(0, HUD_H, GAME_WIDTH, HUD_FADE / 2);
    bar.fillStyle(UI.hex.bgDeep, 0.26);
    bar.fillRect(0, HUD_H + HUD_FADE / 2, GAME_WIDTH, HUD_FADE / 2);
    bar.fillStyle(0xffffff, 0.10);
    bar.fillRect(0, HUD_H - 1, GAME_WIDTH, 1);

    // Left zone: score + best
    this.scoreText = this.add.text(12, 5, '0000000', valueStyle(20, UI.colors.white)).setDepth(2);
    const bestScore = this.save ? (this.save.getHighScores()[0]?.score || 0) : 0;
    const bestLabel = `BEST ${bestScore ? String(bestScore).padStart(7, '0') : '-------'}`;
    this.bestText = this.add.text(12, 32, bestLabel, bodyStyle(12, UI.colors.muted)).setDepth(2);

    // Centre zone: stage name + live stars + progress bar
    const stage = STAGES[this.currentStage] || STAGES[0];
    this.stageText = this.add.text(CX, 4, stage.name, headerStyle(14, UI.colors.gold))
      .setOrigin(0.5, 0).setDepth(2);

    this.starIcons = [];
    for (let i = 0; i < 3; i++) {
      const star = this.add.image(CX + (i - 1) * 16, 27, 'starEmpty')
        .setScale(0.3).setAlpha(0.4).setDepth(2);
      this.starIcons.push(star);
    }

    this.progressG = this.add.graphics().setDepth(2);
    this.drawProgress();

    // Right zone: timer + lives (icon + count)
    this.timerText = this.add.text(GAME_WIDTH - 12, 5, '0:00', valueStyle(18, UI.colors.white))
      .setOrigin(1, 0).setDepth(2);
    this.livesCountText = this.add.text(GAME_WIDTH - 12, 36, '×3', valueStyle(14, UI.colors.white))
      .setOrigin(1, 0.5).setDepth(2);
    this.livesIcon = this.add.image(0, 36, `player_${charId}`)
      .setScale(0.4).setOrigin(1, 0.5).setDepth(2);

    // Boss layer (hidden until a boss activates; replaces stage centre info)
    this.bossName = this.add.text(CX, 3, '', headerStyle(14, UI.colors.red))
      .setOrigin(0.5, 0).setDepth(2).setVisible(false);
    this.bossPhaseText = this.add.text(CX, 37, '', bodyStyle(12, UI.colors.secondary))
      .setOrigin(0.5, 0).setDepth(2).setVisible(false);
    this.bossBar = this.add.graphics().setDepth(2).setVisible(false);

    // ---------------------------------------------------------------
    // Active powerup chips (stacked under the HUD, left)
    // ---------------------------------------------------------------
    this.powerupChips = {};
    POWERUP_DEFS.forEach((cfg) => {
      const container = this.add.container(8, CHIPS_TOP).setDepth(3).setVisible(false);
      const bg = this.add.graphics();
      const icon = this.add.image(14, CHIP_H / 2, cfg.icon).setScale(0.6);
      const label = this.add.text(27, CHIP_H / 2, cfg.label, bodyStyle(12, UI.colors.white))
        .setOrigin(0, 0.5);
      container.add([bg, icon, label]);
      this.powerupChips[cfg.effect] = {
        container, bg, icon, label, cfg, active: false,
      };
    });

    // ---------------------------------------------------------------
    // Combo chip (under the HUD, right)
    // ---------------------------------------------------------------
    this.comboChip = this.add.container(GAME_WIDTH - 8 - 128, CHIPS_TOP).setDepth(3).setVisible(false);
    this.comboBg = this.add.graphics();
    this.comboText = this.add.text(64, 10, '', headerStyle(12, UI.colors.orange))
      .setOrigin(0.5, 0.5);
    this.comboChip.add([this.comboBg, this.comboText]);

    // ---------------------------------------------------------------
    // Zone warning pill (bottom centre, own scrim pill)
    // ---------------------------------------------------------------
    this.zonePill = this.add.container(CX, GAME_HEIGHT - 54).setDepth(15).setAlpha(0);
    this.zoneBg = this.add.graphics();
    this.zoneText = this.add.text(0, 0, '', headerStyle(13, UI.colors.orange)).setOrigin(0.5);
    this.zonePill.add([this.zoneBg, this.zoneText]);

    // ---------------------------------------------------------------
    // Transient centre toast (messages, boss callouts, pickups)
    // ---------------------------------------------------------------
    this.messageToast = this.add.container(CX, 216).setDepth(16).setAlpha(0);
    this.messageBg = this.add.graphics();
    this.messageText = this.add.text(0, 0, '', headerStyle(18, UI.colors.gold)).setOrigin(0.5);
    this.messageToast.add([this.messageBg, this.messageText]);

    // ---------------------------------------------------------------
    // Wire GameScene events (named handlers so shutdown can remove them)
    // ---------------------------------------------------------------
    this.onScoreChanged = (score) => {
      this.scoreText.setText(String(score).padStart(7, '0'));
    };
    this.onLivesChanged = (lives) => {
      this.livesCountText.setText(`×${lives}`);
      if (lives === 1) {
        this.livesCountText.setColor(UI.colors.red);
        this.livesIcon.setTint(UI.hex.red);
      } else {
        this.livesCountText.setColor(UI.colors.white);
        this.livesIcon.clearTint();
      }
      // Keep the icon tucked just left of the count (count width varies with digits)
      this.livesIcon.setX(this.livesCountText.x - this.livesCountText.width - 4);
    };
    this.onProgressChanged = (pct) => {
      this.progressPct = pct;
      this.drawProgress();
    };
    this.onShowMessage = (msg) => this.showMessage(msg);
    this.onPowerupChanged = () => {};
    this.onTimerChanged = (stageTime) => {
      const mins = Math.floor(stageTime / 60);
      const secs = Math.floor(stageTime % 60);
      this.timerText.setText(`${mins}:${String(secs).padStart(2, '0')}`);
    };
    this.onZoneChanged = (zone) => {
      if (zone === 'SLOW') {
        this.setZonePill('~ SLOW ZONE ~', UI.colors.orange);
        if (this.gameScene.audio) this.gameScene.audio.playSfx('sfxWarning', { volume: 0.25 });
      } else if (zone === 'TURBULENT') {
        this.setZonePill('~ TURBULENCE ~', UI.colors.cyan);
        if (this.gameScene.audio) this.gameScene.audio.playSfx('sfxWarning', { volume: 0.25 });
      } else {
        this.tweens.killTweensOf(this.zonePill);
        this.tweens.add({ targets: this.zonePill, alpha: 0, duration: 250 });
      }
    };
    this.onComboChanged = (combo) => this.drawCombo(combo);

    this.onBossStart = (data) => {
      this.bossInfo = { ...data, hp: data.maxHp, phase: 1, phases: data.phases || 3 };
      this.setBossMode(true);
      this.drawBossBar();
      this.showMessage(data.name);
    };
    this.onBossHpChanged = (data) => {
      if (!this.bossInfo) return;
      this.bossInfo.hp = data.hp;
      if (data.maxHp) this.bossInfo.maxHp = data.maxHp;
      if (data.phase) this.bossInfo.phase = data.phase;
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
      this.setBossMode(false);
    };

    gs.events.on('scoreChanged', this.onScoreChanged);
    gs.events.on('livesChanged', this.onLivesChanged);
    gs.events.on('progressChanged', this.onProgressChanged);
    gs.events.on('showMessage', this.onShowMessage);
    gs.events.on('powerupChanged', this.onPowerupChanged);
    gs.events.on('timerChanged', this.onTimerChanged);
    gs.events.on('zoneChanged', this.onZoneChanged);
    gs.events.on('comboChanged', this.onComboChanged);
    gs.events.on('bossStart', this.onBossStart);
    gs.events.on('bossHpChanged', this.onBossHpChanged);
    gs.events.on('bossPhaseChanged', this.onBossPhaseChanged);
    gs.events.on('bossDefeated', this.onBossDefeated);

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

    // Sync initial values (the launch payload may already carry a score/lives)
    if (gs.score !== undefined) this.onScoreChanged(gs.score);
    if (gs.lives !== undefined) this.onLivesChanged(gs.lives);
    this.updateStars(evaluateStage(gs.stageStats || {}, stage, 0).stars);

    // One intro element only: the stage card (no duplicate centre message).
    this.showStageIntro(stage);
  }

  // --- HUD drawing helpers ---------------------------------------------

  drawProgress() {
    const g = this.progressG;
    g.clear();
    const x = CX - 100;
    const y = 39;
    const w = 200;
    const h = 5;
    const pct = Phaser.Math.Clamp(this.progressPct || 0, 0, 1);

    g.fillStyle(UI.hex.bgDeep, 0.9);
    g.fillRoundedRect(x - 1, y - 1, w + 2, h + 2, 3);
    g.fillStyle(UI.hex.raised, 1);
    g.fillRoundedRect(x, y, w, h, 2);
    if (pct > 0) {
      g.fillStyle(UI.hex.green, 1);
      g.fillRoundedRect(x, y, Math.max(3, w * pct), h, 2);
    }
  }

  updateStars(stars) {
    const clamped = Math.max(0, Math.min(3, stars));
    if (clamped === this.currentStarCount) return;
    this.currentStarCount = clamped;
    this.starIcons.forEach((star, i) => {
      const earned = i < clamped;
      star.setTexture(earned ? 'starFull' : 'starEmpty');
      star.setAlpha(earned ? 1 : 0.4);
    });
  }

  drawCombo(combo) {
    if (combo > 1) {
      this.comboChip.setVisible(true);
      this.comboText.setText(`COMBO ×${combo}`);
      const g = this.comboBg;
      g.clear();
      drawPanel(g, {
        x: 0, y: 0, w: 128, h: CHIP_H, radius: 6,
        fill: UI.hex.bgDeep, fillAlpha: 0.82,
        stroke: UI.hex.orange, strokeAlpha: 0.55,
      });
      const fill = Math.min(1, combo * 0.1);
      g.fillStyle(UI.hex.orange, 0.95);
      g.fillRect(4, CHIP_H - 3, 120 * fill, 2);
    } else {
      this.comboChip.setVisible(false);
    }
  }

  drawChip(chip, remaining, elapsed) {
    const { bg, cfg } = chip;
    const pct = Phaser.Math.Clamp(remaining, 0, 1);
    bg.clear();
    drawPanel(bg, {
      x: 0, y: 0, w: CHIP_W, h: CHIP_H, radius: 6,
      fill: UI.hex.bgDeep, fillAlpha: 0.82,
    });
    // Remaining-time wash + thin timer bar in the powerup's colour
    bg.fillStyle(cfg.color, 0.22);
    bg.fillRoundedRect(0, 0, Math.max(8, CHIP_W * pct), CHIP_H, 6);
    drawPanel(bg, {
      x: 0.5, y: 0.5, w: CHIP_W - 1, h: CHIP_H - 1, radius: 6,
      stroke: cfg.color, strokeAlpha: 0.55,
    });
    bg.fillStyle(cfg.color, 0.95);
    bg.fillRect(4, CHIP_H - 3, Math.max(0, (CHIP_W - 8) * pct), 2);
    // Flash gently in the last 20%
    chip.container.setAlpha(pct < 0.2 ? 0.6 + Math.sin(elapsed * 0.01) * 0.25 : 1);
  }

  setZonePill(text, color) {
    this.zoneText.setText(text).setColor(color);
    const w = this.zoneText.width + 32;
    const h = 28;
    this.zoneBg.clear();
    drawPanel(this.zoneBg, {
      x: -w / 2, y: -h / 2, w, h, radius: 14,
      fill: UI.hex.bgDeep, fillAlpha: 0.82,
      stroke: Phaser.Display.Color.HexStringToColor(color).color, strokeAlpha: 0.5,
    });
    this.tweens.killTweensOf(this.zonePill);
    this.zonePill.setAlpha(1);
  }

  setBossMode(on) {
    this.stageText.setVisible(!on);
    this.starIcons.forEach((star) => star.setVisible(!on));
    this.progressG.setVisible(!on);
    this.bossName.setVisible(on);
    this.bossPhaseText.setVisible(on);
    this.bossBar.setVisible(on);
  }

  drawBossBar() {
    if (!this.bossInfo) return;
    const g = this.bossBar;
    g.clear();
    const { hp, maxHp, phases = 3, phase = 1 } = this.bossInfo;
    const x = BOSS_X;
    const y = BOSS_Y;
    const w = BOSS_W;
    const h = BOSS_H;

    g.fillStyle(UI.hex.bgDeep, 0.95);
    g.fillRoundedRect(x - 2, y - 2, w + 4, h + 4, 5);
    g.fillStyle(UI.hex.raised, 1);
    g.fillRoundedRect(x, y, w, h, 3);

    const ratio = Phaser.Math.Clamp(maxHp > 0 ? hp / maxHp : 0, 0, 1);
    const fillW = w * ratio;
    const colors = [UI.hex.red, UI.hex.orange, UI.hex.gold];
    const color = colors[Math.min(phases, Math.max(1, phase)) - 1] || UI.hex.red;
    if (fillW > 0.5) {
      g.fillStyle(color, 1);
      g.fillRoundedRect(x, y, Math.max(3, fillW), h, 3);
    }

    // Phase notches (one continuous bar, not separate segments)
    for (let i = 1; i < phases; i++) {
      const nx = Math.round(x + (w * i) / phases);
      g.fillStyle(UI.hex.bgDeep, 0.95);
      g.fillRect(nx - 1, y, 2, h);
    }

    g.lineStyle(1, 0xffffff, 0.22);
    g.strokeRoundedRect(x, y, w, h, 3);

    this.bossName.setText(this.bossInfo.name || '');
    this.bossPhaseText.setText(`PHASE ${phase}/${phases}`);
  }

  // --- Intro card -------------------------------------------------------

  /** Brief card showing the stage name, saved best rating/time and par. */
  showStageIntro(stage) {
    const rec = this.save ? this.save.getStageRecord(this.currentStage)
      : { stars: 0, bestTime: null };
    const par = stage.parTime || 90;
    const n = this.currentStage + 1;
    const w = 320;
    const h = 116;
    const restY = 150;

    const card = this.add.container(CX, restY - 24).setDepth(20).setAlpha(0);
    const panel = this.add.graphics();
    drawPanel(panel, {
      x: -w / 2, y: -h / 2, w, h, radius: UI.radius.lg,
      fill: UI.hex.bgDeep, fillAlpha: 0.88,
      stroke: UI.hex.gold, strokeAlpha: 0.45,
      highlight: true,
    });
    panel.lineStyle(1, 0xffffff, 0.10);
    panel.lineBetween(-w / 2 + 20, 2, w / 2 - 20, 2);

    const kicker = this.add.text(0, -h / 2 + 16, `STAGE ${n}`, headerStyle(12, UI.colors.gold))
      .setOrigin(0.5);
    const title = this.add.text(0, -h / 2 + 40, stage.name, headerStyle(18, UI.colors.white))
      .setOrigin(0.5);

    const rowY = -h / 2 + 80;
    const bestLabel = this.add.text(-w / 2 + 22, rowY, 'BEST', bodyStyle(12, UI.colors.muted))
      .setOrigin(0, 0.5);
    const starStartX = -w / 2 + 68;
    const stars = [];
    for (let i = 0; i < 3; i++) {
      const earned = i < (rec.stars || 0);
      const star = this.add.image(starStartX + i * 15, rowY, earned ? 'starFull' : 'starEmpty')
        .setScale(0.3).setAlpha(earned ? 1 : 0.35);
      stars.push(star);
    }
    const bestTime = this.add.text(starStartX + 3 * 15 + 8, rowY,
      rec.bestTime ? this.formatTime(rec.bestTime) : '--:--',
      valueStyle(13, UI.colors.white)).setOrigin(0, 0.5);
    const parText = this.add.text(w / 2 - 22, rowY, `PAR ${this.formatTime(par)}`,
      bodyStyle(12, UI.colors.secondary)).setOrigin(1, 0.5);

    card.add([panel, kicker, title, bestLabel, ...stars, bestTime, parText]);

    this.tweens.add({
      targets: card,
      y: restY,
      alpha: 1,
      duration: 450,
      ease: 'Back.easeOut',
      hold: 1500,
      yoyo: true,
      onComplete: () => card.destroy(),
    });
  }

  formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${String(secs).padStart(2, '0')}`;
  }

  // --- Toast messages ---------------------------------------------------

  showMessage(text) {
    this.messageText.setText(text);
    const w = Math.min(GAME_WIDTH - 32, this.messageText.width + 36);
    const h = this.messageText.height + 16;
    this.messageBg.clear();
    drawPanel(this.messageBg, {
      x: -w / 2, y: -h / 2, w, h, radius: 10,
      fill: UI.hex.bgDeep, fillAlpha: 0.8,
      stroke: UI.hex.gold, strokeAlpha: 0.35,
    });
    this.tweens.killTweensOf(this.messageToast);
    this.messageToast.setAlpha(0).setY(222);
    this.tweens.add({
      targets: this.messageToast,
      alpha: 1,
      y: 214,
      duration: 140,
      ease: 'Power2',
      hold: 1100,
      yoyo: true,
      onComplete: () => {
        this.messageToast.setAlpha(0).setY(222);
      },
    });
  }

  // --- Per-frame --------------------------------------------------------

  update(time, delta) {
    const gs = this.gameScene;
    if (!gs.player) return;
    const player = gs.player;

    // Live star rating (throttled)
    this.ratingTimer += delta;
    if (this.ratingTimer >= 300 && gs.stageStats && gs.stageConfig) {
      this.ratingTimer = 0;
      const rating = evaluateStage(gs.stageStats, gs.stageConfig, gs.realStageTime);
      this.updateStars(rating.stars);
    }

    // Active powerup chips, stacked compactly under the HUD
    let visible = 0;
    for (const key of Object.keys(this.powerupChips)) {
      const chip = this.powerupChips[key];
      const timer = player.powerupTimers[key];
      if (player.powerups[key] && timer) {
        const elapsed = timer.getElapsed();
        const remaining = Math.max(0, 1 - elapsed / timer.delay);
        chip.container.setVisible(true);
        chip.container.setY(CHIPS_TOP + visible * (CHIP_H + CHIP_GAP));
        this.drawChip(chip, remaining, elapsed);
        chip.active = true;
        visible++;
      } else if (chip.active) {
        chip.container.setVisible(false);
        chip.active = false;
      }
    }
  }
}
