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

  /** Phase 2 will build 2–3 scrolling layers here. */
  createParallax() {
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
