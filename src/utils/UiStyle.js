/**
 * Shared design tokens + text style helpers — single source of truth for
 * typography, color, spacing, radii and motion.
 *
 * Type roles:
 *   Bungee      display / headings / labels / buttons
 *   Audiowide   numerals / scores / timers / stat values
 *   Fredoka     body / helper text / descriptions
 *   Rubik Wet Paint  logo wordmark only
 */
export const UI = {
  fonts: {
    display: 'Bungee',
    numerics: 'Audiowide',
    body: 'Fredoka',
    logo: '"Rubik Wet Paint"',
  },

  // CSS colors (Text styles, strokes passed as strings)
  colors: {
    // Surfaces
    bgDeep: '#140a24',
    surface: '#1e1033',
    raised: '#2a1745',
    scrim: 'rgba(10,6,22,0.85)',
    scrimSoft: 'rgba(10,6,22,0.62)',

    // Strokes
    strokeSubtle: 'rgba(255,255,255,0.12)',
    strokeStrong: 'rgba(255,255,255,0.28)',

    // Text
    white: '#ffffff',
    text: '#ffffff',
    secondary: '#c9bfe0',
    muted: '#8e82a8',
    disabled: '#6b607f',

    // Accents
    gold: '#ffd24a',
    goldPressed: '#e6b532',
    green: '#59e08a',
    red: '#ff5c70',
    cyan: '#55d4ff',
    pink: '#ff8fb8',
    orange: '#ffaa33',
    focus: '#ffe27a',

    // Legacy alias
    dim: '#8e82a8',
  },

  // Numeric (0xRRGGBB) equivalents for Graphics fills/strokes/tints
  hex: {
    bgDeep: 0x140a24,
    surface: 0x1e1033,
    raised: 0x2a1745,
    white: 0xffffff,
    black: 0x000000,
    gold: 0xffd24a,
    green: 0x59e08a,
    red: 0xff5c70,
    cyan: 0x55d4ff,
    pink: 0xff8fb8,
    orange: 0xffaa33,
    focus: 0xffe27a,
  },

  // 4px base spacing scale
  space: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 },

  // Corner radii
  radius: { sm: 6, md: 8, lg: 12, xl: 16 },

  // Motion durations (ms)
  motion: { fast: 150, base: 220, slow: 400 },
};

/** Convert a 0xRRGGBB number to a CSS hex string. */
export function cssColor(num) {
  return `#${(num >>> 0).toString(16).padStart(6, '0')}`;
}

/** Bungee display text. */
export function headerStyle(size = 18, color = UI.colors.gold) {
  return { fontFamily: UI.fonts.display, fontSize: `${size}px`, color };
}

/** Audiowide numerals / data. */
export function valueStyle(size = 14, color = UI.colors.text) {
  return { fontFamily: UI.fonts.numerics, fontSize: `${size}px`, color };
}

/** Fredoka body / helper text (never below 12px for sentences). */
export function bodyStyle(size = 13, color = UI.colors.secondary) {
  return { fontFamily: UI.fonts.body, fontSize: `${size}px`, color };
}
