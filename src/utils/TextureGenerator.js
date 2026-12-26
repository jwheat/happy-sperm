/**
 * Procedural texture generation.
 *
 * - Background tiles, ambient FX, and UI textures are drawn with Phaser
 *   Graphics (lightweight flat primitives).
 * - Gameplay sprites (player, enemies, bosses, pickups, projectiles, egg…)
 *   are generated on Canvas2D with glossy gradients, speculars and rim light
 *   in GlossSprites.js (ART-1, decided: glossy).
 *
 * Called once during BootScene; animations are registered at the end.
 */
import { CHARACTER_IDS, STAGES, BOSSES } from '../config.js';
import { generateGlossTextures } from './GlossSprites.js';

const ANIM_FRAMES = 6;         // frames for sperm swim animations
const ENEMY_ANIM_FRAMES = 4;   // frames for enemy animations

/**
 * 64×64 background tile per stage theme. Base comes from `bgColor`, accents
 * from the stage colour; four pattern families keep stages distinct without
 * competing with gameplay sprites.
 */
function generateStageBackgroundTiles(g) {
  const seen = new Set();

  STAGES.forEach((stage, index) => {
    const key = stage.backgroundTile;
    if (!key || seen.has(key)) return;
    seen.add(key);

    const base = stage.bgColor;
    const accent = stage.color;
    const variant = index % 4;

    g.clear();
    // Deep base wash
    g.fillStyle(base, 1);
    g.fillRect(0, 0, 64, 64);

    // Large soft cells
    g.fillStyle(accent, 0.06);
    g.fillCircle(16, 16, 20);
    g.fillCircle(48, 48, 20);
    g.fillCircle(48, 12, 10);
    g.fillCircle(12, 50, 12);

    if (variant === 0) {
      // Bubbles / tissue pores
      g.fillStyle(accent, 0.10);
      [[8, 30], [30, 8], [56, 34], [34, 56], [22, 44]].forEach(([x, y]) => g.fillCircle(x, y, 4));
      g.lineStyle(1, accent, 0.10);
      [[8, 30], [30, 8], [56, 34], [34, 56]].forEach(([x, y]) => g.strokeCircle(x, y, 7));
    } else if (variant === 1) {
      // Striations / muscle fibres
      g.lineStyle(2, accent, 0.09);
      for (let y = 4; y < 64; y += 12) {
        g.beginPath();
        g.moveTo(0, y);
        for (let x = 0; x <= 64; x += 8) {
          g.lineTo(x, y + Math.sin((x / 64) * Math.PI * 2 + index) * 3);
        }
        g.stroke();
      }
    } else if (variant === 2) {
      // Speckled plasma
      g.fillStyle(accent, 0.13);
      for (let i = 0; i < 24; i++) {
        const x = (i * 37 + index * 11) % 64;
        const y = (i * 53 + index * 7) % 64;
        g.fillCircle(x, y, i % 3 === 0 ? 2 : 1);
      }
    } else {
      // Concentric membranes / cell rings
      g.lineStyle(1, accent, 0.11);
      g.strokeCircle(16, 16, 12);
      g.strokeCircle(16, 16, 5);
      g.strokeCircle(48, 48, 12);
      g.strokeCircle(48, 48, 5);
      g.fillStyle(accent, 0.07);
      g.fillCircle(32, 32, 18);
    }

    // Dark vignette dots keep the tile from looking flat
    g.fillStyle(0x000000, 0.18);
    g.fillCircle(40, 12, 6);
    g.fillCircle(12, 40, 5);

    g.generateTexture(key, 64, 64);
  });

  // Transparent motes tile used for parallax layers (tinted per stage at runtime)
  g.clear();
  g.fillStyle(0xffffff, 0.9);
  [[7, 9], [23, 41], [48, 17], [57, 55], [35, 28], [14, 60]].forEach(([x, y]) => g.fillCircle(x, y, 1));
  g.fillStyle(0xffffff, 0.5);
  [[31, 5], [10, 33], [61, 38], [42, 62]].forEach(([x, y]) => g.fillCircle(x, y, 1));
  g.generateTexture('motes', 64, 64);
}

/**
 * Ambient, particle and UI imagery that stays flat/soft by design.
 */
function generateAmbientTextures(g) {
  // --- Wall tissue texture tile ---
  g.clear();
  g.fillStyle(0xcc4466, 1);
  g.fillRect(0, 0, 32, 32);
  g.fillStyle(0xaa3355, 0.6);
  g.fillCircle(8, 8, 6);
  g.fillCircle(24, 24, 6);
  g.fillStyle(0xdd5577, 0.4);
  g.fillCircle(20, 8, 4);
  g.fillCircle(8, 24, 4);
  g.generateTexture('wallTile', 32, 32);

  // --- Background tile (title/menus) ---
  g.clear();
  g.fillStyle(0x330022, 1);
  g.fillRect(0, 0, 64, 64);
  g.fillStyle(0x440033, 0.3);
  g.fillCircle(16, 16, 8);
  g.fillCircle(48, 48, 8);
  g.fillStyle(0x220011, 0.4);
  g.fillCircle(40, 12, 6);
  g.fillCircle(12, 44, 6);
  g.generateTexture('bgTile', 64, 64);

  // --- Debris clouds ---
  g.clear();
  g.fillStyle(0xcc8822, 0.18);
  g.fillCircle(48, 40, 38);
  g.fillCircle(36, 50, 30);
  g.fillCircle(58, 34, 28);
  g.fillStyle(0xddaa33, 0.15);
  g.fillCircle(46, 42, 24);
  g.fillCircle(38, 36, 18);
  g.fillStyle(0xcc9933, 0.12);
  g.fillCircle(30, 30, 16);
  g.fillCircle(60, 50, 16);
  g.fillCircle(50, 56, 14);
  g.generateTexture('slowCloud', 96, 80);

  g.clear();
  g.fillStyle(0x4488cc, 0.14);
  g.fillCircle(48, 40, 36);
  g.fillCircle(34, 48, 28);
  g.fillCircle(60, 36, 28);
  g.fillStyle(0x66aaff, 0.12);
  g.fillCircle(44, 38, 20);
  g.fillCircle(52, 46, 18);
  g.lineStyle(1, 0xaaddff, 0.25);
  g.beginPath();
  g.moveTo(24, 30); g.lineTo(38, 36); g.lineTo(30, 44); g.lineTo(46, 50);
  g.stroke();
  g.beginPath();
  g.moveTo(56, 24); g.lineTo(50, 38); g.lineTo(62, 42); g.lineTo(54, 56);
  g.stroke();
  g.fillStyle(0xffffff, 0.2);
  g.fillCircle(38, 36, 4);
  g.fillCircle(54, 44, 3);
  g.fillCircle(46, 28, 3);
  g.generateTexture('turbulentCloud', 96, 80);

  // --- Particle ---
  g.clear();
  g.fillStyle(0xffffff, 1);
  g.fillCircle(3, 3, 3);
  g.generateTexture('particle', 6, 6);

  // --- Radial glow (white, tintable, ADD blending) ---
  g.clear();
  for (let i = 10; i >= 1; i--) {
    g.fillStyle(0xffffff, 0.055);
    g.fillCircle(16, 16, i * 1.6);
  }
  g.generateTexture('glow', 32, 32);

  // --- Bubble for the player's wake trail ---
  g.clear();
  g.fillStyle(0xffffff, 0.25);
  g.fillCircle(8, 8, 5);
  g.lineStyle(1, 0xffffff, 0.8);
  g.strokeCircle(8, 8, 5);
  g.generateTexture('bubble', 16, 16);

  // --- CRT scanline tile ---
  g.clear();
  g.fillStyle(0x000000, 0.22);
  g.fillRect(0, 2, 4, 1);
  g.generateTexture('scanline', 4, 4);

  // --- Vignette ---
  g.clear();
  for (let i = 0; i < 28; i++) {
    const t = i / 27;
    g.lineStyle(10, 0xffffff, 0.012 + t * 0.02);
    g.strokeEllipse(240, 360, 480 - i * 8, 720 - i * 12);
  }
  g.generateTexture('vignette', 480, 720);

  // --- Settings gear (flat-topped trapezoid teeth, no "flower" look) ---
  g.clear();
  g.fillStyle(0x88ffcc, 1);
  g.lineStyle(1, 0xffffff, 0.35);
  const teeth = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    [[10.5, -0.38], [15, -0.20], [15, 0.20], [10.5, 0.38]].forEach(([r, off]) => {
      teeth.push({ x: 16 + Math.cos(a + off) * r, y: 16 + Math.sin(a + off) * r });
    });
  }
  g.fillPoints(teeth, true);
  g.strokePoints(teeth, true);
  g.fillStyle(0x1a0a2e, 1);
  g.fillCircle(16, 16, 4.5);
  g.generateTexture('gear', 32, 32);

  // --- Close/cancel icon ---
  g.clear();
  g.fillStyle(0x88ffcc, 1);
  g.fillCircle(16, 16, 12);
  g.fillStyle(0x1a0a2e, 1);
  g.fillCircle(16, 16, 9);
  g.lineStyle(3, 0x88ffcc, 1);
  g.lineBetween(12, 12, 20, 20);
  g.lineBetween(20, 12, 12, 20);
  g.generateTexture('closeIcon', 32, 32);
}

export function generateTextures(scene) {
  // Background / ambient / UI imagery (Phaser Graphics)
  const g = scene.make.graphics({ add: false });
  generateStageBackgroundTiles(g);
  generateAmbientTextures(g);
  g.destroy();

  // Glossy gameplay sprites (Canvas2D) — players, enemies, bosses, pickups,
  // projectiles, egg, turrets, rating stars.
  generateGlossTextures(scene);

  // ===================================================
  // CREATE ANIMATIONS
  // ===================================================

  // Per-character swim & shield animations
  CHARACTER_IDS.forEach((id) => {
    scene.anims.create({
      key: `playerSwim_${id}`,
      frames: Array.from({ length: ANIM_FRAMES }, (_, i) => ({ key: `player_${id}_${i}` })),
      frameRate: 10,
      repeat: -1,
    });

    scene.anims.create({
      key: `playerShieldSwim_${id}`,
      frames: Array.from({ length: ANIM_FRAMES }, (_, i) => ({ key: `playerShield_${id}_${i}` })),
      frameRate: 10,
      repeat: -1,
    });
  });

  // Rival sperm swim
  scene.anims.create({
    key: 'rivalSpermSwim',
    frames: Array.from({ length: ANIM_FRAMES }, (_, i) => ({ key: `rivalSperm_${i}` })),
    frameRate: 10,
    repeat: -1,
  });

  // White blood cell pulse
  scene.anims.create({
    key: 'wbcPulse',
    frames: Array.from({ length: ENEMY_ANIM_FRAMES }, (_, i) => ({ key: `whiteBloodCell_${i}` })),
    frameRate: 4,
    repeat: -1,
  });

  // Antibody wobble
  scene.anims.create({
    key: 'antibodyWobble',
    frames: Array.from({ length: ENEMY_ANIM_FRAMES }, (_, i) => ({ key: `antibody_${i}` })),
    frameRate: 6,
    repeat: -1,
  });

  // Mucus blob pulse
  scene.anims.create({
    key: 'mucusBlobPulse',
    frames: Array.from({ length: ENEMY_ANIM_FRAMES }, (_, i) => ({ key: `mucusBlob_${i}` })),
    frameRate: 3,
    repeat: -1,
  });

  // Phase 3 enemy animations
  const enemyAnims = [
    { key: 'ciliaTurret', anim: 'ciliaTurretPulse', frameRate: 5 },
    { key: 'macrophage', anim: 'macrophagePulse', frameRate: 3 },
    { key: 'virusSwarm', anim: 'virusPulse', frameRate: 8 },
    { key: 'spermicideDrone', anim: 'spermicideDronePulse', frameRate: 6 },
    { key: 'friendlyCell', anim: 'friendlyCellPulse', frameRate: 3 },
    { key: 'supplyPod', anim: 'supplyPodPulse', frameRate: 4 },
  ];
  enemyAnims.forEach((def) => {
    scene.anims.create({
      key: def.anim,
      frames: Array.from({ length: ENEMY_ANIM_FRAMES }, (_, i) => ({ key: `${def.key}_${i}` })),
      frameRate: def.frameRate,
      repeat: -1,
    });
  });

  // Boss pulse animations
  Object.keys(BOSSES).forEach((key) => {
    scene.anims.create({
      key: `boss_${key}Pulse`,
      frames: Array.from({ length: 4 }, (_, i) => ({ key: `boss_${key}_${i}` })),
      frameRate: 4,
      repeat: -1,
    });
  });
}
