/**
 * Glossy gameplay sprite generator (Canvas2D).
 *
 * ART-1 (decided: glossy): gameplay sprites move toward the illustrated
 * character-select sheets — gradient-shaded volumes, specular highlights,
 * dark contours, accent rim light, glowing cores and expressive eyes.
 * All sprites are still generated at boot (no extra asset files).
 */
import { CHARACTER_IDS, CHARACTERS, BOSSES } from '../config.js';

const TAU = Math.PI * 2;
const CONTOUR = [6, 4, 18];

function rgb(hex) { return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255]; }
function cssRgb(c, a = 1) { return `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`; }
function css(hex, a = 1) { return cssRgb(rgb(hex), a); }
function mixRgb(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function lighten(hex, t, a = 1) { return cssRgb(mixRgb(rgb(hex), [255, 255, 255], t), a); }
function darken(hex, t, a = 1) { return cssRgb(mixRgb(rgb(hex), [5, 3, 15], t), a); }
function mixCss(hexA, hexB, t, a = 1) { return cssRgb(mixRgb(rgb(hexA), rgb(hexB), t), a); }
function contour(a = 0.9) { return cssRgb(CONTOUR, a); }

// --- Canvas helpers ---------------------------------------------------------

function makeTex(scene, key, w, h, draw) {
  const tex = scene.textures.createCanvas(key, w, h);
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, w, h);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  draw(ctx, w, h);
  tex.refresh();
}

function ellipsePath(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function radial(ctx, x, y, r0, r1, stops) {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  stops.forEach(([p, c]) => g.addColorStop(p, c));
  return g;
}

function linear(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([p, c]) => g.addColorStop(p, c));
  return g;
}

/** Soft radial specular highlight. */
function spec(ctx, x, y, rx, ry, rot = -0.55, alpha = 0.85) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const r = Math.max(rx, ry);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, `rgba(255,255,255,${alpha})`);
  g.addColorStop(0.55, `rgba(255,255,255,${alpha * 0.5})`);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** Small crisp glint dot. */
function glint(ctx, x, y, r, alpha = 0.85) {
  ctx.fillStyle = `rgba(255,255,255,${alpha})`;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/**
 * Glossy orb: glow (optional) → gradient body with dark contour → soft bottom
 * shade → specular highlight.
 */
function glossyOrb(ctx, x, y, r, {
  base, light = 0.62, dark = 0.5, glow = null, glowSize = 5,
  highlight = true, contourBlur = 2.4, alpha = 1,
} = {}) {
  if (glow !== null) {
    ctx.save();
    ctx.shadowColor = css(glow, 0.85);
    ctx.shadowBlur = glowSize;
    ctx.fillStyle = css(base, 0.95 * alpha);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.shadowColor = contour(0.92);
  ctx.shadowBlur = contourBlur;
  ctx.shadowOffsetY = 0.5;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = radial(ctx, x - r * 0.32, y - r * 0.36, r * 0.08, r * 1.22, [
    [0, lighten(base, light)],
    [0.34, lighten(base, light * 0.35)],
    [0.62, css(base)],
    [0.86, darken(base, dark * 0.55)],
    [1, darken(base, dark + 0.12)],
  ]);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.restore();

  if (highlight) {
    // lower-right core shade
    ctx.fillStyle = radial(ctx, x + r * 0.3, y + r * 0.36, 1, r * 0.8, [
      [0, 'rgba(8,4,20,0.26)'], [1, 'rgba(8,4,20,0)'],
    ]);
    ctx.beginPath();
    ctx.arc(x, y, r - 0.5, 0, TAU);
    ctx.fill();
    spec(ctx, x - r * 0.35, y - r * 0.4, r * 0.42, r * 0.26, -0.6, 0.88);
    if (r > 3) glint(ctx, x - r * 0.1, y - r * 0.58, Math.max(0.7, r * 0.1), 0.72);
  }
}

/** Five-point (or N-point) star path. */
function starPath(cx, cy, outer, inner, points = 5, rot = 0) {
  return (ctx) => {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = rot - Math.PI / 2 + (i * Math.PI) / points;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  };
}

/** Shield silhouette path. */
function shieldPath(cx, cy, w, h) {
  return (ctx) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy - h / 2);
    ctx.lineTo(cx + w / 2, cy - h / 2 + 2.5);
    ctx.lineTo(cx + w / 2, cy + 0.5);
    ctx.quadraticCurveTo(cx + w / 2, cy + h / 2 - 2, cx, cy + h / 2);
    ctx.quadraticCurveTo(cx - w / 2, cy + h / 2 - 2, cx - w / 2, cy + 0.5);
    ctx.lineTo(cx - w / 2, cy - h / 2 + 2.5);
    ctx.closePath();
  };
}

/**
 * Generic glossy filled shape: optional glow pass, then a gradient fill with
 * dark contour. `pathFn(ctx)` must build the shape path.
 */
function glossyShape(ctx, base, pathFn, {
  light = 0.65, dark = 0.5, glow = null, glowSize = 5,
  grad = [0, 0, 20, 22], contourBlur = 2.2, contourAlpha = 0.92,
} = {}) {
  if (glow !== null) {
    ctx.save();
    ctx.shadowColor = css(glow, 0.85);
    ctx.shadowBlur = glowSize;
    ctx.fillStyle = css(base, 0.95);
    pathFn(ctx);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.shadowColor = contour(contourAlpha);
  ctx.shadowBlur = contourBlur;
  ctx.shadowOffsetY = 0.4;
  ctx.fillStyle = linear(ctx, grad[0], grad[1], grad[2], grad[3], [
    [0, lighten(base, light)],
    [0.4, lighten(base, light * 0.3)],
    [0.72, css(base)],
    [0.9, darken(base, dark * 0.6)],
    [1, darken(base, dark + 0.08)],
  ]);
  pathFn(ctx);
  ctx.fill();
  ctx.restore();
}

// --- Sperm ------------------------------------------------------------------

function drawTail(ctx, { x, y, phase, segments, segLen, amp, color, width = 3.2 }) {
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const a = amp * (0.3 + t * 0.7);
    pts.push([x + Math.sin(phase + t * Math.PI * 2.5) * a, y + i * segLen]);
  }
  const strokeSeg = (points, widthFn, styleFn) => {
    for (let i = 1; i < points.length; i++) {
      const t = (i - 1) / (points.length - 1);
      ctx.beginPath();
      ctx.moveTo(points[i - 1][0], points[i - 1][1]);
      ctx.lineTo(points[i][0], points[i][1]);
      ctx.lineWidth = widthFn(t);
      ctx.strokeStyle = styleFn(t);
      ctx.stroke();
    }
  };
  // contour
  strokeSeg(pts, (t) => (width + 2.4) * (1 - t * 0.5), () => contour(0.88));
  // main gradient tail (lighter at the neck, deeper at the tip)
  strokeSeg(pts, (t) => width * (1 - t * 0.58), (t) => lighten(color, 0.2 - t * 0.55 * 0.9, 0.95));
  // thin gloss line
  strokeSeg(
    pts.map(([px, py]) => [px - 0.9, py - 0.4]),
    (t) => Math.max(0.7, width * 0.3 * (1 - t * 0.5)),
    (t) => `rgba(255,255,255,${0.5 * (1 - t)})`
  );
}

function drawGlossySperm(ctx, o) {
  const {
    cx, headCy, headW, headH, colors, phase = 0,
    tailX, tailY, segments, segLen, amp,
    rival = false, shield = false, shieldCx = 20, shieldCy = 32, shieldR = 19,
  } = o;
  const { head, nucleus, ribbon, tail } = colors;

  if (shield) {
    ctx.save();
    ctx.shadowColor = 'rgba(90,170,255,0.9)';
    ctx.shadowBlur = 7;
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = 'rgba(120,200,255,0.9)';
    ctx.beginPath();
    ctx.arc(shieldCx, shieldCy, shieldR, 0, TAU);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = radial(ctx, shieldCx - shieldR * 0.35, shieldCy - shieldR * 0.4, 2, shieldR * 1.2, [
      [0, 'rgba(210,245,255,0.3)'], [0.5, 'rgba(90,160,255,0.12)'], [1, 'rgba(30,60,160,0.24)'],
    ]);
    ctx.beginPath();
    ctx.arc(shieldCx, shieldCy, shieldR, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(shieldCx, shieldCy, shieldR - 3, Math.PI * 1.05, Math.PI * 1.45);
    ctx.stroke();
    spec(ctx, shieldCx - shieldR * 0.45, shieldCy - shieldR * 0.5, 4, 2.2, -0.7, 0.75);
  }

  // Tail
  drawTail(ctx, {
    x: tailX, y: tailY, phase, segments, segLen, amp,
    color: tail, width: rival ? 2.8 : 3.3,
  });

  // Head
  const hx = cx - headW * 0.24;
  const hy = headCy - headH * 0.3;
  ctx.save();
  ctx.shadowColor = contour(0.95);
  ctx.shadowBlur = 2.6;
  ctx.shadowOffsetY = 0.6;
  ctx.fillStyle = radial(ctx, hx, hy, 1, headW * 1.08, [
    [0, lighten(head, 0.62)],
    [0.28, lighten(head, 0.3)],
    [0.6, css(head)],
    [0.86, rival ? darken(head, 0.3) : mixCss(head, 0x1a0b2e, 0.34)],
    [1, rival ? darken(head, 0.58) : mixCss(head, 0x120726, 0.62)],
  ]);
  ellipsePath(ctx, cx, headCy, headW / 2, headH / 2);
  ctx.fill();
  ctx.restore();

  // lower-right core shadow
  ctx.fillStyle = radial(ctx, cx + headW * 0.28, headCy + headH * 0.34, 1, headW * 0.75, [
    [0, 'rgba(20,8,40,0.32)'], [1, 'rgba(20,8,40,0)'],
  ]);
  ellipsePath(ctx, cx, headCy, headW / 2 - 0.6, headH / 2 - 0.6);
  ctx.fill();

  // Nucleus inner glow
  ctx.fillStyle = radial(ctx, cx - headW * 0.08, headCy - headH * 0.1, 1, headW * 0.46, [
    [0, css(nucleus, 0.85)], [0.55, css(nucleus, 0.42)], [1, css(nucleus, 0)],
  ]);
  ellipsePath(ctx, cx, headCy - headH * 0.04, headW * 0.36, headH * 0.36);
  ctx.fill();

  // Rim light (top-left)
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = 'rgba(255,255,255,0.52)';
  ctx.beginPath();
  ctx.ellipse(cx, headCy, headW / 2 - 1.2, headH / 2 - 1.2, 0, Math.PI * 1.05, Math.PI * 1.52);
  ctx.stroke();

  // Specular
  spec(ctx, cx - headW * 0.24, headCy - headH * 0.3, headW * 0.2, headH * 0.13, -0.55, 0.92);
  glint(ctx, cx - headW * 0.02, headCy - headH * 0.4, Math.max(0.8, headW * 0.045), 0.82);

  // Eyes
  const eyeR = Math.max(1.7, headW * 0.11);
  const eyeY = headCy + headH * 0.02;
  const eyeOff = headW * 0.19;
  if (!rival) {
    [-1, 1].forEach((dir) => {
      const ex = cx + dir * eyeOff;
      ctx.fillStyle = '#1a1035';
      ellipsePath(ctx, ex, eyeY, eyeR * 0.85, eyeR * 1.08);
      ctx.fill();
      glint(ctx, ex - eyeR * 0.24, eyeY - eyeR * 0.36, eyeR * 0.34, 0.95);
    });
  } else {
    [-1, 1].forEach((dir) => {
      const ex = cx + dir * eyeOff * 0.95;
      ctx.save();
      ctx.translate(ex, eyeY);
      ctx.rotate(dir * 0.28);
      ctx.fillStyle = '#2a0a14';
      ellipsePath(ctx, 0, 0, eyeR * 0.82, eyeR * 0.56);
      ctx.fill();
      glint(ctx, -eyeR * 0.2, -eyeR * 0.12, eyeR * 0.22, 0.9);
      ctx.restore();
    });
  }

  // Glossy bowtie (players only)
  if (!rival && ribbon !== undefined) {
    const by = tailY - 1;
    ctx.save();
    ctx.shadowColor = contour(0.85);
    ctx.shadowBlur = 2;
    ctx.shadowOffsetY = 0.4;
    ctx.fillStyle = linear(ctx, cx - 7, by - 4, cx + 7, by + 4, [
      [0, lighten(ribbon, 0.55)], [0.5, css(ribbon)], [1, darken(ribbon, 0.45)],
    ]);
    ctx.beginPath();
    ctx.moveTo(cx, by); ctx.lineTo(cx - 6, by - 3.6); ctx.lineTo(cx - 6, by + 3.6); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx, by); ctx.lineTo(cx + 6, by - 3.6); ctx.lineTo(cx + 6, by + 3.6); ctx.closePath(); ctx.fill();
    ctx.restore();

    ctx.fillStyle = radial(ctx, cx - 0.8, by - 1, 0.2, 3, [
      [0, lighten(ribbon, 0.65)], [0.6, css(ribbon)], [1, darken(ribbon, 0.4)],
    ]);
    ctx.beginPath();
    ctx.arc(cx, by, 1.8, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(cx - 4.6, by - 2.2); ctx.lineTo(cx - 1.4, by - 0.9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 1.4, by - 0.9); ctx.lineTo(cx + 4.6, by - 2.2); ctx.stroke();
  }
}

// --- Bosses -----------------------------------------------------------------

function drawGlossyBoss(ctx, key, f) {
  const cfg = BOSSES[key];
  const size = cfg.size;
  const c = size / 2;
  const r = cfg.radius;
  const t = (f / 4) * TAU;
  const isG = key === 'ovumGuardian';
  const main = isG ? 0xffe4a0 : 0x49e0b8;
  const inner = isG ? 0xff9a5a : 0x1a86bc;
  const accent = isG ? 0xff6b8e : 0x9bffee;
  const core = isG ? 0xff4455 : 0xffd24a;

  // Outer aura
  ctx.fillStyle = radial(ctx, c, c, r * 0.65, r + 10, [
    [0, css(accent, 0)], [0.72, css(accent, 0.24)], [1, css(accent, 0)],
  ]);
  ctx.beginPath();
  ctx.arc(c, c, r + 10, 0, TAU);
  ctx.fill();

  // Rotating cilia
  ctx.save();
  ctx.shadowColor = css(accent, 0.9);
  ctx.shadowBlur = 5;
  const count = isG ? 18 : 14;
  for (let i = 0; i < count; i++) {
    const a = t + (i / count) * TAU;
    const len = (isG ? 8 : 9) + Math.sin(t * 2 + i * 1.7) * 2.2;
    ctx.strokeStyle = css(accent, 0.92);
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * (r - 3), c + Math.sin(a) * (r - 3));
    ctx.lineTo(c + Math.cos(a) * (r + len), c + Math.sin(a) * (r + len));
    ctx.stroke();
  }
  ctx.restore();

  // Membrane body
  ctx.save();
  ctx.shadowColor = contour(0.92);
  ctx.shadowBlur = 4;
  ctx.fillStyle = radial(ctx, c - r * 0.32, c - r * 0.36, 2, r * 1.16, [
    [0, lighten(main, 0.68)],
    [0.34, lighten(main, 0.3)],
    [0.66, css(main)],
    [0.88, darken(main, 0.35)],
    [1, darken(main, 0.58)],
  ]);
  ctx.beginPath();
  ctx.arc(c, c, r, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Membrane ring
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = css(accent, 0.85);
  ctx.beginPath();
  ctx.arc(c, c, r - 8, 0, TAU);
  ctx.stroke();

  // Inner cytoplasm
  const ir = r - 22;
  ctx.fillStyle = radial(ctx, c - ir * 0.3, c - ir * 0.34, 2, ir * 1.2, [
    [0, lighten(inner, 0.45)], [0.55, css(inner)], [1, darken(inner, 0.5)],
  ]);
  ctx.beginPath();
  ctx.arc(c, c, ir, 0, TAU);
  ctx.fill();

  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(c, c, ir - 0.8, Math.PI * 1.05, Math.PI * 1.5);
  ctx.stroke();

  // Drifting vesicles
  const vesicles = isG ? 7 : 6;
  for (let i = 0; i < vesicles; i++) {
    const a = t * 0.6 + i * 2.399;
    const rr = r * (0.48 + (i % 3) * 0.11);
    const bx = c + Math.cos(a) * rr;
    const by = c + Math.sin(a) * rr;
    const br = 2.2 + (i % 3) * 0.9;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, TAU);
    ctx.fill();
    glint(ctx, bx - br * 0.3, by - br * 0.35, br * 0.3, 0.5);
  }

  // Glowing nucleus / core eye
  const pulse = 7.5 + Math.sin(t) * 2 + (isG ? 2 : 0);
  ctx.save();
  ctx.shadowColor = css(core, 0.95);
  ctx.shadowBlur = 10;
  ctx.fillStyle = radial(ctx, c - pulse * 0.3, c - pulse * 0.35, 0.5, pulse * 1.25, [
    [0, '#ffffff'], [0.32, lighten(core, 0.45)], [0.7, css(core)], [1, darken(core, 0.5)],
  ]);
  ctx.beginPath();
  ctx.arc(c, c, pulse, 0, TAU);
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(20,6,20,0.45)';
  ctx.beginPath();
  ctx.arc(c, c, pulse, 0, TAU);
  ctx.stroke();
  spec(ctx, c - pulse * 0.35, c - pulse * 0.4, pulse * 0.42, pulse * 0.28, -0.6, 0.95);

  // Phase beads
  for (let i = 0; i < cfg.phases; i++) {
    const a = -Math.PI / 2 + (i / cfg.phases) * TAU;
    const bx = c + Math.cos(a) * (r - 16);
    const by = c + Math.sin(a) * (r - 16);
    glossyOrb(ctx, bx, by, 4.2, { base: accent, light: 0.7, dark: 0.4, contourBlur: 1.2 });
  }

  // Large specular + rim arc
  spec(ctx, c - r * 0.44, c - r * 0.48, r * 0.34, r * 0.2, -0.55, 0.62);
  glint(ctx, c - r * 0.2, c - r * 0.68, Math.max(1.2, r * 0.035), 0.8);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(c, c, r - 2, Math.PI * 1.05, Math.PI * 1.45);
  ctx.stroke();
}

// --- Enemies ----------------------------------------------------------------

function drawWhiteBloodCell(ctx, f = 0) {
  const t = (f / 4) * TAU;
  const lobes = [
    [18, 18, 15.5],
    [11, 12, 8.5 + Math.sin(t) * 1.6],
    [25, 14, 8.5 + Math.sin(t + 1.57) * 1.6],
    [13, 25, 8.5 + Math.sin(t + 3.14) * 1.6],
    [24, 24, 8.5 + Math.sin(t + 4.71) * 1.6],
  ];
  ctx.fillStyle = radial(ctx, 18, 18, 8, 22, [[0, 'rgba(255,225,160,0.24)'], [1, 'rgba(255,225,160,0)']]);
  ctx.beginPath(); ctx.arc(18, 18, 21, 0, TAU); ctx.fill();

  ctx.save();
  ctx.shadowColor = contour(0.9);
  ctx.shadowBlur = 2.5;
  ctx.fillStyle = radial(ctx, 11, 10, 2, 31, [
    [0, '#fff8dc'], [0.3, '#ffeab0'], [0.68, '#d9b56c'], [1, '#7a5626'],
  ]);
  lobes.forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); });
  ctx.restore();

  ctx.fillStyle = radial(ctx, 18, 18, 2, 15, [[0, 'rgba(255,250,220,0.55)'], [1, 'rgba(255,250,220,0)']]);
  ellipsePath(ctx, 18, 18, 15, 13); ctx.fill();

  // Nucleus
  const nw = 7 + Math.sin(t * 0.5) * 1;
  const nh = 5 + Math.cos(t * 0.5) * 1;
  ctx.save();
  ctx.shadowColor = 'rgba(70,35,10,0.55)';
  ctx.shadowBlur = 2;
  ctx.fillStyle = radial(ctx, 16, 16, 1, 11, [[0, '#c68a4a'], [0.6, '#8a5a2c'], [1, '#5a3416']]);
  ellipsePath(ctx, 18.5, 18.5, nw, nh); ctx.fill();
  ctx.restore();
  spec(ctx, 16.5, 16.6, 2.2, 1.2, -0.5, 0.5);

  spec(ctx, 11.5, 10, 6.5, 4, -0.6, 0.9);
  glint(ctx, 18, 7, 1.4, 0.8);
  // cytoplasm speckles
  [[25, 20, 1], [22, 27, 0.8], [30, 25, 0.7]].forEach(([x, y, r]) => glint(ctx, x, y, r, 0.28));
}

function drawAntibody(ctx, w, f, animated = true) {
  const t = animated ? (f / 4) * TAU : 0;
  const sway = animated ? Math.sin(t) * 2.6 : 0;
  const cx = w / 2;
  const segments = [
    [[cx, 28], [cx, 14]],
    [[cx, 14], [cx - 7.2 + sway, 5.5]],
    [[cx, 14], [cx + 7.2 - sway, 5.5]],
  ];
  const grad = linear(ctx, 0, 2, 20, 32, [[0, '#ffb9b0'], [0.45, '#ff6b6b'], [1, '#8f1f2c']]);

  // Dark contour limbs
  ctx.save();
  ctx.lineCap = 'round';
  ctx.shadowColor = contour(0.85);
  ctx.shadowBlur = 2.5;
  ctx.lineWidth = 6.4;
  ctx.strokeStyle = '#5b1220';
  segments.forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); });
  ctx.restore();

  // Glossy limbs
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = 4.3;
  segments.forEach(([a, b]) => { ctx.strokeStyle = grad; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); });
  ctx.restore();

  // Specular streaks along limbs
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  segments.forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(a[0] - 1.1, a[1] - 1); ctx.lineTo(b[0] - 1.1, b[1] + 1); ctx.stroke(); });
  ctx.restore();

  // Binding tips + base orb
  glossyOrb(ctx, cx - 7.2 + sway, 5.5, 4.2, { base: 0xff7a7a, light: 0.72, dark: 0.45, contourBlur: 1.8 });
  glossyOrb(ctx, cx + 7.2 - sway, 5.5, 4.2, { base: 0xff7a7a, light: 0.72, dark: 0.45, contourBlur: 1.8 });
  glossyOrb(ctx, cx, 28, 4.5, { base: 0xff7a7a, light: 0.72, dark: 0.45, contourBlur: 1.8 });
}

function drawMucus(ctx, f = 0, animated = true) {
  const t = animated ? (f / 4) * TAU : 0;
  const mainR = 18 + Math.sin(t) * 1.5;
  const lobes = [
    [20, 20, mainR],
    [12 + Math.sin(t) * 1.8, 14 + Math.cos(t) * 1.3, 11],
    [28 + Math.cos(t) * 1.8, 16 + Math.sin(t) * 1.3, 11],
    [16 + Math.sin(t + 1) * 1.8, 28 + Math.cos(t + 1) * 1.3, 11],
    [26 + Math.cos(t + 1) * 1.8, 26 + Math.sin(t + 1) * 1.3, 11],
  ];
  ctx.fillStyle = radial(ctx, 20, 20, 8, 23, [[0, 'rgba(150,255,110,0.2)'], [1, 'rgba(150,255,110,0)']]);
  ctx.beginPath(); ctx.arc(20, 20, 23, 0, TAU); ctx.fill();

  ctx.save();
  ctx.shadowColor = 'rgba(8,16,5,0.9)';
  ctx.shadowBlur = 2.6;
  ctx.fillStyle = radial(ctx, 12, 11, 2, 32, [
    [0, '#e6ffb0'], [0.28, '#a8e86a'], [0.62, '#5fae3a'], [0.88, '#2e6a22'], [1, '#173d16'],
  ]);
  lobes.forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); });
  ctx.restore();

  // Inner glow + nucleus + organelle
  ctx.fillStyle = radial(ctx, 17, 17, 1, 11, [[0, 'rgba(230,255,170,0.75)'], [0.5, 'rgba(120,190,70,0.5)'], [1, 'rgba(40,90,30,0)']]);
  ellipsePath(ctx, 19, 20, 9, 8); ctx.fill();
  ctx.fillStyle = 'rgba(30,72,26,0.55)';
  ellipsePath(ctx, 24, 24, 4.2, 3.4); ctx.fill();

  spec(ctx, 12, 11.5, 7, 4.2, -0.6, 0.88);
  spec(ctx, 28, 14, 3.4, 2, -0.5, 0.5);
  glint(ctx, 19, 7.6, 1.5, 0.8);

  // Drips
  ctx.fillStyle = 'rgba(230,255,190,0.55)';
  ctx.beginPath(); ctx.arc(31, 28, 2, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(10, 24, 1.5, 0, TAU); ctx.fill();
}

function drawCiliaTurret(ctx, f = 0) {
  const t = (f / 4) * TAU;
  const c = 16;
  ctx.save();
  ctx.shadowColor = 'rgba(90,220,255,0.85)';
  ctx.shadowBlur = 5;
  ctx.strokeStyle = 'rgba(120,235,255,0.92)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 8; i++) {
    const a = t + (i * Math.PI) / 4;
    const r1 = 15 + (i % 2) * 1.1;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * 10, c + Math.sin(a) * 10);
    ctx.lineTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1);
    ctx.stroke();
  }
  ctx.restore();

  glossyOrb(ctx, c, c, 10.5, { base: 0x2f6a86, light: 0.65, dark: 0.55, glow: 0x44ddff, glowSize: 4 });
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = 'rgba(180,245,255,0.7)';
  ctx.beginPath(); ctx.arc(c, c, 7.3, 0, TAU); ctx.stroke();

  glossyOrb(ctx, c, c, 4.8, { base: 0x44ddff, light: 0.8, dark: 0.55, glow: 0x44ddff, glowSize: 6 });
  ctx.save();
  ctx.shadowColor = 'rgba(255,80,80,0.9)';
  ctx.shadowBlur = 4;
  ctx.fillStyle = radial(ctx, c - 1, c - 1.2, 0.3, 3.2, [[0, '#ffffff'], [0.42, '#ffd0d0'], [0.8, '#ff5a5a'], [1, '#b02030']]);
  ctx.beginPath(); ctx.arc(c, c, 2.8, 0, TAU); ctx.fill();
  ctx.restore();
  spec(ctx, c - 1, c - 1.4, 1.2, 0.8, -0.6, 0.95);
}

function drawMacrophage(ctx, f = 0) {
  const t = (f / 4) * TAU;
  const c = 20;
  const r = 15.5 + Math.sin(t) * 1.6;
  const lobes = [];
  for (let i = 0; i < 6; i++) {
    const a = t * 0.8 + (i / 6) * TAU;
    const rr = r * 0.58 + Math.sin(t + i) * 1.2;
    lobes.push([c + Math.cos(a) * r * 0.62, c + Math.sin(a) * r * 0.62, rr]);
  }
  ctx.fillStyle = radial(ctx, c, c, 10, 23, [[0, 'rgba(160,255,120,0.17)'], [1, 'rgba(160,255,120,0)']]);
  ctx.beginPath(); ctx.arc(c, c, 23, 0, TAU); ctx.fill();

  ctx.save();
  ctx.shadowColor = 'rgba(8,16,5,0.9)';
  ctx.shadowBlur = 2.8;
  ctx.fillStyle = radial(ctx, 13, 12, 2, 32, [
    [0, '#e2ffb5'], [0.3, '#9fe25c'], [0.64, '#559e2e'], [0.88, '#27601f'], [1, '#123812'],
  ]);
  lobes.forEach(([x, y, rr]) => { ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.fill(); });
  ctx.beginPath(); ctx.arc(c, c, r, 0, TAU); ctx.fill();
  ctx.restore();

  // Purple-tinted nucleus
  ctx.fillStyle = radial(ctx, 17.5, 17.5, 1, 11, [[0, '#8a68b8'], [0.6, '#4f3482'], [1, '#2a1848']]);
  ellipsePath(ctx, c + 0.5, c + 1, 7.2, 6.2); ctx.fill();
  spec(ctx, 17, 16.5, 2.6, 1.6, -0.6, 0.5);

  // Vacuoles
  [[27, 26, 2.6], [13, 27, 2.2], [27, 13, 1.8]].forEach(([x, y, rr]) => {
    ctx.fillStyle = 'rgba(30,72,26,0.45)';
    ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.fill();
    glint(ctx, x - rr * 0.3, y - rr * 0.35, rr * 0.32, 0.35);
  });

  spec(ctx, 13, 11.5, 7.5, 4.4, -0.6, 0.88);
  glint(ctx, 20, 8, 1.5, 0.8);
}

function drawVirus(ctx, f = 0) {
  const t = (f / 4) * TAU;
  const c = 12;
  ctx.save();
  ctx.shadowColor = 'rgba(170,100,255,0.8)';
  ctx.shadowBlur = 4;
  ctx.fillStyle = 'rgba(170,100,255,0.95)';
  for (let i = 0; i < 8; i++) {
    const a = t + (i * Math.PI) / 4;
    const r0 = 5;
    const r1 = 10.4 + (i % 2) * 0.8;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1);
    ctx.lineTo(c + Math.cos(a - 0.32) * r0, c + Math.sin(a - 0.32) * r0);
    ctx.lineTo(c + Math.cos(a + 0.32) * r0, c + Math.sin(a + 0.32) * r0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  glossyOrb(ctx, c, c, 7.2, { base: 0xaa66ff, light: 0.65, dark: 0.5, glow: 0xaa66ff, glowSize: 4 });
  ctx.fillStyle = radial(ctx, c - 1.2, c - 1.4, 0.3, 4.5, [
    [0, '#ffffff'], [0.4, '#ffd0ff'], [0.8, '#d888ff'], [1, '#7a3cc8'],
  ]);
  ctx.beginPath(); ctx.arc(c, c, 3.6, 0, TAU); ctx.fill();
  spec(ctx, c - 1.4, c - 1.6, 1.5, 0.9, -0.6, 0.92);
}

function drawSpermicideDrone(ctx, f = 0) {
  const t = (f / 4) * TAU;
  const sway = Math.sin(t) * 2.6;

  // Rotor arms
  ctx.save();
  ctx.shadowColor = contour(0.85);
  ctx.shadowBlur = 2;
  ctx.strokeStyle = '#d9c7ac';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(6 + sway, 8); ctx.lineTo(26 - sway, 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, 24); ctx.lineTo(24, 24); ctx.stroke();
  ctx.restore();

  ctx.fillStyle = 'rgba(255,205,140,0.85)';
  [[5 + sway, 8], [27 - sway, 8]].forEach(([x, y]) => { ellipsePath(ctx, x, y, 3.2, 1.3); ctx.fill(); });

  // Lower canister
  ctx.save();
  ctx.shadowColor = contour(0.9);
  ctx.shadowBlur = 2.5;
  roundRectPath(ctx, 8, 11, 16, 13, 4);
  ctx.fillStyle = linear(ctx, 8, 11, 24, 24, [[0, '#ffd9a8'], [0.35, '#ff9848'], [0.75, '#d85a1c'], [1, '#7a2a0a']]);
  ctx.fill();
  ctx.restore();

  // Top cap
  ctx.save();
  ctx.shadowColor = contour(0.85);
  ctx.shadowBlur = 1.8;
  roundRectPath(ctx, 10, 9.5, 12, 5, 2.5);
  ctx.fillStyle = linear(ctx, 10, 9, 22, 14.5, [[0, '#fff0d0'], [0.5, '#e0b070'], [1, '#8a5a2a']]);
  ctx.fill();
  ctx.restore();

  // Warning eye
  ctx.save();
  ctx.shadowColor = 'rgba(255,60,60,0.95)';
  ctx.shadowBlur = 5;
  ctx.fillStyle = radial(ctx, 14.8, 15.8, 0.3, 3.4, [
    [0, '#ffffff'], [0.4, '#ffb0a0'], [0.8, '#ff3a3a'], [1, '#8a1010'],
  ]);
  ctx.beginPath(); ctx.arc(16, 17, 2.7 + (f % 2) * 0.35, 0, TAU); ctx.fill();
  ctx.restore();
  spec(ctx, 14, 15, 1.3, 0.8, -0.6, 0.95);
  spec(ctx, 11, 15, 3, 5, 0.2, 0.35);

  // Exhaust
  ctx.fillStyle = 'rgba(255,170,90,0.55)';
  ctx.beginPath();
  ctx.moveTo(12, 24); ctx.lineTo(20, 24); ctx.lineTo(18.5, 27.5 + (f % 2)); ctx.lineTo(13.5, 27.5 + (f % 2));
  ctx.closePath(); ctx.fill();
}

function drawFriendlyCell(ctx, f = 0) {
  const t = (f / 4) * TAU;
  const c = 16;
  const r = 11.5 + Math.sin(t) * 1.2;
  ctx.fillStyle = radial(ctx, c, c, r * 0.8, r + 6, [[0, 'rgba(120,255,170,0.28)'], [1, 'rgba(120,255,170,0)']]);
  ctx.beginPath(); ctx.arc(c, c, r + 5, 0, TAU); ctx.fill();

  glossyOrb(ctx, c, c, r, { base: 0x58e08a, light: 0.65, dark: 0.45, glow: 0x88ffaa, glowSize: 5 });

  ctx.lineWidth = 1.8;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.arc(c, c, r - 2.2, 0, TAU); ctx.stroke();

  // White plus
  ctx.save();
  ctx.shadowColor = 'rgba(10,50,25,0.6)';
  ctx.shadowBlur = 1.5;
  ctx.fillStyle = 'rgba(255,255,255,0.96)';
  roundRectPath(ctx, c - 1.4, c - 5.6, 2.8, 11.2, 1.2); ctx.fill();
  roundRectPath(ctx, c - 5.6, c - 1.4, 11.2, 2.8, 1.2); ctx.fill();
  ctx.restore();

  spec(ctx, c - r * 0.34, c - r * 0.42, r * 0.36, r * 0.2, -0.55, 0.85);
}

function drawSupplyPod(ctx, f = 0) {
  const c = 16;
  const pulse = 0.5 + (f % 2) * 0.25;
  ctx.fillStyle = radial(ctx, c, c, 6, 18, [[0, `rgba(255,220,90,${0.3 + pulse * 0.15})`], [1, 'rgba(255,220,90,0)']]);
  ctx.beginPath(); ctx.arc(c, c, 18, 0, TAU); ctx.fill();

  // Capsule body
  ctx.save();
  ctx.shadowColor = 'rgba(8,5,4,0.9)';
  ctx.shadowBlur = 2.5;
  roundRectPath(ctx, 4, 9, 24, 15, 5);
  ctx.fillStyle = linear(ctx, 4, 9, 28, 24, [[0, '#fff5c0'], [0.3, '#ffd84a'], [0.7, '#e09a1a'], [1, '#7a4a08']]);
  ctx.fill();
  ctx.restore();

  ctx.lineWidth = 1.4;
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  roundRectPath(ctx, 4.7, 9.7, 22.6, 13.6, 4.4); ctx.stroke();

  // Windows
  roundRectPath(ctx, 8, 12, 6.4, 9, 2);
  ctx.fillStyle = 'rgba(60,35,6,0.85)';
  ctx.fill();
  roundRectPath(ctx, 17.6, 12, 6.4, 9, 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,240,150,0.95)';
  ctx.beginPath(); ctx.moveTo(9.6, 14); ctx.lineTo(9.6, 20); ctx.lineTo(13, 17); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(19.2, 14); ctx.lineTo(19.2, 20); ctx.lineTo(22.6, 17); ctx.closePath(); ctx.fill();

  // Antenna + tip light
  ctx.fillStyle = '#ffe89a';
  roundRectPath(ctx, 14.6, 4.6, 2.8, 5, 1.2); ctx.fill();
  ctx.fillStyle = radial(ctx, 15.4, 4.4, 0.2, 3, [[0, '#ffffff'], [0.5, '#fff08a'], [1, 'rgba(255,200,60,0.4)']]);
  ctx.beginPath(); ctx.arc(16, 4.4, 2.6, 0, TAU); ctx.fill();

  spec(ctx, 10.5, 13, 4.6, 2.2, -0.5, 0.82);
  glint(ctx, 18.5, 11.2, 1, 0.8);
}

// --- Pickups ----------------------------------------------------------------

function drawPickups(scene) {
  // Energy — glossy four-point sparkle
  makeTex(scene, 'energy', 20, 20, (ctx) => {
    glossyShape(ctx, 0xffd93a, starPath(10, 10, 9.6, 3.6, 4), { light: 0.75, glow: 0xffd93a, glowSize: 5, grad: [2, 1, 18, 19] });
    ctx.fillStyle = 'rgba(255,255,240,0.85)';
    starPath(10, 10, 4.2, 1.5, 4)(ctx);
    ctx.fill();
    spec(ctx, 7, 6.5, 2.6, 1.4, -0.6, 0.9);
  });

  // Speed boost — cyan up-arrow
  makeTex(scene, 'speedBoost', 20, 22, (ctx) => {
    glossyShape(ctx, 0x36dcff, (c) => {
      c.beginPath();
      c.moveTo(10, 1.5); c.lineTo(18.6, 10.6); c.lineTo(13.4, 10.6);
      c.lineTo(13.4, 20.5); c.lineTo(6.6, 20.5); c.lineTo(6.6, 10.6); c.lineTo(1.4, 10.6);
      c.closePath();
    }, { light: 0.7, glow: 0x36dcff, glowSize: 5, grad: [3, 2, 17, 21] });
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(10, 4.2); ctx.lineTo(4.6, 9.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(7.9, 11.2); ctx.lineTo(7.9, 19); ctx.stroke();
    spec(ctx, 8, 6.6, 2.4, 1.3, -0.6, 0.85);
  });

  // Rapid fire — glossy hot orb with lightning bolt
  makeTex(scene, 'rapidFire', 20, 20, (ctx) => {
    glossyShape(ctx, 0xff5a3c, (c) => { c.beginPath(); c.arc(10, 10, 8.8, 0, TAU); }, { light: 0.65, glow: 0xff6a4a, glowSize: 5, grad: [3, 2, 17, 18] });
    ctx.save();
    ctx.shadowColor = 'rgba(255,240,130,0.9)';
    ctx.shadowBlur = 3;
    ctx.fillStyle = linear(ctx, 6, 3, 14, 17, [[0, '#fffce0'], [0.5, '#ffe36a'], [1, '#ffab2a']]);
    ctx.beginPath();
    ctx.moveTo(11.6, 2.4); ctx.lineTo(5.6, 10.8); ctx.lineTo(9.4, 10.8); ctx.lineTo(7.6, 17.6); ctx.lineTo(14.6, 8.4); ctx.lineTo(10.5, 8.4);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    spec(ctx, 6.8, 6.2, 3, 1.7, -0.6, 0.85);
  });

  // Shield pickup
  makeTex(scene, 'shieldPickup', 20, 22, (ctx) => {
    glossyShape(ctx, 0x3f8cff, shieldPath(10, 11, 18, 20), { light: 0.65, glow: 0x5aa8ff, glowSize: 4, grad: [2, 2, 18, 20] });
    ctx.fillStyle = 'rgba(160,215,255,0.5)';
    shieldPath(10, 11, 11.5, 13)(ctx);
    ctx.fill();
    spec(ctx, 7, 7.2, 3.4, 2, -0.55, 0.85);
    glint(ctx, 12.4, 5.8, 0.9, 0.8);
  });

  // Triple shot — three glossy magenta orbs
  makeTex(scene, 'tripleShot', 20, 14, (ctx) => {
    ctx.strokeStyle = 'rgba(255,150,255,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(4.5, 10); ctx.lineTo(10, 4.5); ctx.lineTo(15.5, 10); ctx.stroke();
    [[4.5, 10, 3.2], [10, 4.5, 3.4], [15.5, 10, 3.2]].forEach(([x, y, r]) => {
      glossyOrb(ctx, x, y, r, { base: 0xff7ae0, light: 0.72, dark: 0.45, glow: 0xff7ae0, glowSize: 4, contourBlur: 1.6 });
    });
  });

  // Extra life — glossy green orb with white plus
  makeTex(scene, 'extraLife', 20, 20, (ctx) => {
    glossyShape(ctx, 0x44e07a, (c) => { c.beginPath(); c.arc(10, 10, 9, 0, TAU); }, { light: 0.68, glow: 0x58e08a, glowSize: 5, grad: [3, 2, 17, 18] });
    ctx.save();
    ctx.shadowColor = 'rgba(10,60,30,0.55)';
    ctx.shadowBlur = 1.4;
    ctx.fillStyle = '#ffffff';
    roundRectPath(ctx, 8.6, 4.4, 2.8, 11.2, 1.2); ctx.fill();
    roundRectPath(ctx, 4.4, 8.6, 11.2, 2.8, 1.2); ctx.fill();
    ctx.restore();
    spec(ctx, 6.6, 6.2, 3.2, 1.8, -0.6, 0.85);
  });

  // Shockwave — glowing rings
  makeTex(scene, 'shockwave', 20, 20, (ctx) => {
    ctx.save();
    ctx.shadowColor = 'rgba(170,240,255,0.95)';
    ctx.shadowBlur = 5;
    ctx.strokeStyle = 'rgba(205,245,255,0.95)';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(10, 10, 8, 0, TAU); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(10, 10, 4.4, 0, TAU); ctx.stroke();
    glossyOrb(ctx, 10, 10, 2.4, { base: 0xffffff, light: 0.4, dark: 0.2, glow: 0xbfefff, glowSize: 5, highlight: false, contourBlur: 1 });
    glint(ctx, 7, 5.4, 0.9, 0.9);
  });

  // Score multiplier — glossy gold pill with fast-forward glyph
  makeTex(scene, 'scoreMultiplier', 20, 20, (ctx) => {
    glossyShape(ctx, 0xffc93a, (c) => roundRectPath(c, 1, 3.2, 18, 13.6, 5), { light: 0.72, glow: 0xffd24a, glowSize: 4, grad: [3, 3, 17, 17] });
    ctx.save();
    ctx.shadowColor = 'rgba(80,45,0,0.5)';
    ctx.shadowBlur = 1.2;
    ctx.fillStyle = '#3a2306';
    ctx.beginPath(); ctx.moveTo(4.6, 6.2); ctx.lineTo(4.6, 13.8); ctx.lineTo(9.4, 10); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(9.6, 6.2); ctx.lineTo(9.6, 13.8); ctx.lineTo(14.4, 10); ctx.closePath(); ctx.fill();
    ctx.restore();
    spec(ctx, 7, 6.4, 4.4, 1.8, -0.35, 0.8);
  });

  // Energy magnet — glossy horseshoe
  makeTex(scene, 'energyMagnet', 20, 20, (ctx) => {
    ctx.save();
    ctx.shadowColor = 'rgba(60,220,255,0.9)';
    ctx.shadowBlur = 5;
    const g = linear(ctx, 3, 3, 17, 18, [[0, '#d6fbff'], [0.4, '#3ee0ff'], [1, '#0a6c9c']]);
    ctx.strokeStyle = g;
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.moveTo(4.4, 4.4); ctx.lineTo(4.4, 10);
    ctx.arc(10, 10, 5.6, Math.PI, 0, true);
    ctx.lineTo(15.6, 4.4);
    ctx.stroke();
    ctx.restore();
    // glowing tips
    ctx.save();
    ctx.shadowColor = 'rgba(255,255,255,0.9)';
    ctx.shadowBlur = 3;
    ctx.fillStyle = '#e9fdff';
    roundRectPath(ctx, 2.4, 2.6, 4, 3.6, 1.4); ctx.fill();
    roundRectPath(ctx, 13.6, 2.6, 4, 3.6, 1.4); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(4, 7); ctx.lineTo(4, 10); ctx.arc(10, 10, 6, Math.PI * 0.95, Math.PI * 0.6, true); ctx.stroke();
  });

  // Piercing laser — glossy red bolt with white core
  makeTex(scene, 'piercingLaser', 20, 20, (ctx) => {
    glossyShape(ctx, 0xff4f3a, (c) => {
      c.beginPath();
      c.moveTo(10, 0.8); c.lineTo(16, 9.6); c.lineTo(11.7, 9.6);
      c.lineTo(11.7, 19.2); c.lineTo(8.3, 19.2); c.lineTo(8.3, 9.6); c.lineTo(4, 9.6);
      c.closePath();
    }, { light: 0.68, glow: 0xff5a3c, glowSize: 5, grad: [4, 1, 16, 19] });
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(10, 3.6); ctx.lineTo(10, 17.6); ctx.stroke();
    spec(ctx, 7.4, 6.6, 2.2, 1.2, -0.6, 0.8);
  });

  // Homing shot — glossy magenta target
  makeTex(scene, 'homingShot', 20, 20, (ctx) => {
    ctx.save();
    ctx.shadowColor = 'rgba(255,130,240,0.9)';
    ctx.shadowBlur = 5;
    ctx.strokeStyle = 'rgba(255,150,240,0.95)';
    ctx.lineWidth = 2.1;
    ctx.beginPath(); ctx.arc(10, 10.6, 7.6, 0, TAU); ctx.stroke();
    ctx.restore();
    glossyOrb(ctx, 10, 10.6, 4.6, { base: 0xff7ae0, light: 0.72, dark: 0.45, glow: 0xff7ae0, glowSize: 4, contourBlur: 1.8 });
    ctx.fillStyle = '#fff0ff';
    ctx.beginPath(); ctx.moveTo(10, 0.6); ctx.lineTo(6.8, 4.6); ctx.lineTo(13.2, 4.6); ctx.closePath(); ctx.fill();
    glint(ctx, 8.2, 8.6, 1.1, 0.9);
  });

  // Reflect shield — glossy blue shield with diagonal reflection
  makeTex(scene, 'reflectShield', 20, 22, (ctx) => {
    glossyShape(ctx, 0x4a8cff, shieldPath(10, 11, 18, 20), { light: 0.68, glow: 0x6aa8ff, glowSize: 4, grad: [2, 2, 18, 20] });
    ctx.fillStyle = 'rgba(185,225,255,0.45)';
    shieldPath(10, 11, 11.5, 13)(ctx);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(5.6, 14.4); ctx.lineTo(14.4, 6.6); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(8.4, 16.6); ctx.lineTo(11.8, 13.6); ctx.stroke();
    spec(ctx, 7, 6.8, 3.2, 1.8, -0.55, 0.8);
  });

  // Bullet time — glossy lavender clock
  makeTex(scene, 'bulletTime', 20, 20, (ctx) => {
    glossyOrb(ctx, 10, 10, 8.6, { base: 0x9a9aff, light: 0.7, dark: 0.45, glow: 0xaaaaff, glowSize: 5, contourBlur: 2 });
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(10, 10); ctx.lineTo(10, 5.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, 10); ctx.lineTo(14.2, 12.2); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(10, 10, 1.5, 0, TAU); ctx.fill();
    spec(ctx, 6.4, 6, 3.2, 1.8, -0.6, 0.8);
  });
}

// --- Bullets, orb, egg, turrets, stars --------------------------------------

function drawBullets(scene) {
  makeTex(scene, 'playerBullet', 8, 8, (ctx) => {
    ctx.fillStyle = radial(ctx, 4, 4, 0.5, 4, [
      [0, 'rgba(255,255,255,1)'], [0.35, 'rgba(235,247,255,0.95)'], [0.62, 'rgba(130,195,255,0.65)'], [1, 'rgba(80,140,255,0)'],
    ]);
    ctx.beginPath(); ctx.arc(4, 4, 4, 0, TAU); ctx.fill();
    glint(ctx, 3.1, 3, 1.1, 0.95);
  });

  makeTex(scene, 'enemyBullet', 6, 6, (ctx) => {
    ctx.fillStyle = radial(ctx, 3, 3, 0.4, 3, [
      [0, 'rgba(255,255,240,1)'], [0.4, 'rgba(210,255,170,0.9)'], [0.72, 'rgba(120,230,110,0.6)'], [1, 'rgba(60,180,70,0)'],
    ]);
    ctx.beginPath(); ctx.arc(3, 3, 3, 0, TAU); ctx.fill();
  });

  makeTex(scene, 'bossWeakPoint', 24, 24, (ctx) => {
    glossyOrb(ctx, 12, 12, 9.6, { base: 0xffd24a, light: 0.75, dark: 0.45, glow: 0xffd24a, glowSize: 5, contourBlur: 2 });
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(12, 12, 7.6, 0, TAU); ctx.stroke();
    glossyOrb(ctx, 12, 12, 4.2, { base: 0xff4a5a, light: 0.65, dark: 0.45, glow: 0xff4a5a, glowSize: 4, contourBlur: 1.2 });
    spec(ctx, 10.5, 10.3, 1.4, 0.9, -0.6, 0.95);
  });

  // Glossy egg / ovum
  makeTex(scene, 'egg', 80, 80, (ctx) => {
    const c = 40;
    ctx.fillStyle = radial(ctx, c, c, 18, 40, [
      [0, 'rgba(255,225,140,0.4)'], [0.55, 'rgba(255,200,100,0.14)'], [1, 'rgba(255,200,100,0)'],
    ]);
    ctx.beginPath(); ctx.arc(c, c, 40, 0, TAU); ctx.fill();

    ctx.save();
    ctx.shadowColor = 'rgba(255,220,130,0.85)';
    ctx.shadowBlur = 7;
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = 'rgba(255,240,190,0.8)';
    ctx.beginPath(); ctx.arc(c, c, 34, 0, TAU); ctx.stroke();
    ctx.restore();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(255,255,230,0.5)';
    ctx.beginPath(); ctx.arc(c, c, 29, 0, TAU); ctx.stroke();

    glossyOrb(ctx, c, c, 25, { base: 0xffd979, light: 0.78, dark: 0.5, glow: 0xffd070, glowSize: 8, contourBlur: 3 });

    // Translucent membrane rings
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.beginPath(); ctx.arc(c, c, 19, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.arc(c, c, 13, 0, TAU); ctx.stroke();

    // Embryo cell
    glossyOrb(ctx, c + 1, c + 1, 7.2, { base: 0xff7a9a, light: 0.78, dark: 0.4, glow: 0xff7a9a, glowSize: 6, contourBlur: 2 });

    spec(ctx, c - 11, c - 13, 10, 5.5, -0.55, 0.88);
    glint(ctx, c - 2, c - 23, 2.2, 0.88);
    [[-23, -26, 1.5, 0.85], [26, -19, 1.2, 0.65], [23, 24, 1.5, 0.7], [-27, 18, 1, 0.6]].forEach(([dx, dy, r, a]) => {
      glint(ctx, c + dx, c + dy, r, a);
    });
  });

  makeTex(scene, 'turret', 24, 28, (ctx) => {
    // barrel
    ctx.save();
    ctx.shadowColor = contour(0.9);
    ctx.shadowBlur = 2;
    roundRectPath(ctx, 8.6, 13, 6.8, 13, 2.4);
    ctx.fillStyle = linear(ctx, 8.6, 13, 15.4, 26, [[0, '#9fb4c9'], [0.5, '#52627a'], [1, '#232e42']]);
    ctx.fill();
    ctx.restore();
    // dome
    glossyOrb(ctx, 12, 11, 10.5, { base: 0x6b7f96, light: 0.68, dark: 0.55, glow: 0x88aacc, glowSize: 3 });
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(220,235,255,0.55)';
    ctx.beginPath(); ctx.arc(12, 11, 7.4, 0, TAU); ctx.stroke();
    // muzzle glow
    ctx.save();
    ctx.shadowColor = 'rgba(255,80,80,0.95)';
    ctx.shadowBlur = 5;
    ctx.fillStyle = radial(ctx, 11.2, 23.2, 0.3, 4.2, [[0, '#ffffff'], [0.4, '#ffb0a0'], [0.8, '#ff4444'], [1, '#7a1010']]);
    ctx.beginPath(); ctx.arc(12, 24.5, 3.2, 0, TAU); ctx.fill();
    ctx.restore();
    spec(ctx, 8.4, 7, 4, 2.4, -0.55, 0.88);
    glint(ctx, 13, 5.5, 1.1, 0.8);
  });

  makeTex(scene, 'turretDead', 24, 24, (ctx) => {
    ctx.save();
    ctx.shadowColor = contour(0.85);
    ctx.shadowBlur = 2;
    ctx.fillStyle = radial(ctx, 9, 8, 1, 17, [[0, '#6a6a76'], [0.5, '#3c3c48'], [1, '#1a1a22']]);
    ctx.beginPath(); ctx.arc(12, 11, 10, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(6, 7); ctx.lineTo(11, 12); ctx.lineTo(9, 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16.5, 6); ctx.lineTo(13, 11); ctx.stroke();
    glint(ctx, 8.4, 6.4, 1.2, 0.25);
  });

  // Rating stars (glossy)
  makeTex(scene, 'starFull', 40, 40, (ctx) => {
    glossyShape(ctx, 0xffd23a, starPath(20, 21, 19, 7.8, 5), { light: 0.78, dark: 0.45, glow: 0xffc832, glowSize: 6, grad: [8, 4, 32, 36], contourBlur: 2.6 });
    ctx.fillStyle = linear(ctx, 12, 10, 26, 28, [[0, 'rgba(255,250,205,0.9)'], [0.5, 'rgba(255,235,150,0.35)'], [1, 'rgba(255,200,80,0)']]);
    starPath(20, 20.4, 12.5, 5, 5)(ctx);
    ctx.fill();
    spec(ctx, 14, 12, 5.4, 2.6, -0.55, 0.9);
    glint(ctx, 24, 12, 1.4, 0.8);
  });

  makeTex(scene, 'starEmpty', 40, 40, (ctx) => {
    ctx.save();
    ctx.shadowColor = 'rgba(4,2,12,0.8)';
    ctx.shadowBlur = 2;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    starPath(20, 21, 19, 7.8, 5)(ctx);
    ctx.fill();
    ctx.restore();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(160,150,190,0.8)';
    starPath(20, 21, 19, 7.8, 5)(ctx);
    ctx.stroke();
  });
}

// --- Public entry -----------------------------------------------------------

export function generateGlossTextures(scene) {
  // ---- Players (static + 6 swim frames + 6 shield frames) ----
  CHARACTER_IDS.forEach((id) => {
    const ch = CHARACTERS[id];
    const colors = { ...ch.colors };

    makeTex(scene, `player_${id}`, 32, 56, (ctx) => {
      drawGlossySperm(ctx, {
        cx: 16, headCy: 12, headW: 18, headH: 22, colors, phase: 0,
        tailX: 16, tailY: 23, segments: 8, segLen: 4, amp: 6,
      });
    });

    makeTex(scene, `playerShield_${id}`, 40, 64, (ctx) => {
      drawGlossySperm(ctx, {
        cx: 20, headCy: 26, headW: 18, headH: 22, colors, phase: 0,
        tailX: 20, tailY: 37, segments: 6, segLen: 4, amp: 5,
        shield: true, shieldCx: 20, shieldCy: 32, shieldR: 19,
      });
    });

    for (let f = 0; f < 6; f++) {
      const phase = (f / 6) * TAU;
      makeTex(scene, `player_${id}_${f}`, 32, 56, (ctx) => {
        drawGlossySperm(ctx, {
          cx: 16, headCy: 12, headW: 18, headH: 22, colors, phase,
          tailX: 16, tailY: 23, segments: 8, segLen: 4, amp: 6,
        });
      });
    }

    for (let f = 0; f < 6; f++) {
      const phase = (f / 6) * TAU;
      makeTex(scene, `playerShield_${id}_${f}`, 40, 64, (ctx) => {
        drawGlossySperm(ctx, {
          cx: 20, headCy: 26, headW: 18, headH: 22, colors, phase,
          tailX: 20, tailY: 37, segments: 6, segLen: 4, amp: 5,
          shield: true, shieldCx: 20, shieldCy: 32, shieldR: 19,
        });
      });
    }
  });

  // Default player texture (happy colours)
  makeTex(scene, 'player', 32, 56, (ctx) => {
    drawGlossySperm(ctx, {
      cx: 16, headCy: 12, headW: 18, headH: 22,
      colors: { head: 0xffffff, nucleus: 0xccddff, ribbon: 0x3399ff, tail: 0xddeeff },
      phase: 0, tailX: 16, tailY: 23, segments: 8, segLen: 4, amp: 6,
    });
  });

  // ---- Rival sperm (static + 6 swim frames) ----
  const rivalColors = { head: 0xff7a80, nucleus: 0xffc2c2, tail: 0xff9a9e };

  makeTex(scene, 'rivalSperm', 24, 46, (ctx) => {
    drawGlossySperm(ctx, {
      cx: 12, headCy: 10, headW: 14, headH: 18, colors: rivalColors, phase: 0,
      tailX: 12, tailY: 19, segments: 7, segLen: 3.5, amp: 5, rival: true,
    });
  });

  for (let f = 0; f < 6; f++) {
    const phase = (f / 6) * TAU;
    makeTex(scene, `rivalSperm_${f}`, 24, 46, (ctx) => {
      drawGlossySperm(ctx, {
        cx: 12, headCy: 10, headW: 14, headH: 18, colors: rivalColors, phase,
        tailX: 12, tailY: 19, segments: 7, segLen: 3.5, amp: 5, rival: true,
      });
    });
  }

  // ---- White blood cell (static + 4 pulse frames) ----
  makeTex(scene, 'whiteBloodCell', 36, 36, (ctx) => drawWhiteBloodCell(ctx, 0));
  for (let f = 0; f < 4; f++) {
    makeTex(scene, `whiteBloodCell_${f}`, 36, 36, (ctx) => drawWhiteBloodCell(ctx, f));
  }

  // ---- Antibody (static 20x34 + 4 wobble frames 22x34) ----
  makeTex(scene, 'antibody', 20, 34, (ctx) => drawAntibody(ctx, 20, 0, false));
  for (let f = 0; f < 4; f++) {
    makeTex(scene, `antibody_${f}`, 22, 34, (ctx) => drawAntibody(ctx, 22, f, true));
  }

  // ---- Mucus blob (static + 4 pulse frames) ----
  makeTex(scene, 'mucusBlob', 40, 40, (ctx) => drawMucus(ctx, 0, false));
  for (let f = 0; f < 4; f++) {
    makeTex(scene, `mucusBlob_${f}`, 40, 40, (ctx) => drawMucus(ctx, f, true));
  }

  // ---- Phase 3 enemies (static + 4 frames) ----
  const enemies = [
    { key: 'ciliaTurret', w: 32, h: 32, draw: drawCiliaTurret },
    { key: 'macrophage', w: 40, h: 40, draw: drawMacrophage },
    { key: 'virusSwarm', w: 24, h: 24, draw: drawVirus },
    { key: 'spermicideDrone', w: 32, h: 32, draw: drawSpermicideDrone },
    { key: 'friendlyCell', w: 32, h: 32, draw: drawFriendlyCell },
    { key: 'supplyPod', w: 32, h: 32, draw: drawSupplyPod },
  ];
  enemies.forEach((def) => {
    makeTex(scene, def.key, def.w, def.h, (ctx) => def.draw(ctx, 0));
    for (let f = 0; f < 4; f++) {
      makeTex(scene, `${def.key}_${f}`, def.w, def.h, (ctx) => def.draw(ctx, f));
    }
  });

  // ---- Bosses (static + 4 pulse frames) ----
  Object.keys(BOSSES).forEach((key) => {
    const cfg = BOSSES[key];
    makeTex(scene, `boss_${key}`, cfg.size, cfg.size, (ctx) => drawGlossyBoss(ctx, key, 0));
    for (let f = 0; f < 4; f++) {
      makeTex(scene, `boss_${key}_${f}`, cfg.size, cfg.size, (ctx) => drawGlossyBoss(ctx, key, f));
    }
  });

  // ---- Pickups, bullets, egg, turrets, stars ----
  drawPickups(scene);
  drawBullets(scene);
}
