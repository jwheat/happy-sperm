/**
 * Per-stage visual theming: background tile, palette and parallax layers.
 *
 * Walls are the quietest layer on screen: the stage colour is mixed toward the
 * stage background for the wall body, and only the rim/glow keeps the raw
 * accent hue. That keeps entities and HUD text readable on every stage.
 */
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';

/** Mix two 0xRRGGBB colours: t = 0 → a, t = 1 → b. */
export function mixColor(a, b, t) {
  const ar = (a >> 16) & 0xff; const ag = (a >> 8) & 0xff; const ab = a & 0xff;
  const br = (b >> 16) & 0xff; const bg = (b >> 8) & 0xff; const bb = b & 0xff;
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return (r << 16) | (g << 8) | bl;
}

export class StageTheme {
  constructor(scene, stageConfig, stageIndex = 0) {
    this.scene = scene;
    this.stage = stageConfig;
    this.stageIndex = stageIndex;
    this.parallax = [];

    const background = stageConfig.bgColor;
    const accent = stageConfig.color;
    // Wall body: mostly background with a hint of the stage hue (≈72% toward bg).
    const wall = mixColor(accent, background, 0.72);

    this.palette = {
      // Background / shadow
      background,
      wallDeep: mixColor(background, 0x000000, 0.35),
      // Wall body + subtle face texture
      wall,
      wallHighlight: mixColor(wall, accent, 0.3),
      // Saturated accent — rim, cilia, glows only
      wallRim: accent,
      glow: accent,
    };
  }

  get wallColor() { return this.palette.wall; }
  get rimColor() { return this.palette.wallRim; }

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
      ? [{ speedMult: 0.20, alpha: 0.20, scale: 1.6, tint: this.palette.glow, key: 'motes' }]
      : [
          { speedMult: 0.18, alpha: 0.16, scale: 1.8, tint: this.palette.glow, key: 'motes' },
          { speedMult: 0.34, alpha: 0.10, scale: 2.1, tint: this.palette.glow, key: 'bubble' },
          { speedMult: 0.42, alpha: 0.22, scale: 1.2, tint: this.palette.background, key: 'motes' },
          { speedMult: 0.70, alpha: 0.26, scale: 0.9, tint: this.palette.glow, key: 'motes' },
        ];

    specs.forEach((spec, i) => {
      const layer = this.scene.add.tileSprite(
        0, 0, GAME_WIDTH, GAME_HEIGHT, spec.key || 'motes'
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
