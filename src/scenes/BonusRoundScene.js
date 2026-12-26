import {
  GAME_WIDTH,
  GAME_HEIGHT,
  PLAYER_BULLET_SPEED,
  ENEMY_BULLET_SPEED,
  BULLET_POOL_SIZE,
  ENEMY_BULLET_POOL_SIZE,
  BONUS_WAVE_COUNT,
  BONUS_WAVE_SPACING,
  BONUS_GATE_MIN_WIDTH,
  BONUS_GATE_MAX_WIDTH,
  BONUS_WALL_HEIGHT,
  BONUS_TURRET_HP,
  BONUS_TURRET_FIRE_RATE,
  BONUS_TURRET_HIT_SCORE,
  BONUS_TURRET_SCORE,
  BONUS_SCORE_MULTIPLIER,
  BONUS_COMPLETE_SCORE,
  BONUS_SCROLL_SPEED,
  STAGES,
} from '../config.js';

import { Player } from '../entities/Player.js';
import { Bullet } from '../entities/Bullet.js';
import { TouchControls } from '../ui/TouchControls.js';
import { getRunState, patchRunState } from '../utils/RunState.js';
import { createPillButton, drawPanel, fadeInScene, transitionTo } from '../utils/UiControls.js';
import { UI, headerStyle, valueStyle, bodyStyle } from '../utils/UiStyle.js';
import { mixColor } from '../utils/StageTheme.js';

const CX = GAME_WIDTH / 2;
const HUD_H = 54;

export class BonusRoundScene extends Phaser.Scene {
  constructor() {
    super('BonusRoundScene');
  }

  init(data) {
    this.nextStage = data.stage;
    this.score = data.score;
    this.lives = data.lives;
    this.totalTime = data.totalTime || 0;
    this.characterId = data.character || 'happy';
    this.bonusOver = false;
    this.bonusScore = 0;
    this.wavesCleared = 0;
    this.powerupSyncTimer = 0;
  }

  create() {
    fadeInScene(this);
    this.audio = this.registry.get('audio');
    const stageIndex = Math.max(0, this.nextStage - 1);
    const stage = STAGES[stageIndex] || STAGES[0];

    // --- Themed backdrop (same visual language as gameplay stages) ---
    this.bg = this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, stage.backgroundTile || 'bgTile')
      .setOrigin(0, 0).setDepth(-2);
    this.motes = this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'motes')
      .setOrigin(0, 0).setDepth(-1).setAlpha(0.22).setTint(stage.color);
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x0c0618, 0.32)
      .setOrigin(0, 0).setDepth(-1.5);

    // Muted wall body + accent rim (matches StageTheme)
    this.wallFill = mixColor(stage.color, stage.bgColor, 0.72);
    this.wallDeep = mixColor(stage.bgColor, 0x000000, 0.35);
    this.wallRim = stage.color;

    // Player (carry buffs through the bonus round)
    this.player = new Player(this, GAME_WIDTH / 2, GAME_HEIGHT - 80, this.characterId);
    this.player.restorePowerups(getRunState(this).powerups || {});

    // Touch controls
    this.touchControls = new TouchControls(this);
    this.player.touchControls = this.touchControls;

    // Bullet pools
    this.playerBullets = this.physics.add.group({
      classType: Bullet,
      maxSize: BULLET_POOL_SIZE,
      runChildUpdate: false,
    });
    for (let i = 0; i < BULLET_POOL_SIZE; i++) {
      this.playerBullets.add(new Bullet(this, 0, 0, 'playerBullet'));
    }

    this.turretBullets = this.physics.add.group({
      classType: Bullet,
      maxSize: ENEMY_BULLET_POOL_SIZE,
      runChildUpdate: false,
    });
    for (let i = 0; i < ENEMY_BULLET_POOL_SIZE; i++) {
      this.turretBullets.add(new Bullet(this, 0, 0, 'enemyBullet'));
    }

    // Explosion particles
    this.explosionEmitter = this.add.particles(0, 0, 'particle', {
      speed: { min: 50, max: 200 },
      lifespan: 400,
      quantity: 12,
      scale: { start: 1, end: 0 },
      emitting: false,
    });

    // Generate waves — each wave has wall rects, turret sprites, and a gate
    this.waves = [];
    for (let i = 0; i < BONUS_WAVE_COUNT; i++) {
      this.generateWave(i);
    }

    // Wall graphics overlay
    this.wallGraphics = this.add.graphics().setDepth(0);

    // Player vs turret bullets
    this.physics.add.overlap(
      this.turretBullets, this.player,
      this.onPlayerHit, null, this
    );

    // --- HUD (matches gameplay HUD bar height/typography) ---
    this.buildHud();

    // Intro beat
    this.showIntroBanner();

    // Input
    this.skipScene = () => {
      if (this.bonusOver) return;
      this.endBonusRound(false);
    };
    this.input.keyboard.on('keydown-ESC', this.skipScene, this);
    createPillButton(this, {
      x: GAME_WIDTH - 58, y: 84, label: 'SKIP', icon: 'close',
      width: 88, height: 34, variant: 'secondary', accent: UI.colors.cyan,
      fontSize: 12, onPress: this.skipScene, depth: 10,
    });

    this.events.once('shutdown', () => {
      this.input.keyboard.off('keydown-ESC', this.skipScene, this);
      this.input.keyboard.removeAllKeys(true);
      if (this.touchControls) this.touchControls.destroy();
      // Buff snapshots are synced during update() — timers are gone by shutdown
    });

    this.audio.playSfx('sfxPowerup', { volume: 0.3 });
    this.audio.crossfadeTo('bonus', 400);
  }

  // --- HUD / intro overlay ---------------------------------------------

  buildHud() {
    const bar = this.add.graphics().setDepth(9);
    bar.fillStyle(UI.hex.bgDeep, 0.92);
    bar.fillRect(0, 0, GAME_WIDTH, HUD_H);
    bar.fillStyle(UI.hex.bgDeep, 0.55);
    bar.fillRect(0, HUD_H, GAME_WIDTH, 6);
    bar.fillStyle(UI.hex.bgDeep, 0.26);
    bar.fillRect(0, HUD_H + 6, GAME_WIDTH, 6);
    bar.fillStyle(0xffffff, 0.10);
    bar.fillRect(0, HUD_H - 1, GAME_WIDTH, 1);

    // Left: bonus score
    this.bonusScoreText = this.add.text(12, 5, '0', valueStyle(20, UI.colors.white))
      .setDepth(10);
    this.add.text(12, 32, 'BONUS SCORE', bodyStyle(12, UI.colors.muted))
      .setDepth(10);

    // Center: title
    this.add.text(CX, 4, 'BONUS ROUND', headerStyle(14, UI.colors.gold))
      .setOrigin(0.5, 0).setDepth(10);
    this.add.text(CX, 26, 'DOUBLE SCORE', headerStyle(12, UI.colors.green))
      .setOrigin(0.5, 0).setDepth(10);

    // Right: multiplier
    this.add.text(GAME_WIDTH - 12, 5, `×${BONUS_SCORE_MULTIPLIER}`,
      valueStyle(20, UI.colors.gold)).setOrigin(1, 0).setDepth(10);
    this.add.text(GAME_WIDTH - 12, 32, 'SCORE MULT', bodyStyle(12, UI.colors.muted))
      .setOrigin(1, 0).setDepth(10);
  }

  showIntroBanner() {
    const banner = this.add.container(CX, 208).setDepth(12).setAlpha(0);
    const w = 300;
    const h = 66;
    const g = this.add.graphics();
    drawPanel(g, {
      x: -w / 2, y: -h / 2, w, h, radius: 12,
      fill: UI.hex.bgDeep, fillAlpha: 0.86,
      stroke: UI.hex.gold, strokeAlpha: 0.45, highlight: true,
    });
    const title = this.add.text(0, -12, 'DOUBLE SCORE!', headerStyle(18, UI.colors.gold))
      .setOrigin(0.5);
    const sub = this.add.text(0, 13, 'Shoot the turrets  •  don\'t get hit', bodyStyle(13, UI.colors.secondary))
      .setOrigin(0.5);
    banner.add([g, title, sub]);

    this.tweens.add({
      targets: banner,
      alpha: 1,
      y: 200,
      duration: 200,
      hold: 1400,
      yoyo: true,
      onComplete: () => banner.destroy(true),
    });
  }

  generateWave(index) {
    const gateWidth = Phaser.Math.Between(BONUS_GATE_MIN_WIDTH, BONUS_GATE_MAX_WIDTH);
    const gateX = Phaser.Math.Between(60, GAME_WIDTH - 60 - gateWidth);
    // The first wave is already entering the screen so the round never opens empty.
    const startY = index === 0 ? 84 : -index * BONUS_WAVE_SPACING;

    const wave = {
      y: startY,
      gateX,
      gateWidth,
      cleared: false,
      turrets: [],
      // Wall collision rects — created as dynamic, immovable bodies
      wallRects: [],
    };

    // Left wall segment
    const leftWidth = gateX;
    if (leftWidth > 10) {
      const rect = this.add.rectangle(leftWidth / 2, startY, leftWidth, BONUS_WALL_HEIGHT);
      rect.setVisible(false);
      this.physics.add.existing(rect, false);
      rect.body.immovable = true;
      rect.body.allowGravity = false;
      wave.wallRects.push(rect);
      this.physics.add.collider(this.player, rect);

      if (leftWidth > 50) {
        this.createTurret(leftWidth / 2, startY + BONUS_WALL_HEIGHT / 2 + 16, wave);
      }
    }

    // Right wall segment
    const rightX = gateX + gateWidth;
    const rightWidth = GAME_WIDTH - rightX;
    if (rightWidth > 10) {
      const rect = this.add.rectangle(rightX + rightWidth / 2, startY, rightWidth, BONUS_WALL_HEIGHT);
      rect.setVisible(false);
      this.physics.add.existing(rect, false);
      rect.body.immovable = true;
      rect.body.allowGravity = false;
      wave.wallRects.push(rect);
      this.physics.add.collider(this.player, rect);

      if (rightWidth > 50) {
        this.createTurret(rightX + rightWidth / 2, startY + BONUS_WALL_HEIGHT / 2 + 16, wave);
      }
    }

    this.waves.push(wave);
  }

  createTurret(x, y, wave) {
    const turret = this.add.sprite(x, y, 'turret').setDepth(1);
    this.physics.add.existing(turret, false);
    turret.body.allowGravity = false;
    turret.hp = BONUS_TURRET_HP;
    turret.lastFired = 0;
    turret.alive = true;
    turret.disabled = false;
    turret.offsetY = y - wave.y;

    // Bullet vs turret collision.
    // For a Group-vs-Sprite overlap Phaser passes the lone sprite first,
    // so onBulletHitTurret receives (turret, bullet) regardless of how
    // the collider was registered.
    this.physics.add.overlap(
      this.playerBullets, turret,
      this.onBulletHitTurret, null, this
    );

    // Player vs turret collision
    this.physics.add.overlap(
      this.player, turret,
      this.onPlayerHitTurret, null, this
    );

    wave.turrets.push(turret);
  }

  update(time, delta) {
    if (this.bonusOver) return;
    const dt = delta / 1000;

    // Scroll backdrop
    this.bg.tilePositionY -= BONUS_SCROLL_SPEED * 0.5 * dt;
    this.motes.tilePositionY -= BONUS_SCROLL_SPEED * 1.2 * dt;

    // Keep carried-over buffs fresh in run state
    this.powerupSyncTimer += delta;
    if (this.powerupSyncTimer >= 250) {
      this.powerupSyncTimer = 0;
      if (this.player) patchRunState(this, { powerups: this.player.serializePowerups() });
    }

    // Player input
    this.player.handleInput(time, this.playerBullets);
    if (this.player.x < 16) this.player.x = 16;
    if (this.player.x > GAME_WIDTH - 16) this.player.x = GAME_WIDTH - 16;

    // Update bullets
    this.playerBullets.getChildren().forEach((b) => b.update(time));
    this.turretBullets.getChildren().forEach((b) => b.update(time));

    // Move waves, walls, turrets — all manually positioned each frame
    this.wallGraphics.clear();
    let allCleared = true;

    this.waves.forEach((wave) => {
      wave.y += BONUS_SCROLL_SPEED * dt;

      // Move wall collision rects
      wave.wallRects.forEach((rect) => {
        rect.setY(wave.y);
        if (rect.body) rect.body.updateFromGameObject();
      });

      // Move and update turrets
      wave.turrets.forEach((turret) => {
        if (!turret.active) return;
        turret.setY(wave.y + turret.offsetY);
        if (turret.body) turret.body.updateFromGameObject();

        // Fire at player when on screen (disabled turrets don't shoot)
        if (turret.alive && !turret.disabled && turret.y > 30 && turret.y < GAME_HEIGHT - 30) {
          if (time > turret.lastFired + BONUS_TURRET_FIRE_RATE) {
            this.fireTurret(turret, time);
            turret.lastFired = time;
          }
        }
      });

      // Draw wall visuals (muted body + accent rim, like gameplay tube walls)
      if (wave.y > -BONUS_WALL_HEIGHT && wave.y < GAME_HEIGHT + BONUS_WALL_HEIGHT) {
        const wy = wave.y - BONUS_WALL_HEIGHT / 2;
        const g = this.wallGraphics;

        // Left wall
        if (wave.gateX > 10) {
          g.fillStyle(this.wallFill, 0.94);
          g.fillRect(0, wy, wave.gateX, BONUS_WALL_HEIGHT);
          g.fillStyle(this.wallDeep, 0.5);
          g.fillRect(0, wy + BONUS_WALL_HEIGHT - 3, wave.gateX, 3);
          g.fillStyle(0xffffff, 0.12);
          g.fillRect(0, wy, wave.gateX, 2);
          g.fillStyle(this.wallRim, 0.9);
          g.fillRect(wave.gateX - 2, wy, 2, BONUS_WALL_HEIGHT);
        }

        // Right wall
        const rightX = wave.gateX + wave.gateWidth;
        const rightWidth = GAME_WIDTH - rightX;
        if (rightWidth > 10) {
          g.fillStyle(this.wallFill, 0.94);
          g.fillRect(rightX, wy, rightWidth, BONUS_WALL_HEIGHT);
          g.fillStyle(this.wallDeep, 0.5);
          g.fillRect(rightX, wy + BONUS_WALL_HEIGHT - 3, rightWidth, 3);
          g.fillStyle(0xffffff, 0.12);
          g.fillRect(rightX, wy, rightWidth, 2);
          g.fillStyle(this.wallRim, 0.9);
          g.fillRect(rightX, wy, 2, BONUS_WALL_HEIGHT);
        }
      }

      // Check if wave has scrolled off bottom
      if (wave.y > GAME_HEIGHT + 60 && !wave.cleared) {
        wave.cleared = true;
        this.wavesCleared++;
        // Hide turrets and walls that scrolled off
        wave.turrets.forEach((t) => {
          if (t.active) { t.setActive(false); t.setVisible(false); }
        });
        wave.wallRects.forEach((r) => {
          if (r.body) r.body.enable = false;
        });
      }

      if (!wave.cleared) allCleared = false;
    });

    if (allCleared) {
      this.endBonusRound(true);
    }

    this.bonusScoreText.setText(String(this.bonusScore));
  }

  fireTurret(turret, time) {
    const bullet = this.turretBullets.getFirstDead(false);
    if (!bullet) return;

    bullet.enableBody(true, turret.x, turret.y + 14, true, true);
    const angle = Phaser.Math.Angle.Between(turret.x, turret.y, this.player.x, this.player.y);
    bullet.setVelocity(
      Math.cos(angle) * ENEMY_BULLET_SPEED,
      Math.sin(angle) * ENEMY_BULLET_SPEED
    );
    bullet.birth = time;
    bullet.lifespan = 3000;

    this.audio.playSfx('sfxEnemyShoot', { volume: 0.2 });
  }

  onBulletHitTurret(turret, bullet) {
    if (!turret.active || !bullet.active || !turret.alive) return;
    bullet.kill();

    turret.hp--;
    turret.setTintFill(0xffffff);
    this.time.delayedCall(80, () => {
      if (turret.alive && turret.active) turret.clearTint();
    });

    if (turret.hp <= 0) {
      // Second hit: destroyed
      turret.alive = false;
      this.explosionEmitter.emitParticleAt(turret.x, turret.y);
      turret.setTexture('turretDead');
      if (turret.body) turret.body.enable = false;

      const points = this.awardPoints(BONUS_TURRET_SCORE);
      this.audio.playSfx('sfxExplosion', { volume: 0.4 });

      this.showPoints(turret.x, turret.y, points);
    } else {
      // First hit: disabled, stops shooting
      turret.disabled = true;
      turret.setTint(0x888888);

      const points = this.awardPoints(BONUS_TURRET_HIT_SCORE);
      this.audio.playSfx('sfxHit', { volume: 0.3 });

      this.showPoints(turret.x, turret.y, points);
    }
  }

  /** Scale a base award by BONUS_SCORE_MULTIPLIER and credit both counters. */
  awardPoints(base) {
    const points = base * BONUS_SCORE_MULTIPLIER;
    this.bonusScore += points;
    this.score += points;
    return points;
  }

  showPoints(x, y, points) {
    const pointText = this.add.text(x, y, `+${points}`, {
      fontSize: '14px',
      fontFamily: UI.fonts.numerics,
      color: UI.colors.gold,
    }).setOrigin(0.5).setDepth(10);
    this.tweens.add({
      targets: pointText,
      y: y - 40,
      alpha: 0,
      duration: 800,
      onComplete: () => pointText.destroy(),
    });
  }

  onPlayerHit(player, bullet) {
    if (!player.active || !bullet.active || this.bonusOver) return;
    bullet.kill();
    this.endBonusRound(false);
  }

  onPlayerHitTurret(player, turret) {
    if (!player.active || !turret.alive || this.bonusOver) return;
    this.endBonusRound(false);
  }

  endBonusRound(completed) {
    if (this.bonusOver) return;
    this.bonusOver = true;

    if (completed) {
      this.awardPoints(BONUS_COMPLETE_SCORE);
      this.cameras.main.flash(500, 100, 255, 100);
    } else {
      this.cameras.main.shake(300, 0.01);
      this.explosionEmitter.emitParticleAt(this.player.x, this.player.y);
      this.player.setVisible(false);
      if (this.player.body) this.player.body.enable = false;
      this.audio.playSfx('sfxHit', { volume: 0.5 });
    }
    this.bonusScoreText.setText(String(this.bonusScore));

    // Result overlay (shared panel + typography language)
    const overlay = this.add.container(0, 0).setDepth(30).setAlpha(0);
    const dim = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x07040f, 0.6).setOrigin(0, 0);
    const g = this.add.graphics();
    const w = 320;
    const h = 160;
    const x = CX - w / 2;
    const y = 250;
    const accent = completed ? UI.hex.green : UI.hex.red;
    drawPanel(g, {
      x, y, w, h, radius: UI.radius.xl,
      fill: UI.hex.surface, fillAlpha: 0.97,
      stroke: accent, strokeAlpha: 0.65, highlight: true,
    });
    g.lineStyle(1, 0xffffff, 0.08);
    g.lineBetween(x + 20, y + 56, x + w - 20, y + 56);

    const title = this.add.text(CX, y + 32, completed ? 'BONUS COMPLETE!' : 'BONUS ROUND OVER',
      headerStyle(20, completed ? UI.colors.green : UI.colors.red)).setOrigin(0.5);
    const sub = this.add.text(CX, y + 78,
      completed ? 'Every wave cleared!' : 'Watch out for turret fire.',
      bodyStyle(13, UI.colors.secondary)).setOrigin(0.5);

    overlay.add([dim, g, title, sub]);

    if (completed) {
      overlay.add(this.add.text(CX, y + 116, `+${this.bonusScore} points`,
        valueStyle(20, UI.colors.gold)).setOrigin(0.5));
    } else if (this.bonusScore > 0) {
      overlay.add(this.add.text(CX, y + 116, `+${this.bonusScore} points`,
        valueStyle(20, UI.colors.gold)).setOrigin(0.5));
    } else {
      overlay.add(this.add.text(CX, y + 116, 'No points this time',
        bodyStyle(13, UI.colors.muted)).setOrigin(0.5));
    }

    this.tweens.add({ targets: overlay, alpha: 1, duration: 200 });

    patchRunState(this, {
      stage: this.nextStage,
      score: this.score,
      lives: this.lives,
      totalTime: this.totalTime,
      character: this.characterId,
      powerups: this.player ? this.player.serializePowerups() : {},
    });

    this.time.delayedCall(2000, () => {
      transitionTo(this, 'GameScene', {
        stage: this.nextStage,
        score: this.score,
        lives: this.lives,
        totalTime: this.totalTime,
        character: this.characterId,
      });
    });
  }
}
