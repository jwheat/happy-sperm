import { ENEMY_TYPES, ENEMY_BULLET_SPEED, GAME_WIDTH } from '../config.js';

/** Look up a type definition by its key (config is the single source of truth). */
function getEnemyConfig(typeKey) {
  return Object.values(ENEMY_TYPES).find((t) => t.key === typeKey)
    || Object.values(ENEMY_TYPES)[0];
}

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, typeKey) {
    const config = getEnemyConfig(typeKey);
    super(scene, x, y, config.key);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.config = config;
    this.setActive(false);
    this.setVisible(false);
    this.body.enable = false;
  }

  init(x, y, typeKey, scrollSpeed) {
    const cfg = getEnemyConfig(typeKey);
    this.config = cfg;
    this.hp = cfg.hp;
    this.armorLeft = cfg.armor || 0;
    this.scoreValue = cfg.score;
    this.enemyType = typeKey;
    this.setPosition(x, y);
    this.lastFired = 0;
    this.lastTrail = 0;
    this.zigzagTimer = 0;
    this.zigzagDir = Phaser.Math.Between(0, 1) ? 1 : -1;
    this.phaseOffset = Phaser.Math.Between(0, 2000);
    this.telegraphing = false;
    this.telegraphAt = 0;
    this.playedChaseSound = false;
    this.scrollSpeed = scrollSpeed;
    this.body.enable = true;
    this.setActive(true);
    this.setVisible(true);
    this.setScale(1);
    this.clearTint();
    this.setVelocity(0, 0);

    // Animation (also sets the correct texture)
    if (cfg.anim && this.scene.anims.exists(cfg.anim)) {
      this.play(cfg.anim);
    } else {
      this.setTexture(cfg.key);
    }

    this.setupPips();
    return this;
  }

  /** One graphics object per pooled enemy, only for tanks/armored enemies. */
  setupPips() {
    const total = this.config.hp + (this.config.armor || 0);
    if (total <= 2) {
      if (this.pipGraphics) this.pipGraphics.clear();
      return;
    }
    if (!this.pipGraphics) this.pipGraphics = this.scene.add.graphics().setDepth(6);
    this.drawPips();
  }

  drawPips() {
    if (!this.pipGraphics || !this.active) return;
    const g = this.pipGraphics;
    g.clear();
    const armor = this.armorLeft || 0;
    const total = this.config.hp + (this.config.armor || 0);
    const w = 5;
    const gap = 1;
    const startX = this.x - (total * (w + gap) - gap) / 2;
    const y = this.y - this.height / 2 - 9;

    for (let i = 0; i < total; i++) {
      const isArmor = i < armor;
      const isHp = !isArmor && i - armor < this.hp;
      g.fillStyle(isArmor ? 0x44aaff : (isHp ? 0xffdd44 : 0x333333), 0.9);
      g.fillRect(startX + i * (w + gap), y, w, 3);
    }
  }

  /** Movement patterns come entirely from `config.movement`. */
  computeVelocity(time, delta, playerX, playerY, scroll) {
    const cfg = this.config;
    const speed = cfg.speed;
    let vy = cfg.movement === 'stationary' ? scroll * 0.3 : speed + scroll * 0.3;
    let vx = 0;

    switch (cfg.movement) {
      case 'zigzag':
        this.zigzagTimer += delta;
        if (this.zigzagTimer > 800) {
          this.zigzagDir *= -1;
          this.zigzagTimer = 0;
        }
        vx = speed * 1.2 * this.zigzagDir;
        break;

      case 'chase':
        if (playerX !== undefined) vx = Math.sign(playerX - this.x) * speed * 0.8;
        // One-shot entrance sound for the chase behavior (not a dive attack).
        if (!this.playedChaseSound && this.y > 0) {
          this.playedChaseSound = true;
          this.scene.audio.playSfx('sfxChase', { volume: 0.3 });
        }
        break;

      case 'sine':
        vx = Math.sin((time + this.phaseOffset) / 250) * speed * 1.1;
        break;

      case 'formation':
        vx = Math.sin((time + this.phaseOffset) / 180) * speed * 0.9;
        break;

      case 'orbit': {
        const a = (time + this.phaseOffset) / 300;
        vx = Math.cos(a) * speed;
        vy += Math.sin(a) * 30;
        break;
      }

      case 'dive':
        if (playerX !== undefined) vx = Math.sign(playerX - this.x) * speed * 0.4;
        vy += speed * 0.6;
        break;

      case 'escort':
        vx = Math.sin((time + this.phaseOffset) / 600) * speed * 0.7;
        break;

      case 'stationary':
      case 'drift':
      default:
        break;
    }

    return { vx, vy };
  }

  update(time, delta, playerX, playerY, enemyBullets, effectiveScrollSpeed) {
    if (!this.active) return;

    const scroll = effectiveScrollSpeed !== undefined
      ? effectiveScrollSpeed : (this.scrollSpeed || 0);
    const { vx, vy } = this.computeVelocity(time, delta, playerX, playerY, scroll);
    this.setVelocity(vx, vy);

    if (this.x < 20) this.x = 20;
    if (this.x > GAME_WIDTH - 20) this.x = GAME_WIDTH - 20;

    this.handleAttack(time, playerX, playerY, enemyBullets);
    this.handleTrail(time);
    if (this.pipGraphics) this.drawPips();

    if (this.y > this.scene.game.config.height + 60) this.deactivate();
  }

  /** Attack with optional telegraph window (charge tint + pulse). */
  handleAttack(time, playerX, playerY, bulletGroup) {
    const cfg = this.config;
    if (!cfg.attack || !cfg.fireRate || this.y < 0 || this.y > this.scene.game.config.height - 30) return;

    if (this.telegraphing) {
      if (time - this.telegraphAt >= (cfg.telegraph || 0)) {
        this.fireAttack(time, playerX, playerY, bulletGroup);
        this.lastFired = time;
        this.telegraphing = false;
        this.clearTint();
        this.setScale(1);
        this.scene.tweens.killTweensOf(this);
      }
      return;
    }

    if (time > this.lastFired + cfg.fireRate) {
      if (cfg.telegraph > 0) {
        this.telegraphing = true;
        this.telegraphAt = time;
        this.setTint(0xff6666);
        this.scene.tweens.add({
          targets: this,
          scaleX: 1.15,
          scaleY: 1.15,
          duration: Math.max(60, cfg.telegraph / 2),
          yoyo: true,
        });
      } else {
        this.fireAttack(time, playerX, playerY, bulletGroup);
        this.lastFired = time;
      }
    }
  }

  fireAttack(time, playerX, playerY, bulletGroup) {
    const cfg = this.config;

    if (cfg.attack === 'spread') {
      const base = Phaser.Math.Angle.Between(this.x, this.y, playerX, playerY);
      const n = cfg.spreadCount || 3;
      const spread = cfg.spreadAngle || 0.4;
      for (let i = 0; i < n; i++) {
        const a = base + (i - (n - 1) / 2) * (spread * 2 / Math.max(1, n - 1));
        this.spawnBullet(bulletGroup, Math.cos(a) * ENEMY_BULLET_SPEED, Math.sin(a) * ENEMY_BULLET_SPEED, time);
      }
    } else if (cfg.attack === 'burst') {
      const n = cfg.burstCount || 6;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        this.spawnBullet(bulletGroup, Math.cos(a) * ENEMY_BULLET_SPEED, Math.sin(a) * ENEMY_BULLET_SPEED, time);
      }
    } else {
      // aimed
      const a = Phaser.Math.Angle.Between(this.x, this.y, playerX, playerY);
      this.spawnBullet(bulletGroup, Math.cos(a) * ENEMY_BULLET_SPEED, Math.sin(a) * ENEMY_BULLET_SPEED, time);
    }

    this.scene.audio.playSfx('sfxEnemyShoot', { volume: 0.25 });
  }

  spawnBullet(bulletGroup, vx, vy, time) {
    const bullet = bulletGroup.getFirstDead(false);
    if (!bullet) return;
    bullet.enableBody(true, this.x, this.y + 12, true, true);
    bullet.setVelocity(vx, vy);
    bullet.birth = time;
    bullet.lifespan = 2500;
  }

  handleTrail(time) {
    const cfg = this.config;
    if (!cfg.trail || this.y < 0 || this.y > this.scene.game.config.height) return;
    if (time > this.lastTrail + (cfg.trailInterval || 1200)) {
      this.lastTrail = time;
      this.scene.events.emit('enemyTrail', this.x, this.y, cfg.trail);
    }
  }

  takeDamage(amount = 1) {
    // Armor deflects whole hits before HP is touched.
    if (this.armorLeft > 0) {
      this.armorLeft--;
      this.setTintFill(0x88ccff);
      this.scene.time.delayedCall(80, () => { if (this.active) this.clearTint(); });
      this.scene.audio.playSfx('sfxHitEnemy', { volume: 0.3 });
      this.drawPips();
      return false;
    }

    this.hp -= amount;
    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(80, () => { if (this.active) this.clearTint(); });
    if (this.hp > 0) this.scene.audio.playSfx('sfxHitEnemy', { volume: 0.22 });
    if (this.scene.fx) this.scene.fx.damageNumber(this.x, this.y - 12, amount);
    this.drawPips();
    return this.hp <= 0;
  }

  /** Pool-friendly deactivation: also hides pips/tints/telegraph state. */
  deactivate() {
    this.setActive(false);
    this.setVisible(false);
    this.body.enable = false;
    this.setVelocity(0, 0);
    this.setScale(1);
    this.clearTint();
    this.telegraphing = false;
    this.scene.tweens.killTweensOf(this);
    if (this.pipGraphics) this.pipGraphics.clear();
  }
}
