/**
 * Shared UI typography/color system (Phase 7).
 * Scenes can adopt these helpers incrementally without a full style rewrite.
 */
export const UI = {
  colors: {
    gold: '#ffdd44',
    green: '#44ff44',
    cyan: '#44ffff',
    red: '#ff4444',
    orange: '#ffaa33',
    pink: '#ff88aa',
    white: '#ffffff',
    dim: '#aaaaaa',
  },
  fonts: {
    display: 'Bungee',
    numerics: 'Audiowide',
    body: 'monospace',
    title: '"Rubik Wet Paint"',
  },
};

export function headerStyle(size = 18, color = UI.colors.gold) {
  return { fontSize: `${size}px`, fontFamily: UI.fonts.display, color };
}

export function valueStyle(size = 14, color = UI.colors.white) {
  return { fontSize: `${size}px`, fontFamily: UI.fonts.numerics, color };
}

export function bodyStyle(size = 12, color = UI.colors.dim) {
  return { fontSize: `${size}px`, fontFamily: UI.fonts.body, color };
}
