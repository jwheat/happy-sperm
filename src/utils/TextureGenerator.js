/**
 * Procedurally generates all game textures and animations.
 * Called once during BootScene.
 */

const ANIM_FRAMES = 6;  // frames for sperm swim animations
const ENEMY_ANIM_FRAMES = 4; // frames for enemy animations

// --- Helper: draw a wiggling sperm tail using sine wave ---
function drawSpermTail(g, startX, startY, phase, color, alpha, segments, segLen, amplitude) {
  g.lineStyle(2, color, alpha);
  g.beginPath();
  g.moveTo(startX, startY);
  for (let i = 1; i <= segments; i++) {
    const t = i / segments;
    // Amplitude grows toward the tip for natural tail motion
    const amp = amplitude * (0.3 + t * 0.7);
    const x = startX + Math.sin(phase + t * Math.PI * 2.5) * amp;
    const y = startY + i * segLen;
    g.lineTo(x, y);
  }
  g.stroke();
}

// --- Helper: draw sperm head ---
function drawSpermHead(g, cx, cy, headColor, nucleusColor, headW, headH, nucW, nucH) {
  g.fillStyle(headColor, 1);
  g.fillEllipse(cx, cy, headW, headH);
  g.fillStyle(nucleusColor, 0.6);
  g.fillEllipse(cx, cy - 2, nucW, nucH);
}

// --- Helper: draw bowtie at the neck ---
function drawBowtie(g, cx, cy, ribbonColor) {
  g.fillStyle(ribbonColor, 0.9);
  // Left triangle
  g.fillTriangle(cx, cy, cx - 5, cy - 3, cx - 5, cy + 3);
  // Right triangle
  g.fillTriangle(cx, cy, cx + 5, cy - 3, cx + 5, cy + 3);
  // Center knot
  g.fillCircle(cx, cy, 1.5);
}

// Dark contour behind a sprite so it separates from every stage palette.
function drawSpermContour(g, cx, headCy, tailX, tailY, tailPhase, tailAmp) {
  drawSpermTail(g, tailX, tailY, tailPhase, 0x0b0616, 0.8, 8, 4, tailAmp + 0.9);
  g.fillStyle(0x0b0616, 0.85);
  g.fillEllipse(cx, headCy + 1, 22, 26);
}

import { CHARACTERS, CHARACTER_IDS, STAGES, BOSSES } from '../config.js';

/**
 * Generate a 64x64 background tile for a stage theme. Base comes from `bgColor`,
 * accents from `color`; the pattern varies by theme index so every stage reads
 * differently while staying cheap (a handful of Graphics calls at boot only).
 */
function generateStageBackgroundTiles(g) {
  const seen = new Set();

  STAGES.forEach((stage, index) => {
    const key = stage.backgroundTile;
    if (!key || seen.has(key)) return;
    seen.add(key);

    const base = stage.bgColor;
    const accent = stage.color;
    const variant = index % 3;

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
      // Striations / muscle fibers
      g.lineStyle(2, accent, 0.09);
      for (let y = 4; y < 64; y += 12) {
        g.beginPath();
        g.moveTo(0, y);
        for (let x = 0; x <= 64; x += 8) {
          g.lineTo(x, y + Math.sin((x / 64) * Math.PI * 2 + index) * 3);
        }
        g.stroke();
      }
    } else {
      // Speckled plasma
      g.fillStyle(accent, 0.13);
      for (let i = 0; i < 24; i++) {
        const x = (i * 37 + index * 11) % 64;
        const y = (i * 53 + index * 7) % 64;
        g.fillCircle(x, y, i % 3 === 0 ? 2 : 1);
      }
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

// --- Phase 3 enemies: 4 animation frames + a static texture each ---
const NEW_ENEMY_FRAMES = [
  {
    key: 'ciliaTurret', anim: 'ciliaTurretPulse', w: 32, h: 32, frameRate: 5,
    draw(g, f) {
      const t = (f / 4) * Math.PI * 2;
      g.lineStyle(2, 0x44ddff, 0.8);
      for (let i = 0; i < 8; i++) {
        const a = t + i * Math.PI / 4;
        g.lineBetween(16 + Math.cos(a) * 9, 16 + Math.sin(a) * 9,
          16 + Math.cos(a) * 15, 16 + Math.sin(a) * 15);
      }
      g.fillStyle(0x334455, 1); g.fillCircle(16, 16, 10);
      g.fillStyle(0x44ddff, 0.8); g.fillCircle(16, 16, 6);
      g.fillStyle(0xff4444, 0.9); g.fillCircle(16, 16, 2 + f * 0.4);
    },
  },
  {
    key: 'macrophage', anim: 'macrophagePulse', w: 40, h: 40, frameRate: 3,
    draw(g, f) {
      const t = (f / 4) * Math.PI * 2;
      const r = 16 + Math.sin(t) * 2;
      g.fillStyle(0x88cc44, 0.8);
      g.fillCircle(20, 20, r);
      for (let i = 0; i < 5; i++) {
        const a = t + i * Math.PI * 2 / 5;
        g.fillCircle(20 + Math.cos(a) * 11, 20 + Math.sin(a) * 11, 8);
      }
      g.fillStyle(0x446622, 0.7); g.fillCircle(20, 20, 8);
      g.fillStyle(0xccff88, 0.5); g.fillCircle(17, 17, 3);
    },
  },
  {
    key: 'virusSwarm', anim: 'virusPulse', w: 24, h: 24, frameRate: 8,
    draw(g, f) {
      const t = (f / 4) * Math.PI * 2;
      g.fillStyle(0xaa66ff, 1);
      for (let i = 0; i < 8; i++) {
        const a = t + i * Math.PI / 4;
        const cx = 12 + Math.cos(a) * 9;
        const cy = 12 + Math.sin(a) * 9;
        g.fillTriangle(cx, cy,
          12 + Math.cos(a - 0.3) * 5, 12 + Math.sin(a - 0.3) * 5,
          12 + Math.cos(a + 0.3) * 5, 12 + Math.sin(a + 0.3) * 5);
      }
      g.fillCircle(12, 12, 7);
      g.fillStyle(0xffccff, 0.7); g.fillCircle(12, 12, 3);
    },
  },
  {
    key: 'spermicideDrone', anim: 'spermicideDronePulse', w: 32, h: 32, frameRate: 6,
    draw(g, f) {
      const sway = Math.sin((f / 4) * Math.PI * 2) * 3;
      g.fillStyle(0x884422, 1); g.fillRoundedRect(8, 12, 16, 12, 3);
      g.fillStyle(0xff8844, 1); g.fillRoundedRect(10, 10, 12, 12, 3);
      g.lineStyle(2, 0xffcc88, 0.9);
      g.lineBetween(4 + sway, 8, 28 - sway, 8);
      g.lineBetween(6, 24, 26, 24);
      g.fillStyle(0xff2222, 0.9); g.fillCircle(16, 16, 2 + (f % 2));
    },
  },
  {
    key: 'friendlyCell', anim: 'friendlyCellPulse', w: 32, h: 32, frameRate: 3,
    draw(g, f) {
      const r = 11 + Math.sin((f / 4) * Math.PI * 2) * 1.5;
      g.fillStyle(0x88ffaa, 0.85); g.fillCircle(16, 16, r);
      g.lineStyle(2, 0xffffff, 0.8); g.strokeCircle(16, 16, r);
      // Friendly "+" marker
      g.lineStyle(2, 0x225533, 0.9);
      g.lineBetween(12, 16, 20, 16);
      g.lineBetween(16, 12, 16, 20);
      g.fillStyle(0xffffff, 0.5); g.fillCircle(13, 12, 2);
    },
  },
  {
    key: 'supplyPod', anim: 'supplyPodPulse', w: 32, h: 32, frameRate: 4,
    draw(g, f) {
      const glow = 0.5 + (f % 2) * 0.3;
      g.fillStyle(0xffdd44, glow); g.fillRoundedRect(4, 8, 24, 16, 4);
      g.lineStyle(2, 0xffffff, 0.8); g.strokeRoundedRect(4, 8, 24, 16, 4);
      g.fillStyle(0x332200, 1);
      g.fillTriangle(10, 12, 10, 20, 16, 16);
      g.fillTriangle(18, 12, 18, 20, 24, 16);
      g.fillStyle(0xffff88, 0.9); g.fillRect(14, 4, 4, 4 + f);
    },
  },
];

/** Phase 5 boss textures: 4 pulse frames + static texture per boss, weak point icon. */
function drawBoss(g, key, f) {
  const cfg = BOSSES[key];
  const size = cfg.size;
  const c = size / 2;
  const t = (f / 4) * Math.PI * 2;
  const isGuardian = key === 'ovumGuardian';
  const main = isGuardian ? 0xffffcc : 0x44ddaa;
  const inner = isGuardian ? 0xffdd88 : 0x2288aa;
  const accent = isGuardian ? 0xff6688 : 0xaaffee;

  // Rotating membrane cilia
  g.lineStyle(3, accent, 0.8);
  for (let i = 0; i < 16; i++) {
    const a = t + i * Math.PI * 2 / 16;
    g.lineBetween(c + Math.cos(a) * (cfg.radius - 2), c + Math.sin(a) * (cfg.radius - 2),
      c + Math.cos(a) * (cfg.radius + 9), c + Math.sin(a) * (cfg.radius + 9));
  }

  // Layered membrane
  g.fillStyle(main, 0.55); g.fillCircle(c, c, cfg.radius);
  g.fillStyle(main, 0.85); g.fillCircle(c, c, cfg.radius - 10);
  g.lineStyle(3, accent, 0.7); g.strokeCircle(c, c, cfg.radius - 10);
  g.fillStyle(inner, 0.8); g.fillCircle(c, c, cfg.radius - 24);

  // Nucleus / core eye
  const pulse = 6 + Math.sin(t) * 2;
  g.fillStyle(isGuardian ? 0xff4444 : 0xffdd44, 0.9);
  g.fillCircle(c, c, pulse);
  g.fillStyle(0xffffff, 0.8);
  g.fillCircle(c - pulse * 0.3, c - pulse * 0.3, 2);

  // Phase markings
  g.lineStyle(2, accent, 0.5);
  for (let i = 0; i < cfg.phases; i++) {
    const a = -Math.PI / 2 + i * Math.PI * 2 / cfg.phases;
    g.strokeCircle(c + Math.cos(a) * (cfg.radius - 18), c + Math.sin(a) * (cfg.radius - 18), 4);
  }
}

function generateBossTextures(g, scene) {
  Object.keys(BOSSES).forEach((key) => {
    const cfg = BOSSES[key];
    for (let f = 0; f < 4; f++) {
      g.clear();
      drawBoss(g, key, f);
      g.generateTexture(`boss_${key}_${f}`, cfg.size, cfg.size);
    }
    g.clear();
    drawBoss(g, key, 0);
    g.generateTexture(`boss_${key}`, cfg.size, cfg.size);

    scene.anims.create({
      key: `boss_${key}Pulse`,
      frames: Array.from({ length: 4 }, (_, i) => ({ key: `boss_${key}_${i}` })),
      frameRate: 4,
      repeat: -1,
    });
  });

  // Weak point target
  g.clear();
  g.fillStyle(0xffdd44, 0.9); g.fillCircle(12, 12, 9);
  g.lineStyle(2, 0xffffff, 0.9); g.strokeCircle(12, 12, 9);
  g.fillStyle(0xff4444, 0.9); g.fillCircle(12, 12, 4);
  g.generateTexture('bossWeakPoint', 24, 24);
}

function generateNewEnemyFrames(g, scene) {
  NEW_ENEMY_FRAMES.forEach((def) => {
    for (let f = 0; f < ENEMY_ANIM_FRAMES; f++) {
      g.clear();
      def.draw(g, f);
      g.generateTexture(`${def.key}_${f}`, def.w, def.h);
    }
    // Static fallback texture for the instructions screen
    g.clear();
    def.draw(g, 0);
    g.generateTexture(def.key, def.w, def.h);

    scene.anims.create({
      key: def.anim,
      frames: Array.from({ length: ENEMY_ANIM_FRAMES }, (_, i) => ({ key: `${def.key}_${i}` })),
      frameRate: def.frameRate,
      repeat: -1,
    });
  });
}

export function generateTextures(scene) {
  const g = scene.make.graphics({ add: false });

  // Per-stage background tiles + parallax motes (Phase 2)
  generateStageBackgroundTiles(g);

  // ===================================================
  // STATIC TEXTURES (used by instructions screen, etc.)
  // ===================================================

  // --- Per-character player sperm textures ---
  CHARACTER_IDS.forEach((id) => {
    const ch = CHARACTERS[id];
    const { head, nucleus, ribbon, tail } = ch.colors;

    // Static fallback
    g.clear();
    drawSpermContour(g, 16, 12, 16, 23, 0, 6);
    drawSpermHead(g, 16, 12, head, nucleus, 18, 22, 10, 12);
    drawBowtie(g, 16, 22, ribbon);
    drawSpermTail(g, 16, 23, 0, tail, 0.9, 8, 4, 6);
    g.generateTexture(`player_${id}`, 32, 56);

    // Shield static fallback
    g.clear();
    g.fillStyle(0x44aaff, 0.25);
    g.fillCircle(20, 32, 20);
    g.lineStyle(2, 0x44aaff, 0.6);
    g.strokeCircle(20, 32, 20);
    drawSpermContour(g, 20, 26, 20, 37, 0, 5);
    drawSpermHead(g, 20, 26, head, nucleus, 18, 22, 10, 12);
    drawBowtie(g, 20, 36, ribbon);
    drawSpermTail(g, 20, 37, 0, tail, 0.9, 6, 4, 5);
    g.generateTexture(`playerShield_${id}`, 40, 64);
  });

  // Keep default 'player' texture for backward compat (uses happy colors)
  g.clear();
  drawSpermContour(g, 16, 12, 16, 23, 0, 6);
  drawSpermHead(g, 16, 12, 0xffffff, 0xccddff, 18, 22, 10, 12);
  drawSpermTail(g, 16, 23, 0, 0xccccff, 0.9, 8, 4, 6);
  g.generateTexture('player', 32, 56);

  // --- Player bullet (soft halo for ADD-blend glow) ---
  g.clear();
  g.fillStyle(0x88bbff, 0.3);
  g.fillCircle(4, 4, 4);
  g.fillStyle(0xffffff, 1);
  g.fillCircle(4, 4, 2.5);
  g.fillStyle(0xeeeeff, 0.8);
  g.fillCircle(4, 4, 1.5);
  g.generateTexture('playerBullet', 8, 8);

  // --- Enemy: White blood cell (static) ---
  g.clear();
  g.fillStyle(0xeedd99, 0.8);
  g.fillCircle(18, 18, 16);
  g.fillCircle(12, 12, 10);
  g.fillCircle(24, 14, 10);
  g.fillCircle(14, 24, 10);
  g.fillCircle(22, 24, 10);
  g.fillStyle(0x886644, 0.7);
  g.fillEllipse(18, 18, 14, 10);
  g.generateTexture('whiteBloodCell', 36, 36);

  // --- Enemy: Antibody (static) ---
  g.clear();
  g.fillStyle(0xff6666, 0.9);
  g.fillRect(8, 12, 4, 16);
  g.fillRect(0, 4, 4, 12);
  g.fillCircle(2, 4, 4);
  g.fillRect(16, 4, 4, 12);
  g.fillCircle(18, 4, 4);
  g.fillCircle(10, 28, 5);
  g.generateTexture('antibody', 20, 34);

  // --- Enemy: Rival sperm (static) ---
  g.clear();
  g.fillStyle(0x0b0616, 0.85);
  g.fillEllipse(12, 11, 18, 22);
  drawSpermTail(g, 12, 19, 0, 0x0b0616, 0.8, 7, 3.5, 5.8);
  g.fillStyle(0xff8888, 1);
  g.fillEllipse(12, 10, 14, 18);
  g.fillStyle(0xcc6666, 0.6);
  g.fillEllipse(12, 8, 8, 10);
  g.lineStyle(2, 0xff8888, 0.8);
  g.beginPath();
  g.moveTo(12, 19);
  g.lineTo(8, 28);
  g.lineTo(16, 36);
  g.lineTo(10, 44);
  g.stroke();
  g.generateTexture('rivalSperm', 24, 46);

  // --- Enemy: Mucus blob (static) ---
  g.clear();
  g.fillStyle(0x88cc66, 0.7);
  g.fillCircle(20, 20, 18);
  g.fillCircle(12, 14, 12);
  g.fillCircle(28, 16, 12);
  g.fillCircle(16, 28, 12);
  g.fillCircle(26, 26, 12);
  g.fillStyle(0x66aa44, 0.5);
  g.fillCircle(20, 20, 10);
  g.generateTexture('mucusBlob', 40, 40);

  // --- Enemy bullet (soft halo for ADD-blend glow) ---
  g.clear();
  g.fillStyle(0x88cc66, 0.3);
  g.fillCircle(3, 3, 3);
  g.fillStyle(0xaaff88, 1);
  g.fillCircle(3, 3, 1.8);
  g.generateTexture('enemyBullet', 6, 6);

  // --- Collectible: Energy ---
  g.clear();
  g.fillStyle(0xffff44, 0.9);
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? 10 : 4;
    const angle = (Math.PI / 2 * 3) + (i * Math.PI / 5);
    const x = 10 + Math.cos(angle) * radius;
    const y = 10 + Math.sin(angle) * radius;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
  g.fillPath();
  g.fillStyle(0xffffff, 0.5);
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? 6 : 2;
    const angle = (Math.PI / 2 * 3) + (i * Math.PI / 5);
    const x = 10 + Math.cos(angle) * radius;
    const y = 10 + Math.sin(angle) * radius;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
  g.fillPath();
  g.generateTexture('energy', 20, 20);

  // --- Collectible: Speed boost ---
  g.clear();
  g.fillStyle(0x44ffff, 0.9);
  g.fillTriangle(10, 0, 0, 12, 20, 12);
  g.fillRect(6, 12, 8, 10);
  g.generateTexture('speedBoost', 20, 22);

  // --- Collectible: Rapid fire ---
  g.clear();
  g.fillStyle(0xff4444, 0.9);
  g.fillCircle(10, 10, 8);
  g.fillStyle(0xffff44, 1);
  g.fillTriangle(12, 2, 6, 12, 14, 10);
  g.fillTriangle(8, 10, 14, 18, 6, 12);
  g.generateTexture('rapidFire', 20, 20);

  // --- Collectible: Shield ---
  g.clear();
  g.fillStyle(0x4488ff, 0.9);
  g.fillRoundedRect(2, 2, 16, 18, 3);
  g.fillStyle(0x88bbff, 0.6);
  g.fillRoundedRect(5, 5, 10, 12, 2);
  g.generateTexture('shieldPickup', 20, 22);

  // --- Collectible: Triple shot ---
  g.clear();
  g.fillStyle(0xff88ff, 0.9);
  g.fillCircle(4, 10, 3);
  g.fillCircle(10, 4, 3);
  g.fillCircle(16, 10, 3);
  g.lineStyle(1, 0xff88ff, 0.6);
  g.lineBetween(4, 10, 10, 4);
  g.lineBetween(10, 4, 16, 10);
  g.generateTexture('tripleShot', 20, 14);

  // --- Phase 4 powerup icons (20x20 unless noted) ---
  g.clear();
  g.fillStyle(0x44ff88, 0.9);
  g.fillCircle(10, 10, 9);
  g.fillStyle(0xffffff, 1);
  g.fillRect(9, 4, 2, 12);
  g.fillRect(4, 9, 12, 2);
  g.generateTexture('extraLife', 20, 20);

  g.clear();
  g.lineStyle(2, 0xffffff, 0.9);
  g.strokeCircle(10, 10, 8);
  g.lineStyle(1, 0xffffff, 0.5);
  g.strokeCircle(10, 10, 4);
  g.fillStyle(0xffffff, 1);
  g.fillCircle(10, 10, 2);
  g.generateTexture('shockwave', 20, 20);

  g.clear();
  g.fillStyle(0xffdd44, 0.9);
  g.fillRoundedRect(1, 3, 18, 14, 3);
  g.fillStyle(0x332200, 1);
  g.fillTriangle(4, 6, 4, 14, 9, 10);
  g.fillTriangle(11, 6, 16, 6, 13, 10);
  g.fillTriangle(11, 14, 16, 14, 13, 10);
  g.generateTexture('scoreMultiplier', 20, 20);

  g.clear();
  g.lineStyle(4, 0x44ffff, 0.9);
  g.beginPath();
  g.arc(10, 10, 7, Math.PI, 0, false);
  g.strokePath();
  g.fillStyle(0x44ffff, 1);
  g.fillRect(2, 9, 4, 5);
  g.fillRect(14, 9, 4, 5);
  g.generateTexture('energyMagnet', 20, 20);

  g.clear();
  g.fillStyle(0xff4444, 0.9);
  g.fillTriangle(10, 0, 4, 12, 16, 12);
  g.fillRect(7, 12, 6, 8);
  g.fillStyle(0xffffff, 0.9);
  g.fillRect(9, 2, 2, 14);
  g.generateTexture('piercingLaser', 20, 20);

  g.clear();
  g.fillStyle(0xff88ff, 0.9);
  g.fillCircle(10, 10, 5);
  g.lineStyle(2, 0xff88ff, 0.8);
  g.strokeCircle(10, 10, 8);
  g.fillTriangle(10, 0, 7, 5, 13, 5);
  g.generateTexture('homingShot', 20, 20);

  g.clear();
  g.fillStyle(0x4488ff, 0.9);
  g.fillRoundedRect(3, 2, 14, 16, 3);
  g.fillStyle(0x88bbff, 0.9);
  g.fillRoundedRect(6, 5, 8, 10, 2);
  g.lineStyle(2, 0xffffff, 0.9);
  g.lineBetween(2, 14, 18, 6);
  g.generateTexture('reflectShield', 20, 22);

  g.clear();
  g.fillStyle(0xaaaaff, 0.9);
  g.fillCircle(10, 10, 8);
  g.lineStyle(2, 0xffffff, 0.9);
  g.lineBetween(10, 10, 10, 4);
  g.lineBetween(10, 10, 15, 12);
  g.generateTexture('bulletTime', 20, 20);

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

  // --- Background tile ---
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

  // --- The Egg ---
  g.clear();
  g.fillStyle(0xffffcc, 0.3);
  g.fillCircle(40, 40, 38);
  g.fillStyle(0xffffdd, 0.5);
  g.fillCircle(40, 40, 30);
  g.fillStyle(0xffffee, 0.7);
  g.fillCircle(40, 40, 22);
  g.fillStyle(0xffffff, 0.9);
  g.fillCircle(40, 40, 14);
  g.generateTexture('egg', 80, 80);

  // --- Debris clouds (unchanged) ---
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

  // --- Phase 7 glow, bubble, scanline and vignette textures ---
  // Radial glow (white, tintable, used with ADD blending)
  g.clear();
  for (let i = 10; i >= 1; i--) {
    g.fillStyle(0xffffff, 0.055);
    g.fillCircle(16, 16, i * 1.6);
  }
  g.generateTexture('glow', 32, 32);

  // Bubble for the player's wake trail
  g.clear();
  g.fillStyle(0xffffff, 0.25);
  g.fillCircle(8, 8, 5);
  g.lineStyle(1, 0xffffff, 0.8);
  g.strokeCircle(8, 8, 5);
  g.generateTexture('bubble', 16, 16);

  // CRT scanline tile (subtle dark horizontal line)
  g.clear();
  g.fillStyle(0x000000, 0.22);
  g.fillRect(0, 2, 4, 1);
  g.generateTexture('scanline', 4, 4);

  // White-ring vignette (tinted black normally, red on damage)
  g.clear();
  for (let i = 0; i < 28; i++) {
    const t = i / 27;
    g.lineStyle(10, 0xffffff, 0.012 + t * 0.02);
    g.strokeEllipse(240, 360, 480 - i * 8, 720 - i * 12);
  }
  g.generateTexture('vignette', 480, 720);

  // --- Rating stars ---
  g.clear();
  g.fillStyle(0xffdd00, 1);
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? 20 : 8;
    const angle = (Math.PI / 2 * 3) + (i * Math.PI / 5);
    const x = 20 + Math.cos(angle) * radius;
    const y = 20 + Math.sin(angle) * radius;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
  g.fillPath();
  g.generateTexture('starFull', 40, 40);

  g.clear();
  g.lineStyle(2, 0x666666, 0.8);
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? 20 : 8;
    const angle = (Math.PI / 2 * 3) + (i * Math.PI / 5);
    const x = 20 + Math.cos(angle) * radius;
    const y = 20 + Math.sin(angle) * radius;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
  g.strokePath();
  g.generateTexture('starEmpty', 40, 40);

  // --- Settings gear (title screen menu button) ---
  // Flat-topped trapezoid teeth give a proper cog silhouette (no rounded "flower").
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

  // --- Close/cancel icon (gear morphs into this while the menu is open) ---
  g.clear();
  g.fillStyle(0x88ffcc, 1);
  g.fillCircle(16, 16, 12);
  g.fillStyle(0x1a0a2e, 1);
  g.fillCircle(16, 16, 9);
  g.lineStyle(3, 0x88ffcc, 1);
  g.lineBetween(12, 12, 20, 20);
  g.lineBetween(20, 12, 12, 20);
  g.generateTexture('closeIcon', 32, 32);

  // --- Turret ---
  g.clear();
  g.fillStyle(0x556677, 1);
  g.fillCircle(12, 12, 10);
  g.fillStyle(0x778899, 1);
  g.fillCircle(12, 12, 6);
  g.fillStyle(0x445566, 1);
  g.fillRect(9, 12, 6, 12);
  g.fillStyle(0xff4444, 0.8);
  g.fillCircle(12, 24, 3);
  g.generateTexture('turret', 24, 28);

  g.clear();
  g.fillStyle(0x333333, 0.6);
  g.fillCircle(12, 12, 10);
  g.fillStyle(0x444444, 0.4);
  g.fillCircle(12, 12, 5);
  g.generateTexture('turretDead', 24, 24);

  // ===================================================
  // ANIMATION FRAME TEXTURES
  // ===================================================

  // --- Per-character swim frames ---
  CHARACTER_IDS.forEach((id) => {
    const ch = CHARACTERS[id];
    const { head, nucleus, ribbon, tail } = ch.colors;

    for (let f = 0; f < ANIM_FRAMES; f++) {
      const phase = (f / ANIM_FRAMES) * Math.PI * 2;
      g.clear();
      drawSpermContour(g, 16, 12, 16, 23, phase, 6);
      drawSpermHead(g, 16, 12, head, nucleus, 18, 22, 10, 12);
      drawBowtie(g, 16, 22, ribbon);
      drawSpermTail(g, 16, 23, phase, tail, 0.9, 8, 4, 6);
      g.generateTexture(`player_${id}_${f}`, 32, 56);
    }

    for (let f = 0; f < ANIM_FRAMES; f++) {
      const phase = (f / ANIM_FRAMES) * Math.PI * 2;
      g.clear();
      g.fillStyle(0x44aaff, 0.25);
      g.fillCircle(20, 32, 20);
      g.lineStyle(2, 0x44aaff, 0.6);
      g.strokeCircle(20, 32, 20);
      drawSpermContour(g, 20, 26, 20, 37, phase, 5);
      drawSpermHead(g, 20, 26, head, nucleus, 18, 22, 10, 12);
      drawBowtie(g, 20, 36, ribbon);
      drawSpermTail(g, 20, 37, phase, tail, 0.9, 6, 4, 5);
      g.generateTexture(`playerShield_${id}_${f}`, 40, 64);
    }
  });

  // --- Rival sperm swim frames ---
  for (let f = 0; f < ANIM_FRAMES; f++) {
    const phase = (f / ANIM_FRAMES) * Math.PI * 2;
    g.clear();
    g.fillStyle(0x0b0616, 0.85);
    g.fillEllipse(12, 11, 18, 22);
    drawSpermTail(g, 12, 19, phase, 0x0b0616, 0.8, 7, 3.5, 5.8);
    drawSpermHead(g, 12, 10, 0xff8888, 0xcc6666, 14, 18, 8, 10);
    drawSpermTail(g, 12, 19, phase, 0xff8888, 0.8, 7, 3.5, 5);
    g.generateTexture(`rivalSperm_${f}`, 24, 46);
  }

  // --- White blood cell pulse frames ---
  // Pseudopods extend and retract in a cycle
  for (let f = 0; f < ENEMY_ANIM_FRAMES; f++) {
    const t = (f / ENEMY_ANIM_FRAMES) * Math.PI * 2;
    g.clear();
    g.fillStyle(0xeedd99, 0.8);
    // Main body
    g.fillCircle(18, 18, 16);
    // Pseudopods that pulse outward in sequence
    const p0 = 10 + Math.sin(t) * 3;
    const p1 = 10 + Math.sin(t + Math.PI * 0.5) * 3;
    const p2 = 10 + Math.sin(t + Math.PI) * 3;
    const p3 = 10 + Math.sin(t + Math.PI * 1.5) * 3;
    g.fillCircle(12, 12, p0);  // top-left
    g.fillCircle(24, 14, p1);  // top-right
    g.fillCircle(14, 24, p2);  // bottom-left
    g.fillCircle(22, 24, p3);  // bottom-right
    // Nucleus wobble
    const nw = 14 + Math.sin(t * 0.5) * 2;
    const nh = 10 + Math.cos(t * 0.5) * 2;
    g.fillStyle(0x886644, 0.7);
    g.fillEllipse(18, 18, nw, nh);
    g.generateTexture(`whiteBloodCell_${f}`, 36, 36);
  }

  // --- Antibody wobble frames ---
  // Arms sway left/right
  for (let f = 0; f < ENEMY_ANIM_FRAMES; f++) {
    const t = (f / ENEMY_ANIM_FRAMES) * Math.PI * 2;
    const sway = Math.sin(t) * 3;
    g.clear();
    g.fillStyle(0xff6666, 0.9);
    // Central stem
    g.fillRect(8, 12, 4, 16);
    // Left arm (sways)
    g.fillRect(0 + sway, 4, 4, 12);
    g.fillCircle(2 + sway, 4, 4);
    // Right arm (sways opposite)
    g.fillRect(16 - sway, 4, 4, 12);
    g.fillCircle(18 - sway, 4, 4);
    // Stem base
    g.fillCircle(10, 28, 5);
    // Binding tips glow
    g.fillStyle(0xff9999, 0.6);
    g.fillCircle(2 + sway, 4, 2);
    g.fillCircle(18 - sway, 4, 2);
    g.generateTexture(`antibody_${f}`, 22, 34);
  }

  // --- Mucus blob pulse frames ---
  // Sub-blobs shift around and pulse
  for (let f = 0; f < ENEMY_ANIM_FRAMES; f++) {
    const t = (f / ENEMY_ANIM_FRAMES) * Math.PI * 2;
    g.clear();
    g.fillStyle(0x88cc66, 0.7);
    // Main body pulses
    const mainR = 18 + Math.sin(t) * 2;
    g.fillCircle(20, 20, mainR);
    // Sub-blobs orbit slightly
    g.fillCircle(12 + Math.sin(t) * 2, 14 + Math.cos(t) * 1.5, 12);
    g.fillCircle(28 + Math.cos(t) * 2, 16 + Math.sin(t) * 1.5, 12);
    g.fillCircle(16 + Math.sin(t + 1) * 2, 28 + Math.cos(t + 1) * 1.5, 12);
    g.fillCircle(26 + Math.cos(t + 1) * 2, 26 + Math.sin(t + 1) * 1.5, 12);
    // Inner nucleus
    g.fillStyle(0x66aa44, 0.5);
    const innerR = 10 + Math.sin(t + Math.PI) * 2;
    g.fillCircle(20, 20, innerR);
    // Drip detail
    g.fillStyle(0x99dd77, 0.3);
    g.fillCircle(20, 20 + mainR - 4, 4);
    g.generateTexture(`mucusBlob_${f}`, 40, 40);
  }

  // Phase 3 enemy frames + animations
  generateNewEnemyFrames(g, scene);

  // Phase 5 boss textures + animations
  generateBossTextures(g, scene);

  g.destroy();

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
}
