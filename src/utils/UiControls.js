/**
 * Shared menu navigation controls (Phase 8+ UI polish).
 *
 * Convention: secondary screens get a labelled back-arrow button in the top-left
 * corner, and dismissible overlays/short flows get an X (cancel) button. ESC
 * stays available as the keyboard shortcut everywhere. Hit areas are at least
 * 44px so the buttons work on touch devices.
 */
import { UI } from './UiStyle.js';

/**
 * A small rounded pill button with an optional 'back' or 'close' icon.
 * Returns the container so callers can position/depth-sort it if needed.
 */
export function createPillButton(scene, {
  x, y, label, onPress, width = 96, height = 36,
  color = UI.colors.cyan, icon = null,
} = {}) {
  const accent = Phaser.Display.Color.HexStringToColor(color).color;
  const bg = scene.add.graphics();
  bg.fillStyle(0x0a0a1e, 0.85);
  bg.fillRoundedRect(-width / 2, -height / 2, width, height, 8);
  bg.lineStyle(1, accent, 0.75);
  bg.strokeRoundedRect(-width / 2, -height / 2, width, height, 8);

  const glyph = scene.add.graphics();
  const ix = -width / 2 + 14;
  if (icon === 'back') {
    glyph.fillStyle(accent, 1);
    glyph.fillTriangle(ix - 5, 0, ix + 3, -7, ix + 3, 7);
    glyph.fillRect(ix + 3, -2, 7, 4);
  } else if (icon === 'close') {
    glyph.lineStyle(2, accent, 1);
    glyph.lineBetween(ix - 4, -4, ix + 4, 4);
    glyph.lineBetween(ix + 4, -4, ix - 4, 4);
  }

  const text = scene.add.text(icon ? 10 : 0, 0, label, {
    fontSize: '12px', fontFamily: UI.fonts.display, color,
  }).setOrigin(0.5);

  const zone = scene.add.zone(0, 0, Math.max(width, 44), Math.max(height, 44))
    .setInteractive({ useHandCursor: true });
  zone.on('pointerover', () => { text.setColor(UI.colors.white); bg.setAlpha(0.85); });
  zone.on('pointerout', () => { text.setColor(color); bg.setAlpha(1); });
  zone.on('pointerdown', () => {
    const audio = scene.registry.get('audio');
    if (audio) audio.playSfx('sfxMenuSelect', { volume: 0.3 });
    onPress();
  });

  return scene.add.container(x, y, [bg, glyph, text, zone]).setDepth(20);
}

/** Standard top-left back button for menu/overlay scenes. */
export function createBackButton(scene, onBack) {
  return createPillButton(scene, {
    x: 58, y: 30, label: 'BACK', icon: 'back', width: 88, height: 36, onPress: onBack,
  });
}
