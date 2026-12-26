/**
 * Title-screen wordmark (Canvas2D, 2× supersampled).
 *
 * "Bubbly" treatment: Fredoka bold bubble letters with a playful bob/tilt,
 * pink candy gradient, plum contour, pink glow, top gloss, sparkles and
 * bubbles — matching the glossy mascot art and rounded UI.
 */
const S = 2; // supersample factor
const W = 440;
const H = 92;
const TEXTURE_KEY = 'titleLogo';

const FONT = { family: 'Fredoka', weight: 700 };
const TRACKING_EM = 0.03;
const MAX_WIDTH = 352;
const BASELINE = 63;
const BOUNCE = [0, -6, -2, 0, -5, 0, 0, -6, -2, 0, -5];
const TILT = [0, -0.055, 0.03, 0, -0.04, 0, 0, -0.055, 0.03, 0, -0.04];

function fontStr(size) {
  return `${FONT.weight} ${size}px ${FONT.family}`;
}

function makeLayout(ctx, text) {
  const chars = [...text];
  const n = chars.length;
  ctx.font = fontStr(58);
  let widths = chars.map((c) => ctx.measureText(c).width);
  let total = widths.reduce((a, b) => a + b, 0) + TRACKING_EM * 58 * (n - 1);
  let size = 58;
  if (total > MAX_WIDTH) {
    size *= MAX_WIDTH / total;
    ctx.font = fontStr(size);
    widths = chars.map((c) => ctx.measureText(c).width);
    total = widths.reduce((a, b) => a + b, 0) + TRACKING_EM * size * (n - 1);
  }
  return { chars, widths, size, tracking: TRACKING_EM * size, startX: (W - total) / 2 };
}

/** Paint glyphs (stroke or fill) with the bubbly per-letter bounce/tilt. */
function paintGlyphs(ctx, layout, { stroke = false } = {}) {
  ctx.font = fontStr(layout.size);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  let x = layout.startX;
  layout.chars.forEach((ch, i) => {
    const w = layout.widths[i];
    if (ch !== ' ') {
      ctx.save();
      ctx.translate(x + w / 2, BASELINE);
      ctx.translate(0, BOUNCE[i % BOUNCE.length]);
      ctx.rotate(TILT[i % TILT.length]);
      ctx.translate(-w / 2, 0);
      if (stroke) ctx.strokeText(ch, 0, 0);
      else ctx.fillText(ch, 0, 0);
      ctx.restore();
    }
    x += w + layout.tracking;
  });
}

function makeOff() {
  const canvas = document.createElement('canvas');
  canvas.width = W * S;
  canvas.height = H * S;
  const ctx = canvas.getContext('2d');
  ctx.scale(S, S);
  return { canvas, ctx };
}

function drawSparkle(ctx, x, y, r, color, glow) {
  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = glow;
  ctx.shadowBlur = r * 1.5;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.32;
    const a = -Math.PI / 2 + (i * Math.PI) / 4;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBubble(ctx, x, y, r) {
  ctx.save();
  ctx.shadowColor = 'rgba(255, 140, 200, 0.55)';
  ctx.shadowBlur = 5;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255, 220, 240, 0.75)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(x, y, r - 2, Math.PI * 1.05, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.34, Math.max(0.8, r * 0.16), 0, Math.PI * 2);
  ctx.fill();
}

function drawWordmark(ctx) {
  const layout = makeLayout(ctx, 'HAPPY SPERM');
  const top = BASELINE - layout.size * 0.95;
  const bottom = BASELINE + layout.size * 0.3;

  // Coloured outer glow + plum contour
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(255, 110, 180, 0.55)';
  ctx.shadowBlur = 18;
  ctx.strokeStyle = '#3a0b2e';
  ctx.lineWidth = 10;
  paintGlyphs(ctx, layout, { stroke: true });
  ctx.restore();

  // Dark drop shadow + crisp outline
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(10, 4, 24, 0.72)';
  ctx.shadowOffsetY = 5;
  ctx.strokeStyle = '#2a0722';
  ctx.lineWidth = 10;
  paintGlyphs(ctx, layout, { stroke: true });
  ctx.restore();

  // Glossy candy-pink fill on an offscreen layer so highlights clip to glyphs
  const off = makeOff();
  const octx = off.ctx;
  const grad = octx.createLinearGradient(0, top, 0, bottom);
  grad.addColorStop(0, '#ffd8ec');
  grad.addColorStop(0.4, '#ff9dcc');
  grad.addColorStop(0.75, '#ff5aa5');
  grad.addColorStop(1, '#e0368c');
  octx.fillStyle = grad;
  paintGlyphs(octx, layout);
  octx.globalCompositeOperation = 'source-atop';
  const hl = octx.createLinearGradient(0, top, 0, top + (bottom - top) * 0.52);
  hl.addColorStop(0, 'rgba(255,255,255,0.85)');
  hl.addColorStop(0.5, 'rgba(255,255,255,0.22)');
  hl.addColorStop(1, 'rgba(255,255,255,0)');
  octx.fillStyle = hl;
  octx.fillRect(0, 0, W, H);
  const sh = octx.createLinearGradient(0, top + (bottom - top) * 0.62, 0, bottom);
  sh.addColorStop(0, 'rgba(255,255,255,0)');
  sh.addColorStop(1, 'rgba(150, 20, 90, 0.34)');
  octx.fillStyle = sh;
  octx.fillRect(0, 0, W, H);
  octx.globalCompositeOperation = 'source-over';
  ctx.drawImage(off.canvas, 0, 0, W, H);

  // Sparkle + bubbles (kept clear of the top-right gear button)
  drawSparkle(ctx, 392, 18, 5.5, '#fff0fa', 'rgba(255, 150, 215, 0.8)');
  drawBubble(ctx, 36, 28, 6);
  drawBubble(ctx, 402, 72, 6.5);
  drawBubble(ctx, 414, 30, 3.8);
  drawBubble(ctx, 58, 74, 3.2);
}

/** Create (or reuse) the Bubbly wordmark image, centered at (x, y). */
export function createTitleLogo(scene, { x, y } = {}) {
  if (!scene.textures.exists(TEXTURE_KEY)) {
    const tex = scene.textures.createCanvas(TEXTURE_KEY, W * S, H * S);
    const ctx = tex.getContext();
    ctx.scale(S, S);
    ctx.clearRect(0, 0, W, H);
    drawWordmark(ctx);
    tex.refresh();
  }
  return scene.add.image(x, y, TEXTURE_KEY).setScale(1 / S).setOrigin(0.5);
}
