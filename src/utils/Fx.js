/**
 * Shared visual "juice" helpers. Purely additive — no gameplay logic.
 * Phase 0 introduces the API; later phases call it from scenes/entities.
 */
import { UI } from './UiStyle.js';

export class Fx {
  constructor(scene) {
    this.scene = scene;
    this.reduced = !!scene.registry.get('save')?.getSetting('reducedEffects');
  }

  /** Scale particle counts down when reduced effects are enabled. */
  count(value) {
    return this.reduced ? Math.max(2, Math.ceil(value * 0.35)) : value;
  }

  floatingText(x, y, text, color = UI.colors.gold, fontSize = '14px') {
    const label = this.scene.add.text(x, y, text, {
      fontSize,
      fontFamily: UI.fonts.numerics,
      color,
    }).setOrigin(0.5).setDepth(20);

    this.scene.tweens.add({
      targets: label,
      y: y - 40,
      alpha: 0,
      duration: 800,
      ease: 'Power2',
      onComplete: () => label.destroy(),
    });
    return label;
  }

  damageNumber(x, y, amount, color = UI.colors.red) {
    return this.floatingText(x, y, `-${amount}`, color);
  }

  /** Expanding ring using a short-lived scale tween. */
  shockwave(x, y, color = 0xffffff, radius = 40, duration = 300) {
    const base = 4;
    const ring = this.scene.add.circle(x, y, base);
    ring.setStrokeStyle(2, color, 0.9);
    ring.setFillStyle(color, 0);
    ring.setDepth(5);
    this.scene.tweens.add({
      targets: ring,
      scale: radius / base,
      alpha: 0,
      duration,
      onComplete: () => ring.destroy(),
    });
    return ring;
  }

  /** Colored particle burst; emitter is destroyed shortly afterwards. */
  burst(x, y, color = 0xffdd00, count = 12) {
    const n = this.count(count);
    const emitter = this.scene.add.particles(0, 0, 'particle', {
      speed: { min: 50, max: 180 },
      lifespan: 400,
      quantity: n,
      scale: { start: 1, end: 0 },
      tint: color,
      blendMode: 'ADD',
      emitting: false,
    });
    emitter.emitParticleAt(x, y, n);
    this.scene.time.delayedCall(500, () => emitter.destroy());
    return emitter;
  }

  /** Two-color death explosion + shockwave ring. */
  deathBurst(x, y, color = 0xffffff, count = 8) {
    this.burst(x, y, color, count);
    this.burst(x, y, 0xffffff, Math.max(2, Math.floor(count / 2)));
    this.shockwave(x, y, color, 30, 260);
  }

  starBurst(x, y, count = 16) {
    return this.burst(x, y, 0xffdd00, count);
  }

  /** Chromatic double-flash for taking damage. */
  damageFlash() {
    this.scene.cameras.main.flash(90, 255, 60, 60);
    this.scene.time.delayedCall(90, () => {
      if (this.scene.sys.isActive()) this.scene.cameras.main.flash(90, 60, 160, 255);
    });
  }

  /** Short-lived ADD-blended glow sprite (used for cinematics). */
  glow(x, y, color = 0xffffff, scale = 2, duration = 800) {
    const image = this.scene.add.image(x, y, 'glow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(color)
      .setScale(scale)
      .setDepth(5);
    this.scene.tweens.add({
      targets: image,
      alpha: 0,
      scale: scale * 1.5,
      duration,
      onComplete: () => image.destroy(),
    });
    return image;
  }

  flash(duration = 120, r = 255, g = 255, b = 255) {
    this.scene.cameras.main.flash(duration, r, g, b);
  }

  shake(duration = 150, intensity = 0.01) {
    this.scene.cameras.main.shake(duration, intensity);
  }

  /**
   * Brief physics freeze for impact feedback. Opt-in; uses a window timer so
   * pausing the physics world doesn't freeze the timer that resumes it.
   */
  hitStop(ms = 60) {
    const world = this.scene.physics && this.scene.physics.world;
    if (!world) return;
    world.pause();
    window.setTimeout(() => {
      if (this.scene.sys.isActive()) world.resume();
    }, ms);
  }
}
