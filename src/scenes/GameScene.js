import {
  GAME_WIDTH,
  GAME_HEIGHT,
  SCROLL_SPEED,
  SCROLL_SPEED_BOOST_MULT,
  SCROLL_POSITION_BONUS,
  PLAYER_LIVES,
  BULLET_POOL_SIZE,
  ENEMY_BULLET_POOL_SIZE,
  POWERUP_TYPES,
  POWERUP_DROP_CHANCE,
  MUSIC_CUES,
  MUSIC_CUE_DURATION,
  MUSIC_CUE_FADE_MS,
  MUSIC_CUE_PICKUP_INTERVAL,
  MUSIC_CUE_FIRST_PICKUP_MS,
  ENERGY_SPAWN_INTERVAL,
  SCORE_STAGE_CLEAR,
  SCORE_STAR_BONUS,
  CIVILIAN_PENALTY,
  BOSSES,
  RATING,
  STAGES,
  TUBE_WALL_THICKNESS,
  TUBE_MIN_WIDTH,
  TUBE_MAX_WIDTH,
  TUBE_SEGMENT_HEIGHT,
  DEBRIS_CLOUD_TYPES,
  CHARACTERS,
} from '../config.js';

import { Player } from '../entities/Player.js';
import { Bullet } from '../entities/Bullet.js';
import { Enemy } from '../entities/Enemy.js';
import { Collectible } from '../entities/Collectible.js';
import { DebrisCloud } from '../entities/DebrisCloud.js';
import { TouchControls } from '../ui/TouchControls.js';
import { StageTheme } from '../utils/StageTheme.js';
import { SpawnDirector } from '../utils/SpawnDirector.js';
import { getRunState, patchRunState } from '../utils/RunState.js';
import { evaluateStage } from '../utils/Rating.js';
import { Fx } from '../utils/Fx.js';
import { Boss } from '../entities/Boss.js';
import { UI } from '../utils/UiStyle.js';
import { fadeInScene } from '../utils/UiControls.js';

export class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  init(data) {
    const run = getRunState(this);
    this.currentStage = data.stage ?? run.stage ?? 0;
    this.score = data.score ?? run.score ?? 0;
    this.lives = data.lives ?? run.lives ?? PLAYER_LIVES;
    this.characterId = data.character || run.character || 'happy';
    this.characterDef = CHARACTERS[this.characterId] || CHARACTERS.happy;
    this.stageTimer = 0;        // speed-adjusted timer (drives progress bar / stage completion)
    this.realStageTime = 0;      // real wall-clock time for current stage
    this.totalTime = data.totalTime ?? run.totalTime ?? 0; // cumulative real time across stages
    this.gameOver = false;
    this.stageComplete = false;
    this.effectiveScrollSpeed = 0; // updated each frame

    // Boss phase (Phase 5)
    this.boss = null;
    this.bossCfg = null;
    this.bossPhase = false;
    this.bossDefeated = false;
    this.combo = 0;
    this.comboTimer = 0;

    // Music cues: one finite theme per stage, triggered by an important pickup
    this.musicCuePlayed = false;
    this.cueSpawnTimer = MUSIC_CUE_PICKUP_INTERVAL - MUSIC_CUE_FIRST_PICKUP_MS;

    // Keep the shared run state in sync with the scene payload that won.
    patchRunState(this, {
      stage: this.currentStage,
      score: this.score,
      lives: this.lives,
      totalTime: this.totalTime,
      character: this.characterId,
    });

    // Stage stats (consumed by the rating system at stage clear)
    this.stageStats = {
      enemiesKilled: 0,
      powerupsCollected: 0,
      energyCollected: 0,
      hitsTaken: 0,
      civiliansHit: 0,
      shotsFired: 0,
      shotsHit: 0,
      distanceTraveled: 0,
      stageStartScore: this.score,
    };
  }

  create() {
    fadeInScene(this);
    const stage = STAGES[this.currentStage] || STAGES[0];
    this.stageConfig = stage;
    this.scrollSpeed = stage.scrollSpeed ?? SCROLL_SPEED;
    this.save = this.registry.get('save');
    this.audio = this.registry.get('audio');
    this.fx = new Fx(this);

    // Background + per-stage theming (Phase 2 adds parallax layers)
    this.stageTheme = new StageTheme(this, stage, this.currentStage);
    this.bg = this.stageTheme.createBackground();
    this.stageTheme.createParallax();

    // Tube walls (organic tube boundaries)
    this.wallSegments = [];
    this.tubeGraphics = this.add.graphics().setDepth(-1);
    this.currentTubeLeft = 40;
    this.currentTubeRight = GAME_WIDTH - 40;
    this.targetTubeLeft = 40;
    this.targetTubeRight = GAME_WIDTH - 40;
    this.tubeChangeTimer = 0;
    this.generateTubeTarget();

    // Create tube wall physics bodies
    this.leftWall = this.add.rectangle(0, GAME_HEIGHT / 2, TUBE_WALL_THICKNESS, GAME_HEIGHT);
    this.physics.add.existing(this.leftWall, true);
    this.rightWall = this.add.rectangle(GAME_WIDTH, GAME_HEIGHT / 2, TUBE_WALL_THICKNESS, GAME_HEIGHT);
    this.physics.add.existing(this.rightWall, true);
    this.leftWall.setVisible(false);
    this.rightWall.setVisible(false);

    // Player (restore buffs carried over from the previous stage/bonus round)
    this.player = new Player(this, GAME_WIDTH / 2, GAME_HEIGHT - 80, this.characterId);
    this.player.restorePowerups(getRunState(this).powerups || {});

    // Phase 7 overlays and player wake
    this.reducedEffects = !!this.save.getSetting('reducedEffects');
    this.vignette = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'vignette')
      .setDepth(50).setTint(0x000000).setAlpha(0.35);
    this.damageVignette = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'vignette')
      .setDepth(51).setTint(0xff0000).setAlpha(0);
    this.scanlines = null;
    this.trailEmitter = null;
    if (!this.reducedEffects) {
      this.scanlines = this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'scanline')
        .setOrigin(0, 0).setDepth(49).setAlpha(0.25);
      this.trailEmitter = this.add.particles(0, 0, 'bubble', {
        speed: { min: 8, max: 35 },
        lifespan: 550,
        frequency: 90,
        quantity: 1,
        scale: { start: 0.7, end: 0.1 },
        alpha: { start: 0.55, end: 0 },
        blendMode: 'ADD',
      }).setDepth(2);
      this.trailEmitter.startFollow(this.player, 0, 18);
    }

    // Touch controls (only visible on touch devices)
    this.touchControls = new TouchControls(this);
    this.player.touchControls = this.touchControls;

    // Bullet pools
    this.playerBullets = this.physics.add.group({
      classType: Bullet,
      maxSize: BULLET_POOL_SIZE,
      runChildUpdate: false,
      createCallback: (bullet) => {
        bullet.setTexture('playerBullet');
      },
    });
    // Pre-create bullets
    for (let i = 0; i < BULLET_POOL_SIZE; i++) {
      const b = new Bullet(this, 0, 0, 'playerBullet');
      this.playerBullets.add(b);
    }

    this.enemyBullets = this.physics.add.group({
      classType: Bullet,
      maxSize: ENEMY_BULLET_POOL_SIZE,
      runChildUpdate: false,
      createCallback: (bullet) => {
        bullet.setTexture('enemyBullet');
      },
    });
    for (let i = 0; i < ENEMY_BULLET_POOL_SIZE; i++) {
      const b = new Bullet(this, 0, 0, 'enemyBullet');
      this.enemyBullets.add(b);
    }

    // Enemy group
    this.enemies = this.physics.add.group({
      classType: Enemy,
      runChildUpdate: false,
    });

    // Collectibles group
    this.collectibles = this.physics.add.group({
      classType: Collectible,
      runChildUpdate: false,
    });

    // Debris clouds group
    this.debrisClouds = this.physics.add.group({
      classType: DebrisCloud,
      runChildUpdate: false,
    });

    // Boss weak points group
    this.bossWeakPoints = this.physics.add.group();

    // Particle emitter for explosions
    this.explosionEmitter = this.add.particles(0, 0, 'particle', {
      speed: { min: 50, max: 200 },
      lifespan: 400,
      quantity: 12,
      scale: { start: 1, end: 0 },
      emitting: false,
    });

    // Collisions
    this.physics.add.overlap(
      this.playerBullets,
      this.enemies,
      this.onBulletHitEnemy,
      null,
      this
    );

    this.physics.add.overlap(
      this.enemyBullets,
      this.player,
      this.onEnemyBulletHitPlayer,
      null,
      this
    );

    this.physics.add.overlap(
      this.player,
      this.enemies,
      this.onPlayerHitEnemy,
      null,
      this
    );

    this.physics.add.overlap(
      this.player,
      this.collectibles,
      this.onPlayerCollect,
      null,
      this
    );

    this.physics.add.overlap(
      this.playerBullets,
      this.bossWeakPoints,
      this.onBulletHitWeakPoint,
      null,
      this
    );

    // Spawn director (stage-driven; reproduces baseline pacing in Phase 0)
    this.spawnDirector = new SpawnDirector(
      this, stage, this.currentStage, getRunState(this).difficulty
    );

    // Other spawn timers
    const rules = stage.spawnRules || {};
    this.energySpawnInterval = rules.energyInterval ?? ENERGY_SPAWN_INTERVAL;
    this.debrisSpawnInterval = rules.debrisInterval ?? 8000;
    this.energyTimer = 0;
    this.debrisTimer = 0;
    this.powerupSyncTimer = 0;
    this.playerInZone = null; // track current zone for HUD events

    // Stage name display
    this.events.emit('stageStart', stage.name);

    // Launch HUD
    this.scene.launch('HudScene', {
      gameScene: this,
      stage: this.currentStage,
      score: this.score,
      lives: this.lives,
    });

    // Gameplay starts silent — like Spy Hunter, the theme only drops in when
    // something important happens (a themed powerup or the boss), and stops
    // again after MUSIC_CUE_DURATION.
    if (this.audio) this.audio.stopMusic();
    const cueEffect = stage.cuePowerup;
    this.cueConfig = Object.values(POWERUP_TYPES).find((p) => p.effect === cueEffect) || null;

    // Egg for final stage
    this.egg = null;
    this.eggSpawned = false;

    this.events.emit('scoreChanged', this.score);
    this.events.emit('livesChanged', this.lives);

    // Hazard trails left by drones
    this.events.on('enemyTrail', this.onEnemyTrail, this);

    // Clean up on shutdown
    this.events.once('shutdown', () => {
      this.events.off('enemyTrail', this.onEnemyTrail, this);
      // Powerups are synced into run state during update(); Player.destroy()
      // clears timers on shutdown, so a snapshot here would be empty.
      this.input.keyboard.removeAllKeys(true);
      if (this.audio) this.audio.stopMusic();
      if (this.touchControls) this.touchControls.destroy();
      if (this.stageTheme) this.stageTheme.destroy();
    });
  }

  update(time, delta) {
    if (this.gameOver) return;

    const stage = STAGES[this.currentStage] || STAGES[0];

    // Check debris cloud overlaps — reset zone each frame
    this.player.activeZone = null;
    this.debrisClouds.getChildren().forEach((cloud) => {
      if (!cloud.active) return;
      if (this.physics.overlap(this.player, cloud)) {
        this.player.activeZone = cloud.cloudType;
      }
    });

    // Emit zone change events for HUD
    if (this.player.activeZone !== this.playerInZone) {
      this.playerInZone = this.player.activeZone;
      this.events.emit('zoneChanged', this.playerInZone);
    }

    // Calculate effective scroll speed
    // Base speed + position bonus (higher on screen = faster)
    const playerYRatio = 1 - (this.player.y / GAME_HEIGHT); // 0 at bottom, 1 at top
    const positionMult = 1 + playerYRatio * SCROLL_POSITION_BONUS;
    // Speed boost powerup
    const boostMult = this.player.powerups.speedBoost ? SCROLL_SPEED_BOOST_MULT : 1;

    // Zone scroll modifier (slow zone reduces scroll; speed boost overrides slow zone)
    let zoneMult = 1;
    if (this.player.activeZone && !this.player.powerups.speedBoost) {
      zoneMult = DEBRIS_CLOUD_TYPES[this.player.activeZone].scrollMult;
    }

    this.effectiveScrollSpeed = this.scrollSpeed * positionMult * boostMult * zoneMult;

    // Scroll background and themed parallax layers
    this.bg.tilePositionY -= this.effectiveScrollSpeed * (delta / 1000);
    this.stageTheme.update(this.effectiveScrollSpeed, delta);

    // Stage timer — advances faster with higher scroll speed (drives progress/completion)
    const speedRatio = this.effectiveScrollSpeed / this.scrollSpeed;
    this.stageTimer += (delta / 1000) * speedRatio;
    // Real timers — wall-clock speed
    this.realStageTime += delta / 1000;
    this.totalTime += delta / 1000;
    // Track distance traveled (in pixels scrolled)
    this.stageStats.distanceTraveled += this.effectiveScrollSpeed * (delta / 1000);
    this.events.emit('progressChanged', this.stageTimer / stage.length);
    this.events.emit('timerChanged', this.realStageTime, this.totalTime);

    // Update tube walls
    this.updateTubeWalls(delta);

    // Player input
    this.player.handleInput(time, this.playerBullets);

    // Constrain player to tube
    this.constrainToTube(this.player);

    // Keep carried-over buffs fresh in run state (Player.destroy clears timers on shutdown)
    this.powerupSyncTimer += delta;
    if (this.powerupSyncTimer >= 250) {
      this.powerupSyncTimer = 0;
      this.syncPowerups();

      // Dynamic music layers: boss / low-life intensity
      if (this.audio) {
        let intensity = 0;
        if (this.boss && this.boss.active && !this.boss.defeated) {
          intensity = this.boss.hp / this.boss.maxHp < 0.34 ? 2 : 1;
        } else if (this.lives <= 1) {
          intensity = 1;
        }
        this.audio.setMusicIntensity(intensity);
      }
    }

    // Bullet time slows world entities without changing stage progress
    const btCfg = Object.values(POWERUP_TYPES).find((p) => p.effect === 'bulletTime');
    const worldMult = this.player.powerups.bulletTime ? (btCfg?.worldMult ?? 0.5) : 1;
    const entityScroll = this.effectiveScrollSpeed * worldMult;

    // Update bullets
    this.playerBullets.getChildren().forEach((b) => b.update(time));
    this.enemyBullets.getChildren().forEach((b) => b.update(time));
    if (this.player.powerups.homing) this.steerHomingBullets();

    // Update enemies with current effective scroll speed
    this.enemies.getChildren().forEach((enemy) => {
      if (enemy.active) {
        enemy.update(time, delta * worldMult, this.player.x, this.player.y, this.enemyBullets, entityScroll);
      }
    });

    // Update collectibles with current effective scroll speed
    this.collectibles.getChildren().forEach((c) => {
      if (c.active) c.update(entityScroll);
    });

    // Energy magnet pulls pickups toward the player
    if (this.player.powerups.magnet) this.applyMagnet();

    // Update debris clouds
    this.debrisClouds.getChildren().forEach((cloud) => {
      if (cloud.active) cloud.update(entityScroll);
    });

    // Combo decay
    if (this.comboTimer > 0) {
      this.comboTimer -= delta;
      if (this.comboTimer <= 0 && this.combo > 0) {
        this.combo = 0;
        this.events.emit('comboChanged', 0);
      }
    }

    // Boss update
    if (this.boss && this.boss.active) {
      this.boss.update(time, delta, this.player.x, this.player.y, this.enemyBullets, this);
    }

    // Spawn enemies (paused during the boss phase)
    this.spawnDirector.update(delta, this.stageComplete || this.bossPhase);

    // Spawn energy pickups (character specials apply generically via config)
    const energyInterval = this.energySpawnInterval * this.special('energyIntervalMult', 1);
    this.energyTimer += delta;
    if (this.energyTimer >= energyInterval) {
      this.spawnCollectible('energy');
      this.energyTimer = 0;
    }

    // Guarantee the stage's designated theme pickup (once per stage)
    this.updateMusicCue(delta);

    // Spawn debris clouds
    this.debrisTimer += delta;
    if (this.debrisTimer >= this.debrisSpawnInterval && !this.stageComplete) {
      this.spawnDebrisCloud();
      this.debrisTimer = 0;
    }

    // Check stage completion (boss stages start a boss phase first)
    if (this.stageTimer >= stage.length && !this.stageComplete && !this.bossPhase && !this.bossDefeated) {
      if (stage.boss) {
        this.startBossPhase(stage.boss);
      } else {
        this.stageComplete = true;
        if (this.currentStage === STAGES.length - 1) {
          this.spawnEgg();
        } else {
          this.completeStage();
        }
      }
    }
  }

  // --- Tube wall system ---
  generateTubeTarget() {
    // Keep the tube near the centre so the two walls stay close to equal width
    // and the frame never looks lopsided.
    const center = GAME_WIDTH / 2 + Phaser.Math.Between(-28, 28);
    const width = Phaser.Math.Between(TUBE_MIN_WIDTH, TUBE_MAX_WIDTH);
    this.targetTubeLeft = Math.max(24, center - width / 2);
    this.targetTubeRight = Math.min(GAME_WIDTH - 24, center + width / 2);
  }

  updateTubeWalls(delta) {
    this.tubeChangeTimer += delta;
    if (this.tubeChangeTimer > 2000) {
      this.generateTubeTarget();
      this.tubeChangeTimer = 0;
    }

    // Lerp toward target
    const lerpSpeed = 0.001 * delta;
    this.currentTubeLeft += (this.targetTubeLeft - this.currentTubeLeft) * lerpSpeed;
    this.currentTubeRight += (this.targetTubeRight - this.currentTubeRight) * lerpSpeed;

    // Update wall physics bodies
    this.leftWall.setPosition(this.currentTubeLeft - TUBE_WALL_THICKNESS / 2, GAME_HEIGHT / 2);
    this.rightWall.setPosition(this.currentTubeRight + TUBE_WALL_THICKNESS / 2, GAME_HEIGHT / 2);

    // Draw organic walls
    this.drawTubeWalls();
  }

  drawTubeWalls() {
    const g = this.tubeGraphics;
    g.clear();

    const { wall, wallHighlight, wallDeep, wallRim } = this.stageTheme.palette;
    const left = this.currentTubeLeft;
    const right = this.currentTubeRight;
    const scroll = this.stageTimer * 2;
    const H = GAME_HEIGHT;

    // Outer membrane shadow at the screen edges
    g.fillStyle(wallDeep, 0.95);
    g.fillRect(0, 0, left, H);
    g.fillRect(right, 0, GAME_WIDTH - right, H);

    // Main tissue band — muted body, the accent lives on the rim only
    g.fillStyle(wall, 0.94);
    g.fillRect(0, 0, left, H);
    g.fillRect(right, 0, GAME_WIDTH - right, H);

    // Soft tissue bumps inside the wall face (never cross the rim)
    for (let y = -40; y < H + 44; y += 44) {
      const drift = (scroll * 10) % 44;
      const wob = Math.sin((y + scroll * 18) * 0.045);
      const cy = y + drift;
      const lx = left - 16 + wob * 4;
      const rx = right + 16 - wob * 4;

      if (lx > 10) {
        g.fillStyle(wallHighlight, 0.22);
        g.fillCircle(lx, cy, 8);
        g.fillStyle(wallDeep, 0.3);
        g.fillCircle(lx - 18, cy + 16, 10);
      }
      if (rx < GAME_WIDTH - 10) {
        g.fillStyle(wallHighlight, 0.22);
        g.fillCircle(rx, cy, 8);
        g.fillStyle(wallDeep, 0.3);
        g.fillCircle(rx + 18, cy + 16, 10);
      }
    }

    // Inner shadow just inside the tube edge
    g.fillStyle(0x000000, 0.16);
    g.fillRect(left, 0, 6, H);
    g.fillRect(right - 6, 0, 6, H);

    // Soft coloured glow bleeding into the tube from the rim
    g.fillStyle(wallRim, 0.08);
    g.fillRect(left, 0, 10, H);
    g.fillRect(right - 10, 0, 10, H);

    // Crisp inner rim in the stage accent colour + thin highlight
    g.fillStyle(wallRim, 0.9);
    g.fillRect(left - 2, 0, 2, H);
    g.fillRect(right, 0, 2, H);
    g.fillStyle(0xffffff, 0.18);
    g.fillRect(left - 3, 0, 1, H);
    g.fillRect(right + 2, 0, 1, H);

    // Animated cilia along both inner edges
    g.lineStyle(2, wallRim, 0.55);
    for (let y = -20; y < H + 20; y += 24) {
      const wave = Math.sin(y * 0.08 + scroll * 1.6);
      const len = 5 + wave * 3;
      const drift = (scroll * 8) % 24;
      const cy = y + drift;
      g.lineBetween(left, cy, left + len, cy + wave * 4);
      g.lineBetween(right, cy, right - len, cy - wave * 4);
    }
  }

  constrainToTube(sprite) {
    if (!sprite.active) return;
    const pad = 12;
    if (sprite.x < this.currentTubeLeft + pad) {
      sprite.x = this.currentTubeLeft + pad;
      sprite.body.setVelocityX(0);
    }
    if (sprite.x > this.currentTubeRight - pad) {
      sprite.x = this.currentTubeRight - pad;
      sprite.body.setVelocityX(0);
    }
  }

  syncPowerups() {
    if (this.player) patchRunState(this, { powerups: this.player.serializePowerups() });
  }

  /** Homing shot: gently steer player bullets toward the nearest hostile enemy. */
  steerHomingBullets() {
    const targets = this.enemies.getChildren().filter((e) => e.active && e.config.hostile);
    if (targets.length === 0) return;

    this.playerBullets.getChildren().forEach((bullet) => {
      if (!bullet.active) return;
      let best = null;
      let bestDist = Infinity;
      targets.forEach((enemy) => {
        const d = Phaser.Math.Distance.Between(bullet.x, bullet.y, enemy.x, enemy.y);
        if (d < bestDist) { bestDist = d; best = enemy; }
      });
      if (!best) return;
      const angle = Phaser.Math.Angle.Between(bullet.x, bullet.y, best.x, best.y);
      const speed = this.player.bulletSpeed;
      bullet.body.velocity.x = Phaser.Math.Linear(bullet.body.velocity.x, Math.cos(angle) * speed, 0.08);
      bullet.body.velocity.y = Phaser.Math.Linear(bullet.body.velocity.y, Math.sin(angle) * speed, 0.08);
    });
  }

  /** Energy magnet: pull energy pickups toward the player. */
  applyMagnet() {
    const cfg = Object.values(POWERUP_TYPES).find((p) => p.effect === 'magnet');
    const radius = cfg?.radius ?? 160;
    this.collectibles.getChildren().forEach((c) => {
      if (!c.active || c.collectibleType !== 'energy') return;
      const d = Phaser.Math.Distance.Between(c.x, c.y, this.player.x, this.player.y);
      if (d < radius && d > 1) {
        c.x += (this.player.x - c.x) * 0.08;
        c.y += (this.player.y - c.y) * 0.08;
      }
    });
  }

  // --- Boss phase (Phase 5) ---
  startBossPhase(bossKey) {
    this.bossCfg = BOSSES[bossKey];
    if (!this.bossCfg) { this.completeStage(); return; }

    this.bossPhase = true;
    this.boss = new Boss(this, GAME_WIDTH / 2, -80, bossKey);

    this.events.emit('showMessage', `${this.bossCfg.name}!`);
    // A boss arriving is an "important event": music drops in, then stops.
    if (this.audio) {
      this.audio.playMusicCue(this.bossCfg.musicTrack || 'boss', MUSIC_CUE_DURATION, MUSIC_CUE_FADE_MS);
    }

    this.tweens.add({
      targets: this.boss,
      y: this.boss.baseY,
      duration: 1200,
      ease: 'Sine.easeOut',
      onComplete: () => this.boss.activate(),
    });

    this.physics.add.overlap(this.playerBullets, this.boss, this.onBulletHitBoss, null, this);
    this.physics.add.overlap(this.player, this.boss, this.onPlayerHitBoss, null, this);
  }

  onBulletHitBoss(bullet, boss) {
    if (!bullet.active || !boss.active || !boss.activated || boss.defeated) return;
    if (bullet.pierceLeft > 0) bullet.pierceLeft--;
    else bullet.kill();
    this.damageBoss(1, boss.x, boss.y);
  }

  onBulletHitWeakPoint(bullet, point) {
    if (!bullet.active || !point.active || !this.boss || this.boss.defeated) return;
    if (bullet.pierceLeft > 0) bullet.pierceLeft--;
    else bullet.kill();

    point.hp--;
    point.setTintFill(0xffffff);
    this.time.delayedCall(80, () => { if (point.active) point.clearTint(); });
    this.fx.burst(point.x, point.y, 0xffdd44, 4);
    this.audio.playSfx('sfxCombo', { volume: 0.3 });

    if (point.hp <= 0) {
      this.fx.burst(point.x, point.y, 0xffdd44, 12);
      this.fx.shockwave(point.x, point.y, 0xffdd44, 40, 300);
      this.addScore(this.boss.cfg.weakPointScore);
      point.disableBody(true, true);
      this.boss.vulnerableUntil = this.time.now + 3000;
      this.events.emit('showMessage', 'WEAK POINT BROKEN!');
      this.damageBoss(this.boss.cfg.weakPointDamage, point.x, point.y);
    }
  }

  onPlayerHitBoss(player, boss) {
    if (!player.active || !boss.active || !boss.activated || boss.defeated) return;
    if (player.takeDamage()) this.playerHit();
  }

  damageBoss(amount, x = null, y = null) {
    if (!this.boss || this.boss.defeated) return;
    const bx = x ?? this.boss.x;
    const by = y ?? this.boss.y;
    const dead = this.boss.takeDamage(amount);
    this.fx.burst(bx, by, 0xffdd88, 5);
    this.audio.playSfx('sfxHit', { volume: 0.3 });
    if (dead) this.onBossDefeated();
  }

  onBossDefeated() {
    if (!this.boss || this.boss.defeated) return;
    const boss = this.boss;
    boss.defeat();
    this.bossPhase = false;
    this.bossDefeated = true;
    this.events.emit('bossDefeated');
    this.events.emit('showMessage', 'GUARDIAN DOWN!');
    this.cameras.main.shake(600, 0.015);
    this.fx.shockwave(boss.x, boss.y, 0xffffcc, 200, 700);
    this.audio.playSfx('sfxBossDeath', { volume: 0.6 });

    // Multi-stage explosion
    for (let i = 0; i < 5; i++) {
      this.time.delayedCall(i * 180, () => {
        const x = boss.x + Phaser.Math.Between(-50, 50);
        const y = boss.y + Phaser.Math.Between(-50, 50);
        this.explosionEmitter.emitParticleAt(x, y);
        this.fx.burst(x, y, 0xffdd88, 10);
        this.audio.playSfx('sfxExplosion', { volume: 0.35 });
      });
    }

    this.time.delayedCall(1100, () => {
      boss.setActive(false).setVisible(false);
      boss.body.enable = false;
      this.addScore(boss.cfg.score);
      this.fx.floatingText(boss.x, boss.y, `+${boss.cfg.score}`, UI.colors.gold);
      if (boss.cfg.mini) {
        this.time.delayedCall(800, () => this.completeStage());
      } else {
        this.time.delayedCall(800, () => this.startFertilization());
      }
    });
  }

  /** Fertilization cinematic before the finale rating summary. */
  startFertilization() {
    this.events.emit('showMessage', 'THE EGG IS YOURS!');
    const egg = this.add.image(GAME_WIDTH / 2, 220, 'egg').setScale(0.5).setDepth(6);
    this.fx.glow(GAME_WIDTH / 2, 220, 0xffffaa, 3, 1400);
    this.tweens.add({ targets: egg, scaleX: 2, scaleY: 2, duration: 800, ease: 'Back.easeOut' });
    this.cameras.main.zoomTo(1.12, 800);

    this.time.delayedCall(850, () => {
      this.fx.burst(GAME_WIDTH / 2, 220, 0xffffcc, 30);
      this.fx.starBurst(GAME_WIDTH / 2, 220, 20);
      this.fx.shockwave(GAME_WIDTH / 2, 220, 0xffffcc, 120, 500);
      this.fx.glow(GAME_WIDTH / 2, 220, 0xffffff, 5, 700);
      this.cameras.main.flash(400, 255, 255, 220);
      this.audio.playSfx('sfxPowerup', { volume: 0.6 });
      this.events.emit('showMessage', 'FERTILIZED!');
    });

    this.time.delayedCall(1500, () => {
      // Zygote pulse / heartbeat
      this.tweens.add({ targets: egg, scaleX: 1.7, scaleY: 1.7, duration: 350, yoyo: true, repeat: 1 });
      this.audio.playSfx('sfxStar', { volume: 0.5, rate: 0.8 });
      this.time.delayedCall(400, () => this.audio.playSfx('sfxStar', { volume: 0.4, rate: 0.7 }));
      this.cameras.main.zoomTo(1, 400);
    });

    this.time.delayedCall(2100, () => {
      egg.destroy();
      this.onReachEgg();
    });
  }

  // --- Spawning ---
  spawnEnemy(typeKey = null, xOverride = null, yOverride = null) {
    const type = typeKey || this.spawnDirector.selectEnemyType();
    const x = xOverride ?? Phaser.Math.Between(
      this.currentTubeLeft + 30,
      this.currentTubeRight - 30
    );
    const y = yOverride ?? -40;

    // Reuse or create enemy
    let enemy = this.enemies.getFirstDead(false);
    if (enemy) {
      enemy.init(x, y, type, this.scrollSpeed);
    } else {
      enemy = new Enemy(this, x, y, type);
      enemy.init(x, y, type, this.scrollSpeed);
      this.enemies.add(enemy);
    }
  }

  spawnCollectible(type, xOverride = null) {
    const x = xOverride ?? Phaser.Math.Between(
      this.currentTubeLeft + 20,
      this.currentTubeRight - 20
    );

    let collectible = this.collectibles.getFirstDead(false);
    if (collectible) {
      collectible.spawn(x, -20, type, this.scrollSpeed);
    } else {
      collectible = new Collectible(this, x, -20, type);
      collectible.spawn(x, -20, type, this.scrollSpeed);
      this.collectibles.add(collectible);
    }
  }

  spawnPowerupDrop(x, y, force = false) {
    const dropChance = POWERUP_DROP_CHANCE * this.special('dropMult', 1);
    if (!force && Math.random() > dropChance) return;

    const pool = Object.values(POWERUP_TYPES).filter((p) => (p.dropWeight || 0) > 0);
    const total = pool.reduce((sum, p) => sum + p.dropWeight, 0);
    let roll = Math.random() * total;
    let chosen = pool[0];
    for (const p of pool) {
      roll -= p.dropWeight;
      if (roll <= 0) { chosen = p; break; }
    }
    const type = chosen.icon;
    let collectible = this.collectibles.getFirstDead(false);
    if (collectible) {
      collectible.spawn(x, y, type, this.scrollSpeed);
    } else {
      collectible = new Collectible(this, x, y, type);
      collectible.spawn(x, y, type, this.scrollSpeed);
      this.collectibles.add(collectible);
    }
  }

  spawnDebrisCloud() {
    // Stage config is authoritative; fall back to the legacy minStage filter.
    const available = this.stageConfig.hazards || Object.keys(DEBRIS_CLOUD_TYPES).filter(
      (key) => this.currentStage >= DEBRIS_CLOUD_TYPES[key].minStage
    );
    if (available.length === 0) return;

    const cloudType = Phaser.Utils.Array.GetRandom(available);
    const x = Phaser.Math.Between(
      this.currentTubeLeft + 40,
      this.currentTubeRight - 40
    );
    this.spawnDebrisCloudAt(x, -60, cloudType);
  }

  /** Spawn a specific cloud at a position (used by drone hazard trails). */
  spawnDebrisCloudAt(x, y, cloudType) {
    if (!DEBRIS_CLOUD_TYPES[cloudType]) return;
    let cloud = this.debrisClouds.getFirstDead(false);
    if (cloud) {
      cloud.spawn(x, y, cloudType, this.scrollSpeed);
    } else {
      cloud = new DebrisCloud(this, x, y, cloudType);
      cloud.spawn(x, y, cloudType, this.scrollSpeed);
      this.debrisClouds.add(cloud);
    }
  }

  onEnemyTrail(x, y, cloudType) {
    this.spawnDebrisCloudAt(x, y, cloudType);
  }

  /** Fire a pooled enemy bullet (death bursts, etc.). */
  spawnEnemyBullet(x, y, vx, vy) {
    const bullet = this.enemyBullets.getFirstDead(false);
    if (!bullet) return;
    bullet.enableBody(true, x, y, true, true);
    bullet.setVelocity(vx, vy);
    bullet.birth = this.time.now;
    bullet.lifespan = 2500;
  }

  spawnEgg() {
    this.egg = this.add.image(GAME_WIDTH / 2, -60, 'egg').setDepth(1);
    this.tweens.add({
      targets: this.egg,
      y: 200,
      duration: 3000,
      ease: 'Sine.easeOut',
      onComplete: () => {
        // Pulse the egg
        this.tweens.add({
          targets: this.egg,
          scaleX: 1.1,
          scaleY: 1.1,
          duration: 800,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });

        // Create physics body for egg
        this.physics.add.existing(this.egg, true);
        this.egg.body.setCircle(30, 10, 10);

        this.physics.add.overlap(
          this.player,
          this.egg,
          this.onReachEgg,
          null,
          this
        );

        this.events.emit('showMessage', 'Reach the egg!');
      },
    });
  }

  /** Generic character-special lookup (no characterId string checks). */
  special(name, fallback) {
    return this.characterDef.specialConfig?.[name] ?? fallback;
  }

  addScore(points) {
    points = Math.floor(points * this.special('scoreMult', 1));
    if (this.player && this.player.powerups.scoreMult) {
      const cfg = Object.values(POWERUP_TYPES).find((p) => p.effect === 'scoreMult');
      points *= cfg?.value ?? 2;
    }
    this.score += points;
    patchRunState(this, { score: this.score });
    this.events.emit('scoreChanged', this.score);
  }

  // --- Collision handlers ---
  onBulletHitEnemy(bullet, enemy) {
    if (!bullet.active || !enemy.active) return;

    // Piercing laser shots survive a few enemy hits
    if (bullet.pierceLeft > 0) bullet.pierceLeft--;
    else bullet.kill();
    this.stageStats.shotsHit++;

    // Spy Hunter-style specials: civilian penalty / weapons van
    if (enemy.config.supply) {
      this.grantSupplyPod(enemy);
      return;
    }
    if (enemy.config.friendly) {
      this.penalizeFriendly(enemy);
      return;
    }

    const dead = enemy.takeDamage(1);
    if (dead) this.killEnemy(enemy);
  }

  grantSupplyPod(enemy) {
    // Run-persistent weapon upgrade (single -> triple -> five-way)
    const run = getRunState(this);
    const level = Math.min(2, (run.upgrades?.weaponLevel || 0) + 1);
    patchRunState(this, { upgrades: { ...run.upgrades, weaponLevel: level } });
    this.player.weaponLevel = level;
    this.events.emit('showMessage', level >= 2 ? 'FIVE-WAY CANNON!' : 'WEAPON POD: TRIPLE!');
    this.addScore(enemy.scoreValue);
    this.fx.floatingText(enemy.x, enemy.y, 'WEAPON!', UI.colors.gold);
    this.audio.playSfx('sfxPowerup', { volume: 0.5 });
    this.explosionEmitter.emitParticleAt(enemy.x, enemy.y);
    this.stageStats.enemiesKilled++;
    this.stageStats.powerupsCollected++;
    enemy.deactivate();
  }

  penalizeFriendly(enemy) {
    this.addScore(-CIVILIAN_PENALTY);
    this.stageStats.civiliansHit = (this.stageStats.civiliansHit || 0) + 1;
    this.events.emit('showMessage', 'CIVILIAN! -200');
    this.fx.floatingText(enemy.x, enemy.y, '-200', UI.colors.red);
    this.audio.playSfx('sfxHit', { volume: 0.35 });
    this.explosionEmitter.emitParticleAt(enemy.x, enemy.y);
    enemy.deactivate();
  }

  /** Centralized kill: feedback, score, drops, onDeath behaviors, pooling. */
  /** Combo meter: consecutive kills within 2.5s (display only). */
  registerKill() {
    this.combo++;
    this.comboTimer = 2500;
    this.events.emit('comboChanged', this.combo);
    if (this.combo > 1 && this.combo % 5 === 0) {
      this.audio.playSfx('sfxCombo', { volume: 0.35 });
      this.events.emit('showMessage', `${this.combo} COMBO!`);
    }
  }

  killEnemy(enemy, points = null) {
    const value = points ?? enemy.scoreValue;
    const color = enemy.config.color || 0xffffff;

    // Death animation: particles, two-color burst, shockwave
    this.explosionEmitter.emitParticleAt(enemy.x, enemy.y);
    this.fx.deathBurst(enemy.x, enemy.y, color, 8);
    this.audio.playSfx('sfxExplosion', { volume: 0.4 });

    this.addScore(value);
    this.fx.floatingText(enemy.x, enemy.y - 12, `+${value}`);
    this.stageStats.enemiesKilled++;
    this.registerKill();

    this.spawnPowerupDrop(enemy.x, enemy.y, enemy.config.onDeath === 'guaranteedDrop');
    this.handleEnemyOnDeath(enemy);
    enemy.deactivate();
  }

  handleEnemyOnDeath(enemy) {
    const cfg = enemy.config;
    if (cfg.onDeath === 'split') {
      const count = cfg.splitCount || 2;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const x = Phaser.Math.Clamp(enemy.x + Math.cos(a) * 34, 30, GAME_WIDTH - 30);
        this.spawnEnemy(cfg.splitInto, x, enemy.y + Math.sin(a) * 20);
      }
    } else if (cfg.onDeath === 'burst') {
      const count = cfg.burstCount || 6;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        this.spawnEnemyBullet(
          enemy.x, enemy.y,
          Math.cos(a) * 200, Math.sin(a) * 200
        );
      }
    }
  }

  onEnemyBulletHitPlayer(player, bullet) {
    if (!bullet.active || !player.active) return;

    // Reflect shield: bounce the shot back as a player bullet, take no damage
    if (player.powerups.reflect) {
      const vx = bullet.body.velocity.x;
      const vy = bullet.body.velocity.y;
      bullet.kill();
      const reflected = this.playerBullets.getFirstDead(false);
      if (reflected) {
        reflected.enableBody(true, player.x, player.y - 10, true, true);
        reflected.setVelocity(-vx * 0.8, -Math.abs(vy) * 1.2);
        reflected.birth = this.time.now;
        reflected.lifespan = 1500;
        reflected.pierceLeft = 0;
      }
      this.fx.shockwave(player.x, player.y, 0x88bbff, 26, 220);
      this.audio.playSfx('sfxPickup', { volume: 0.3 });
      return;
    }

    bullet.kill();

    if (player.takeDamage()) {
      this.playerHit();
    }
  }

  onPlayerHitEnemy(player, enemy) {
    if (!player.active || !enemy.active) return;

    // Weapons van grants on contact; civilians are harmless
    if (enemy.config.supply) {
      this.grantSupplyPod(enemy);
      return;
    }
    if (!enemy.config.hostile) return;

    // Tank ram: destroy enemy, no damage to player, full score
    const isRamming = this.characterId === 'tank' && player.ramActive;

    if (!isRamming && player.takeDamage()) {
      this.playerHit();
    }

    // Colliding still destroys the enemy, at half score unless ramming
    this.killEnemy(enemy, isRamming ? enemy.scoreValue : Math.floor(enemy.scoreValue / 2));
  }

  onPlayerCollect(player, collectible) {
    if (!player.active || !collectible.active) return;

    const type = collectible.collectibleType;
    const cfg = Object.values(POWERUP_TYPES).find((p) => p.icon === type);
    if (!cfg) return;

    collectible.pickupEffect();
    this.applyPowerup(cfg);
  }

  /** Resolve any powerup config: instant effects or a timed buff. */
  applyPowerup(cfg) {
    switch (cfg.effect) {
      case 'score':
        this.addScore(cfg.score); // POWERUP_TYPES.ENERGY.score
        this.stageStats.energyCollected++;
        this.audio.playSfx('sfxPickup', { volume: 0.4 });
        return;

      case 'extraLife':
        if (this.lives < RATING.maxLives) {
          this.lives++;
          patchRunState(this, { lives: this.lives });
          this.events.emit('livesChanged', this.lives);
        }
        this.events.emit('showMessage', '1-UP!');
        this.fx.floatingText(this.player.x, this.player.y - 30, '1-UP!', UI.colors.green);
        this.audio.playSfx('sfxOneUp', { volume: 0.5 });
        break;

      case 'screenClear':
        this.clearScreen();
        break;

      default:
        this.player.activatePowerup(cfg.effect);
        this.events.emit('showMessage', `${cfg.label}!`);
        this.events.emit('powerupChanged', cfg.effect, true);
        this.audio.playSfx('sfxPowerup', { volume: 0.4 });
        break;
    }

    if (cfg.effect !== 'score') this.stageStats.powerupsCollected++;
    this.tryStartMusicCue(cfg.effect);
  }

  /**
   * Start a themed pickup's song (once per stage). This is the only way normal
   * gameplay music starts: no looping stage track.
   */
  tryStartMusicCue(effect) {
    if (this.musicCuePlayed || this.gameOver || !this.audio) return;
    const cue = MUSIC_CUES[effect];
    if (!cue) return;
    this.musicCuePlayed = true;
    this.audio.playMusicCue(cue.track, MUSIC_CUE_DURATION, MUSIC_CUE_FADE_MS);
    this.events.emit('showMessage', `THEME: ${cue.label}`);
  }

  /**
   * Every stage offers its designated cue powerup at least once: spawn it early
   * and re-offer it if it drifts off screen uncollected. Only one is on screen
   * at a time, and spawning stops as soon as any theme has played.
   */
  updateMusicCue(delta) {
    if (this.musicCuePlayed || !this.cueConfig || this.gameOver || this.stageComplete) return;
    this.cueSpawnTimer += delta;
    if (this.cueSpawnTimer < MUSIC_CUE_PICKUP_INTERVAL) return;
    this.cueSpawnTimer = 0;
    const icon = this.cueConfig.icon;
    const waiting = this.collectibles.getChildren().some(
      (c) => c.active && c.collectibleType === icon
    );
    if (waiting) return;
    // Offer it right in the player's lane so the stage's theme is reachable.
    const x = Phaser.Math.Clamp(
      this.player.x + Phaser.Math.Between(-18, 18),
      this.currentTubeLeft + 20,
      this.currentTubeRight - 20
    );
    this.spawnCollectible(icon, x);
  }

  /** Shockwave pickup: wipe the screen without triggering enemy death effects. */
  clearScreen() {
    this.enemies.getChildren().slice().forEach((enemy) => {
      if (!enemy.active) return;
      if (enemy.config.friendly) { enemy.deactivate(); return; }
      this.addScore(Math.floor(enemy.scoreValue / 2));
      this.stageStats.enemiesKilled++;
      this.explosionEmitter.emitParticleAt(enemy.x, enemy.y);
      enemy.deactivate();
    });
    this.enemyBullets.getChildren().forEach((b) => { if (b.active) b.kill(); });
    this.fx.shockwave(GAME_WIDTH / 2, GAME_HEIGHT / 2, 0xffffff, 260, 450);
    this.fx.shockwave(this.player.x, this.player.y, 0xffffff, 160, 350);
    this.cameras.main.flash(300, 255, 255, 255);
    this.events.emit('showMessage', 'SHOCKWAVE!');
    this.audio.playSfx('sfxExplosion', { volume: 0.5 });
  }

  onReachEgg() {
    if (this.gameOver) return;
    this.gameOver = true;

    const { stats, rating } = this.finalizeStage();

    this.addScore(SCORE_STAGE_CLEAR * 5 + rating.stars * SCORE_STAR_BONUS); // Big bonus for winning
    stats.stageScore = this.score - this.stageStats.stageStartScore;
    this.recordRating(this.currentStage, rating, stats);

    if (this.save) {
      this.save.addStats({ wins: 1, gamesPlayed: 1 });
      this.save.addHighScore({
        score: this.score,
        character: this.characterId,
        stars: this.save.getTotalStars(),
      });
    }
    patchRunState(this, { score: this.score, totalTime: this.totalTime });
    this.events.emit('showMessage', 'FERTILIZED!');

    // Victory flash
    this.cameras.main.flash(1000, 255, 255, 255);
    this.syncPowerups();

    // Final stage gets a rating summary before the victory screen.
    this.time.delayedCall(2000, () => {
      this.scene.stop('HudScene');
      this.scene.start('StageClearScene', {
        stage: STAGES.length,
        score: this.score,
        lives: this.lives,
        totalTime: this.totalTime,
        stageTime: this.realStageTime,
        character: this.characterId,
        stats,
        rating,
        finale: true,
      });
    });
  }

  playerHit() {
    this.explosionEmitter.emitParticleAt(this.player.x, this.player.y);
    this.audio.playSfx('sfxHit', { volume: 0.5 });
    // Damage vignette + chromatic flash
    this.fx.damageFlash();
    this.tweens.killTweensOf(this.damageVignette);
    this.damageVignette.setAlpha(0.55);
    this.tweens.add({ targets: this.damageVignette, alpha: 0, duration: 450, ease: 'Power2' });
    this.combo = 0;
    this.comboTimer = 0;
    this.events.emit('comboChanged', 0);
    this.player.die();
    this.lives--;
    this.stageStats.hitsTaken++;
    patchRunState(this, { lives: this.lives });
    this.events.emit('livesChanged', this.lives);
    this.cameras.main.shake(200, 0.01);

    if (this.lives <= 0) {
      this.gameOver = true;
      patchRunState(this, { powerups: {} }); // death wipes buffs
      if (this.save) {
        this.save.addStats({ gamesPlayed: 1 });
        this.save.addHighScore({
          score: this.score,
          character: this.characterId,
          stars: this.save.getTotalStars(),
        });
      }
      this.time.delayedCall(1500, () => {
        this.scene.stop('HudScene');
        this.scene.start('GameOverScene', {
          win: false,
          score: this.score,
          stage: this.currentStage,
          totalTime: this.totalTime,
          character: this.characterId,
        });
      });
    } else {
      // Respawn
      this.time.delayedCall(1000, () => {
        if (!this.gameOver) {
          this.player.respawn(GAME_WIDTH / 2, GAME_HEIGHT - 80);
        }
      });
    }
  }

  /** Finalize stats, evaluate the star rating and persist the result. */
  finalizeStage() {
    const stage = STAGES[this.currentStage] || STAGES[0];
    const stats = {
      ...this.stageStats,
      stageScore: this.score - this.stageStats.stageStartScore,
      stageTime: this.realStageTime,
    };
    const rating = evaluateStage(stats, stage, this.realStageTime);
    return { stage, stats, rating };
  }

  /** Record stars in the save + shared run state (best result is kept). */
  recordRating(stageIndex, rating, stats) {
    if (this.save) {
      this.save.recordStage(stageIndex, {
        stars: rating.stars,
        time: stats.stageTime,
        score: stats.stageScore,
      });
      this.save.addStats({ totalKills: stats.enemiesKilled, totalTime: stats.stageTime });
    }
    const run = getRunState(this);
    patchRunState(this, {
      stars: {
        ...run.stars,
        [stageIndex]: Math.max(run.stars[stageIndex] || 0, rating.stars),
      },
    });
  }

  completeStage() {
    const { stage, stats, rating } = this.finalizeStage();

    this.addScore(SCORE_STAGE_CLEAR + rating.stars * SCORE_STAR_BONUS);
    stats.stageScore = this.score - this.stageStats.stageStartScore;
    this.events.emit('showMessage', `${stage.name} cleared!`);
    this.cameras.main.flash(500, 255, 255, 200);

    // 3★ reward: an extra life (never gates progression)
    if (rating.stars >= RATING.extraLifeAtStars && this.lives < RATING.maxLives) {
      this.lives++;
      this.events.emit('livesChanged', this.lives);
      this.events.emit('showMessage', '3 STAR BONUS: EXTRA LIFE!');
    }

    // Unlock the next stage for StageSelectScene and carry run state forward.
    if (this.save) this.save.unlockStage(this.currentStage + 1);
    this.recordRating(this.currentStage, rating, stats);
    patchRunState(this, {
      stage: this.currentStage + 1,
      score: this.score,
      lives: this.lives,
      totalTime: this.totalTime,
    });

    this.syncPowerups();
    this.scene.stop('HudScene');
    this.scene.start('StageClearScene', {
      stage: this.currentStage + 1,
      score: this.score,
      lives: this.lives,
      totalTime: this.totalTime,
      stageTime: this.realStageTime,
      character: this.characterId,
      stats,
      rating,
    });
  }
}
