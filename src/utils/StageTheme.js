/**
 * Per-stage visual theming: background tile, palette and parallax layers.
 *
 * Phase 0 provides the interface plus a default that reproduces the existing
 * single `bgTile` look. Phase 2 generates per-stage tiles and adds layers.
 */
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';

export class StageTheme {
  constructor(scene, stageConfig, stageIndex = 0) {
    this.scene = scene;
    this.stage = stageConfig;
    this.stageIndex = stageIndex;
    this.parallax = [];

    this.palette = {
      wall: stageConfig.color,
      background: stageConfig.bgColor,
      glow: stageConfig.color,
    };
  }

  get wallColor() { return this.palette.wall; }

  createBackground() {
    this.bg = this.scene.add.tileSprite(
      0, 0, GAME_WIDTH, GAME_HEIGHT, this.stage.backgroundTile || 'bgTile'
    ).setOrigin(0, 0).setDepth(-2);
    return this.bg;
  }

  /**
   * Build parallax layers for the stage. Each layer scrolls at a fraction of
   * `effectiveScrollSpeed` (see update), giving depth without touching gameplay.
   */
  createParallax() {
    const reduced = this.scene.registry.get('save')?.getSetting('reducedEffects');
    const specs = reduced
      ? [{ speedMult: 0.20, alpha: 0.20, scale: 1.6, tint: this.palette.glow }]
      : [
          { speedMult: 0.18, alpha: 0.18, scale: 1.8, tint: this.palette.glow },
          { speedMult: 0.42, alpha: 0.26, scale: 1.2, tint: this.palette.background },
          { speedMult: 0.70, alpha: 0.32, scale: 0.9, tint: this.palette.glow },
        ];

    specs.forEach((spec, i) => {
      const layer = this.scene.add.tileSprite(
        0, 0, GAME_WIDTH, GAME_HEIGHT, 'motes'
      ).setOrigin(0, 0).setDepth(-1.5 + i * 0.01);
      layer.setAlpha(spec.alpha);
      layer.setTint(spec.tint);
      layer.setTileScale(spec.scale, spec.scale);
      layer.speedMult = spec.speedMult;
      this.parallax.push(layer);
    });

    return this.parallax;
  }

  /** Scroll extra layers only — the main background is scrolled by GameScene. */
  update(effectiveScrollSpeed, delta) {
    const dt = delta / 1000;
    this.parallax.forEach((layer) => {
      layer.tilePositionY -= effectiveScrollSpeed * layer.speedMult * dt;
    });
  }

  destroy() {
    this.parallax.forEach((layer) => layer.destroy());
    this.parallax = [];
  }
}
