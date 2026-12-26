/**
 * Shared UI controls + panel primitives.
 *
 * Convention: secondary screens get a labelled back-arrow button in the top-left
 * corner, and dismissible overlays/short flows get an X (cancel) button. ESC
 * stays available as the keyboard shortcut everywhere. Hit areas are at least
 * 44px so the buttons work on touch devices.
 */
import { UI } from './UiStyle.js';

/**
 * Shared panel formula: rounded fill + optional inner top highlight + stroke.
 * Coordinates are top-left based (x, y = top-left corner).
 */
export function drawPanel(g, {
  x, y, w, h,
  radius = UI.radius.lg,
  fill = null, fillAlpha = 1,
  stroke = null, strokeAlpha = 1, strokeWidth = 1,
  highlight = false,
} = {}) {
  if (fill !== null) {
    g.fillStyle(fill, fillAlpha);
    g.fillRoundedRect(x, y, w, h, radius);
  }
  if (highlight) {
    g.lineStyle(1, 0xffffff, 0.12);
    g.strokeRoundedRect(x + 1.5, y + 1.5, w - 3, h - 3, Math.max(2, radius - 1.5));
  }
  if (stroke !== null) {
    g.lineStyle(strokeWidth, stroke, strokeAlpha);
    g.strokeRoundedRect(x, y, w, h, radius);
  }
}

/**
 * A rounded pill button with optional 'back' or 'close' icon.
 * Variants:
 *   primary   — filled accent (dark text), the single main action on a screen
 *   secondary — surface fill + accent outline + accent label
 *   ghost     — text only until hovered
 */
export function createPillButton(scene, {
  x, y, label, onPress,
  width = 132, height = 44,
  variant = 'secondary',
  accent = UI.colors.cyan,
  icon = null,
  fontSize = 14,
  depth = 20,
} = {}) {
  const accentNum = Phaser.Display.Color.HexStringToColor(accent).color;
  const textIdle = variant === 'primary'
    ? UI.colors.bgDeep
    : (variant === 'ghost' ? UI.colors.secondary : accent);
  const iconColor = variant === 'primary' ? UI.hex.bgDeep : accentNum;

  const bg = scene.add.graphics();
  const glyph = scene.add.graphics();
  const text = scene.add.text(0, 0, label, {
    fontFamily: UI.fonts.display,
    fontSize: `${fontSize}px`,
    color: textIdle,
  }).setOrigin(0.5);

  // Center the [icon + gap + label] group inside the pill.
  const hasLabel = !!label;
  const iconW = icon ? 16 : 0;
  const gap = (icon && hasLabel) ? 6 : 0;
  const groupW = iconW + gap + text.width;
  const groupStart = -groupW / 2;
  const iconCx = groupStart + iconW / 2;
  text.setX(groupStart + (icon ? iconW + gap : 0) + text.width / 2);

  if (icon) {
    if (icon === 'back') {
      glyph.fillStyle(iconColor, 1);
      glyph.fillTriangle(iconCx - 8, 0, iconCx, -6, iconCx, 6);
      glyph.fillRect(iconCx, -2, 7, 4);
    } else if (icon === 'left' || icon === 'right') {
      const dir = icon === 'left' ? -1 : 1;
      glyph.fillStyle(iconColor, 1);
      glyph.fillTriangle(iconCx + dir * 4, 0, iconCx - dir * 4, -6, iconCx - dir * 4, 6);
    } else if (icon === 'close') {
      glyph.lineStyle(2.5, iconColor, 1);
      glyph.lineBetween(iconCx - 4, -4, iconCx + 4, 4);
      glyph.lineBetween(iconCx + 4, -4, iconCx - 4, 4);
    }
  }

  const radius = Math.min(10, height / 2);
  const left = -width / 2;
  const top = -height / 2;

  const paint = (state) => {
    const hover = state === 'hover';
    const press = state === 'press';
    bg.clear();

    if (variant === 'primary') {
      bg.fillStyle(accentNum, press ? 0.82 : 1);
      bg.fillRoundedRect(left, top, width, height, radius);
      // glossy top highlight
      bg.fillStyle(0xffffff, hover ? 0.28 : 0.18);
      bg.fillRoundedRect(left + 3, top + 2, width - 6, Math.max(6, height * 0.36), Math.max(2, radius - 2));
      bg.lineStyle(1, 0xffffff, 0.35);
      bg.strokeRoundedRect(left + 0.5, top + 0.5, width - 1, height - 1, radius);
    } else if (variant === 'secondary') {
      bg.fillStyle(UI.hex.bgDeep, hover ? 0.95 : 0.88);
      bg.fillRoundedRect(left, top, width, height, radius);
      bg.lineStyle(1.5, accentNum, press ? 0.55 : (hover ? 1 : 0.8));
      bg.strokeRoundedRect(left + 0.75, top + 0.75, width - 1.5, height - 1.5, radius);
    } else {
      if (hover || press) {
        bg.fillStyle(0xffffff, press ? 0.12 : 0.08);
        bg.fillRoundedRect(left, top, width, height, radius);
      }
    }

    if (variant === 'ghost') {
      text.setColor(hover || press ? UI.colors.white : UI.colors.secondary);
    } else if (variant === 'secondary') {
      text.setColor(hover || press ? UI.colors.white : accent);
    } else {
      text.setColor(UI.colors.bgDeep);
    }
  };
  paint('idle');

  const zone = scene.add.zone(0, 0, Math.max(width, 44), Math.max(height, 44))
    .setInteractive({ useHandCursor: true });
  zone.on('pointerover', () => paint('hover'));
  zone.on('pointerout', () => paint('idle'));
  zone.on('pointerdown', () => paint('press'));
  zone.on('pointerup', () => {
    paint('hover');
    const audio = scene.registry.get('audio');
    if (audio) audio.playSfx('sfxMenuSelect', { volume: 0.3 });
    onPress();
  });

  return scene.add.container(x, y, [bg, glyph, text, zone]).setDepth(depth);
}

/** Standard top-left back button for menu/overlay scenes. */
export function createBackButton(scene, onBack) {
  return createPillButton(scene, {
    x: 58, y: 30, label: 'BACK', icon: 'back', width: 88, height: 36,
    fontSize: 13, accent: UI.colors.cyan, onPress: onBack,
  });
}

// --- Scene transitions (MOT-1) -----------------------------------------------

const FADE_RGB = [12, 6, 24];

/** Fade the scene camera in from the deep background colour (skipped in reduced effects). */
export function fadeInScene(scene, duration = 220) {
  const reduced = !!scene.registry.get('save')?.getSetting('reducedEffects');
  if (reduced || !scene.cameras?.main) return;
  scene.cameras.main.fadeIn(duration, FADE_RGB[0], FADE_RGB[1], FADE_RGB[2]);
}

/**
 * Fade out, then start another scene. Falls back to an immediate start when
 * reduced effects is on and guards against double-triggered transitions.
 */
export function transitionTo(scene, key, data, duration = 170) {
  if (scene._transitioning) return;
  const reduced = !!scene.registry.get('save')?.getSetting('reducedEffects');
  if (reduced || !scene.cameras?.main) {
    scene.scene.start(key, data);
    return;
  }
  scene._transitioning = true;
  scene.cameras.main.once('camerafadeoutcomplete', () => {
    scene._transitioning = false;
    scene.scene.start(key, data);
  });
  scene.cameras.main.fadeOut(duration, FADE_RGB[0], FADE_RGB[1], FADE_RGB[2]);
}
