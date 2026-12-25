import { GAME_HEIGHT, POWERUP_TYPES } from '../config.js';

export class Collectible extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, type) {
    super(scene, x, y, type);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.collectibleType = type;
    this.setActive(false);
    this.setVisible(false);
    this.body.enable = false;

    // Additive glow halo, one per pooled collectible (Phase 7)
    this.halo = scene.add.image(x, y, 'glow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(2)
      .setVisible(false);
    this.showHalo = !scene.registry.get('save')?.getSetting('reducedEffects');
  }

  spawn(x, y, type, scrollSpeed) {
    this.collectibleType = type;
    this.setTexture(type);
    this.enableBody(true, x, y, true, true);
    this.setVelocityY(scrollSpeed * 0.5 + 30);
    this.setScale(1).setAlpha(1);

    const cfg = Object.values(POWERUP_TYPES).find((p) => p.icon === type);
    if (this.halo) {
      this.halo.setPosition(x, y)
        .setTint(cfg?.color ?? 0xffff88)
        .setScale(1.4)
        .setAlpha(0.5)
        .setVisible(this.showHalo);
    }

    // Gentle floating animation
    this.scene.tweens.add({
      targets: this,
      x: x + Phaser.Math.Between(-15, 15),
      duration: 1500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    return this;
  }

  update(effectiveScrollSpeed) {
    if (!this.active) return;

    // Update velocity based on current effective scroll speed
    if (effectiveScrollSpeed !== undefined) {
      this.setVelocityY(effectiveScrollSpeed * 0.5 + 30);
    }
    if (this.halo && this.showHalo) {
      this.halo.setPosition(this.x, this.y);
      this.halo.setAlpha(0.4 + Math.sin(this.scene.time.now / 200) * 0.12);
    }

    // Off screen
    if (this.y > GAME_HEIGHT + 30) {
      this.kill();
    }
  }

  kill() {
    this.setActive(false);
    this.setVisible(false);
    this.body.enable = false;
    this.setVelocity(0, 0);
    this.scene.tweens.killTweensOf(this);
    if (this.halo) this.halo.setVisible(false);
  }

  pickupEffect() {
    // Scale up and fade (halo fades with it)
    this.scene.tweens.add({
      targets: this,
      scaleX: 2,
      scaleY: 2,
      alpha: 0,
      duration: 200,
      onComplete: () => {
        this.kill();
        this.setScale(1);
        this.setAlpha(1);
      },
    });
    if (this.halo && this.showHalo) {
      this.scene.tweens.add({
        targets: this.halo,
        alpha: 0,
        scale: 2.4,
        duration: 220,
        onComplete: () => this.halo.setVisible(false),
      });
    }
  }
}
