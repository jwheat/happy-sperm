/**
 * Boss entity (Phase 5). Data-driven from `BOSSES` in config.js.
 *
 * Handles phases, telegraphed attack patterns, orbiting weak points and
 * damage feedback. GameScene owns the colliders, defeat handling and finale.
 */
import { BOSSES, ENEMY_BULLET_SPEED, GAME_WIDTH } from '../config.js';

export class Boss extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, bossKey) {
    const cfg = BOSSES[bossKey] || BOSSES.ovumGuardian;
    super(scene, x, y, `boss_${cfg.key}`);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.cfg = cfg;
    this.maxHp = cfg.hp;
    this.hp = cfg.hp;
    this.phase = 1;
    this.baseY = cfg.baseY;
    this.activated = false;
    this.defeated = false;
    this.vulnerableUntil = 0;
    this.attackIndex = 0;
    this.lastAttack = 0;
    this.telegraphing = false;
    this.telegraphAt = 0;

    this.setDepth(4);
    const r = cfg.radius;
    this.body.setCircle(r, cfg.size / 2 - r, cfg.size / 2 - r);
    this.setActive(false).setVisible(false);
    this.body.enable = false;
  }

  /** Called after the entrance tween finishes. */
  activate() {
    this.setActive(true).setVisible(true);
    this.body.enable = true;
    this.activated = true;
    if (this.scene.anims.exists(`boss_${this.cfg.key}Pulse`)) {
      this.play(`boss_${this.cfg.key}Pulse`);
    }
    this.lastAttack = this.scene.time.now + 700;
    this.spawnWeakPoints();
    this.scene.events.emit('bossStart', {
      name: this.cfg.name, maxHp: this.maxHp, phases: this.cfg.phases, mini: !!this.cfg.mini,
    });
    this.scene.events.emit('bossHpChanged', { hp: this.hp, maxHp: this.maxHp, phase: this.phase });
  }

  spawnWeakPoints() {
    const group = this.scene.bossWeakPoints;
    if (!group) return;
    group.getChildren().forEach((p) => { if (p.active) p.disableBody(true, true); });

    for (let i = 0; i < this.cfg.weakPointCount; i++) {
      const point = group.getFirstDead(false) || group.create(0, 0, 'bossWeakPoint');
      point.enableBody(true, this.x, this.y, true, true);
      point.hp = this.cfg.weakPointHp;
      point.orbitAngle = (i / this.cfg.weakPointCount) * Math.PI * 2;
      point.setCircle(10, 2, 2);
      point.setDepth(5).setAlpha(0.95);
      point.clearTint();
    }
  }

  updateWeakPoints(time) {
    const group = this.scene.bossWeakPoints;
    if (!group) return;
    const dist = this.cfg.radius - 14;
    group.getChildren().forEach((point) => {
      if (!point.active) return;
      if (!this.active || this.defeated) { point.disableBody(true, true); return; }
      const a = point.orbitAngle + time / 1000;
      point.body.reset(this.x + Math.cos(a) * dist, this.y + Math.sin(a) * dist);
    });
  }

  update(time, delta, playerX, playerY, enemyBullets, scene) {
    if (!this.active || !this.activated || this.defeated) return;

    // Hover near the top of the tube
    this.body.setVelocity(Math.sin(time / 700) * 55, Math.sin(time / 900) * 15);
    if (this.x < 100) this.x = 100;
    if (this.x > GAME_WIDTH - 100) this.x = GAME_WIDTH - 100;

    this.updateWeakPoints(time);

    // Phase transitions as HP drops
    const ratio = this.hp / this.maxHp;
    const phase = Math.min(this.cfg.phases, Math.max(1, Math.ceil((1 - ratio) * this.cfg.phases)));
    if (phase !== this.phase) {
      this.phase = phase;
      this.vulnerableUntil = 0;
      this.setTintFill(0xffffff);
      scene.time.delayedCall(150, () => { if (this.active) this.clearTint(); });
      scene.events.emit('bossPhaseChanged', phase);
      scene.audio.playSfx('sfxWarning', { volume: 0.45 });
      scene.fx.shockwave(this.x, this.y, 0xffffcc, 90, 400);
      this.spawnWeakPoints();
    }

    // Attacks: charge (tint + pulse) then fire
    const interval = this.cfg.attackInterval / (1 + (this.phase - 1) * 0.25);
    if (this.telegraphing) {
      if (time - this.telegraphAt >= this.cfg.telegraph) {
        this.telegraphing = false;
        this.clearTint();
        this.setScale(1);
        scene.tweens.killTweensOf(this);
        this.performAttack(playerX, playerY, enemyBullets, scene);
        this.lastAttack = time;
      }
    } else if (time > this.lastAttack + interval) {
      this.telegraphing = true;
      this.telegraphAt = time;
      this.setTint(0xff6666);
      scene.audio.playSfx('sfxBossCharge', { volume: 0.4 });
      scene.tweens.add({
        targets: this, scaleX: 1.08, scaleY: 1.08,
        duration: Math.max(80, this.cfg.telegraph / 2), yoyo: true,
      });
    }
  }

  performAttack(playerX, playerY, enemyBullets, scene) {
    const cfg = this.cfg;
    const pattern = cfg.patterns[this.attackIndex % cfg.patterns.length];
    this.attackIndex++;
    const speed = ENEMY_BULLET_SPEED;
    const spawn = (x, y, vx, vy) => {
      const bullet = enemyBullets.getFirstDead(false);
      if (!bullet) return;
      bullet.enableBody(true, x, y, true, true);
      bullet.setVelocity(vx, vy);
      bullet.birth = scene.time.now;
      bullet.lifespan = 3000;
    };

    if (pattern === 'radial') {
      const n = 10 + this.phase * 2;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        spawn(this.x, this.y, Math.cos(a) * speed, Math.sin(a) * speed);
      }
    } else if (pattern === 'sweep') {
      const base = Phaser.Math.Angle.Between(this.x, this.y, playerX, playerY);
      for (let i = 0; i < 7; i++) {
        const a = base + (i - 3) * 0.22;
        spawn(this.x, this.y, Math.cos(a) * speed, Math.sin(a) * speed);
      }
    } else if (pattern === 'aimed') {
      const base = Phaser.Math.Angle.Between(this.x, this.y, playerX, playerY);
      [-0.3, 0, 0.3].forEach((o) => {
        spawn(this.x, this.y + 20, Math.cos(base + o) * speed * 1.2, Math.sin(base + o) * speed * 1.2);
      });
    } else if (pattern === 'adds') {
      for (let i = 0; i < 1 + this.phase; i++) {
        const x = Phaser.Math.Clamp(this.x + (i - 1) * 65, 40, GAME_WIDTH - 40);
        scene.spawnEnemy(cfg.addType, x, -40);
      }
    } else if (pattern === 'wall') {
      // Mucus wall with two gaps
      for (let x = 40; x < GAME_WIDTH - 40; x += 40) {
        if (Math.abs(x - this.x) < 35 || Math.abs(x - playerX) < 35) continue;
        spawn(x, this.y + 30, 0, speed * 0.85);
      }
      scene.spawnDebrisCloudAt(this.x, this.y + 60, 'SLOW');
    }

    scene.audio.playSfx('sfxBossFire', { volume: 0.45 });
    scene.events.emit('showMessage', `${pattern.toUpperCase()}!`);
  }

  takeDamage(amount = 1) {
    if (this.defeated || !this.active) return false;
    const dmg = this.scene.time.now < this.vulnerableUntil ? amount * 2 : amount;
    this.hp = Math.max(0, this.hp - dmg);
    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(80, () => { if (this.active) this.clearTint(); });
    if (this.scene.fx) this.scene.fx.damageNumber(this.x, this.y - this.cfg.radius / 2, dmg);
    this.scene.events.emit('bossHpChanged', { hp: this.hp, maxHp: this.maxHp, phase: this.phase });
    return this.hp <= 0;
  }

  defeat() {
    this.defeated = true;
    this.activated = false;
    this.telegraphing = false;
    this.setTint(0x888888);
    this.scene.tweens.killTweensOf(this);
    const group = this.scene.bossWeakPoints;
    if (group) group.getChildren().forEach((p) => { if (p.active) p.disableBody(true, true); });
  }
}
