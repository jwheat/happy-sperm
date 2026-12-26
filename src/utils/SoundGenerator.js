/**
 * Procedurally generates all game sounds using Web Audio API (Phase 6).
 * Called once during BootScene; each sound is rendered offline with layered
 * oscillators / filtered noise and ADSR gain envelopes, then cached by key.
 */
export function generateSounds(scene) {
  const sampleRate = scene.sound.context.sampleRate;

  return Promise.all(SOUND_DEFS.map((def) =>
    renderSfx(sampleRate, def.duration, def.build)
      .then((buffer) => { scene.cache.audio.add(def.key, buffer); })
  ));
}

/** Render one sound into an AudioBuffer using an OfflineAudioContext. */
function renderSfx(sampleRate, duration, build) {
  const ctx = new OfflineAudioContext(1, Math.max(1, Math.floor(sampleRate * duration)), sampleRate);
  build(ctx, ctx.destination);
  return ctx.startRendering();
}

/** Oscillator voice with an attack/decay envelope and optional pitch sweep/filter. */
function tone(ctx, dest, {
  freq, endFreq = null, type = 'square', start = 0, duration = 0.2,
  volume = 0.2, attack = 0.005, filter = null,
} = {}) {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);

  let node = osc;
  if (filter) {
    const biquad = ctx.createBiquadFilter();
    biquad.type = filter.type || 'lowpass';
    biquad.frequency.value = filter.freq || 2000;
    if (filter.q) biquad.Q.value = filter.q;
    node.connect(biquad);
    node = biquad;
  }

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(volume, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  node.connect(gain);
  gain.connect(dest);
  osc.start(start);
  osc.stop(start + duration + 0.01);
}

/** White-noise voice with an attack/decay envelope and optional filter. */
function noise(ctx, dest, {
  start = 0, duration = 0.2, volume = 0.2, attack = 0.003, filter = null,
} = {}) {
  const length = Math.max(1, Math.ceil(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;

  const src = ctx.createBufferSource();
  src.buffer = buffer;
  let node = src;
  if (filter) {
    const biquad = ctx.createBiquadFilter();
    biquad.type = filter.type || 'lowpass';
    biquad.frequency.setValueAtTime(filter.freq || 2000, start);
    if (filter.endFreq) biquad.frequency.exponentialRampToValueAtTime(Math.max(60, filter.endFreq), start + duration);
    if (filter.q) biquad.Q.value = filter.q;
    node.connect(biquad);
    node = biquad;
  }

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(volume, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  node.connect(gain);
  gain.connect(dest);
  src.start(start);
  src.stop(start + duration + 0.01);
}

/** A short ascending/descending note sequence. */
function arpeggio(ctx, dest, notes, step, type = 'square', volume = 0.16) {
  notes.forEach((freq, i) => {
    tone(ctx, dest, { freq, type, start: i * step, duration: step * 1.6, volume });
  });
}

const SOUND_DEFS = [
  // --- Core combat ---
  {
    key: 'sfxShoot', duration: 0.16,
    build: (ctx, dest) => {
      tone(ctx, dest, { freq: 1400, endFreq: 320, duration: 0.12, volume: 0.26, filter: { type: 'lowpass', freq: 3500 } });
      noise(ctx, dest, { duration: 0.045, volume: 0.14, filter: { type: 'highpass', freq: 2500 } });
    },
  },
  {
    key: 'sfxTripleShoot', duration: 0.18,
    build: (ctx, dest) => {
      tone(ctx, dest, { freq: 1500, endFreq: 300, duration: 0.14, volume: 0.2 });
      tone(ctx, dest, { freq: 900, endFreq: 260, type: 'triangle', duration: 0.14, volume: 0.16 });
      noise(ctx, dest, { duration: 0.05, volume: 0.12, filter: { type: 'highpass', freq: 2000 } });
    },
  },
  {
    key: 'sfxExplosion', duration: 0.32,
    build: (ctx, dest) => {
      noise(ctx, dest, { duration: 0.3, volume: 0.34, filter: { type: 'lowpass', freq: 1800, endFreq: 180 } });
      tone(ctx, dest, { freq: 170, endFreq: 45, type: 'triangle', duration: 0.28, volume: 0.28 });
    },
  },
  {
    // Rival-sperm chase entrance (called "sfxDive" at baseline; no dive behavior exists).
    key: 'sfxChase', duration: 0.42,
    build: (ctx, dest) => {
      tone(ctx, dest, { freq: 600, endFreq: 140, type: 'sawtooth', duration: 0.4, volume: 0.18, filter: { type: 'lowpass', freq: 1600 } });
      tone(ctx, dest, { freq: 30, type: 'sine', duration: 0.4, volume: 0.1 });
    },
  },
  {
    key: 'sfxHit', duration: 0.32,
    build: (ctx, dest) => {
      noise(ctx, dest, { duration: 0.22, volume: 0.26, filter: { type: 'lowpass', freq: 900 } });
      tone(ctx, dest, { freq: 110, endFreq: 45, type: 'triangle', duration: 0.3, volume: 0.34 });
    },
  },
  {
    key: 'sfxPickup', duration: 0.18,
    build: (ctx, dest) => tone(ctx, dest, { freq: 600, endFreq: 1700, duration: 0.15, volume: 0.22 }),
  },
  {
    key: 'sfxPowerup', duration: 0.42,
    build: (ctx, dest) => arpeggio(ctx, dest, [523, 659, 784, 1047], 0.09, 'square', 0.16),
  },
  {
    key: 'sfxEnemyShoot', duration: 0.14,
    build: (ctx, dest) => tone(ctx, dest, { freq: 420, endFreq: 160, duration: 0.12, volume: 0.2, filter: { type: 'lowpass', freq: 1400 } }),
  },
  {
    key: 'sfxStar', duration: 0.42,
    build: (ctx, dest) => {
      tone(ctx, dest, { freq: 880, type: 'sine', duration: 0.38, volume: 0.22 });
      tone(ctx, dest, { freq: 1320, type: 'sine', duration: 0.34, volume: 0.1 });
      tone(ctx, dest, { freq: 1760, type: 'sine', duration: 0.3, volume: 0.06 });
    },
  },
  {
    key: 'sfxSwoosh', duration: 0.24,
    build: (ctx, dest) => noise(ctx, dest, { duration: 0.22, volume: 0.18, filter: { type: 'bandpass', freq: 400, endFreq: 4200, q: 1.2 } }),
  },

  // --- Phase 6 additions ---
  {
    key: 'sfxHitEnemy', duration: 0.12,
    build: (ctx, dest) => {
      tone(ctx, dest, { freq: 2100, endFreq: 1200, type: 'triangle', duration: 0.09, volume: 0.18 });
      noise(ctx, dest, { duration: 0.05, volume: 0.1, filter: { type: 'highpass', freq: 3000 } });
    },
  },
  {
    key: 'sfxShieldAbsorb', duration: 0.28,
    build: (ctx, dest) => {
      tone(ctx, dest, { freq: 1200, type: 'sine', duration: 0.25, volume: 0.2 });
      tone(ctx, dest, { freq: 1800, type: 'sine', duration: 0.2, volume: 0.1 });
      noise(ctx, dest, { duration: 0.08, volume: 0.1, filter: { type: 'highpass', freq: 4000 } });
    },
  },
  {
    key: 'sfxBossCharge', duration: 0.5,
    build: (ctx, dest) => {
      tone(ctx, dest, { freq: 120, endFreq: 480, type: 'sawtooth', duration: 0.48, volume: 0.16, filter: { type: 'lowpass', freq: 900, endFreq: 2600 } });
      noise(ctx, dest, { duration: 0.48, volume: 0.1, filter: { type: 'bandpass', freq: 600, endFreq: 3000, q: 2 } });
    },
  },
  {
    key: 'sfxBossFire', duration: 0.38,
    build: (ctx, dest) => {
      noise(ctx, dest, { duration: 0.35, volume: 0.3, filter: { type: 'lowpass', freq: 2600, endFreq: 300 } });
      tone(ctx, dest, { freq: 240, endFreq: 60, type: 'square', duration: 0.32, volume: 0.24 });
    },
  },
  {
    key: 'sfxBossDeath', duration: 0.9,
    build: (ctx, dest) => {
      noise(ctx, dest, { duration: 0.85, volume: 0.32, filter: { type: 'lowpass', freq: 2200, endFreq: 120 } });
      tone(ctx, dest, { freq: 200, endFreq: 35, type: 'sawtooth', duration: 0.85, volume: 0.24 });
      [0, 0.16, 0.34, 0.55].forEach((t, i) => {
        tone(ctx, dest, { freq: 420 - i * 70, endFreq: 90, start: t, duration: 0.3, volume: 0.16 });
      });
    },
  },
  {
    key: 'sfxFanfare', duration: 0.9,
    build: (ctx, dest) => arpeggio(ctx, dest, [523, 659, 784, 1047, 1319], 0.13, 'square', 0.17),
  },
  {
    key: 'sfxMenuMove', duration: 0.09,
    build: (ctx, dest) => tone(ctx, dest, { freq: 900, endFreq: 1200, duration: 0.07, volume: 0.14 }),
  },
  {
    key: 'sfxMenuSelect', duration: 0.22,
    build: (ctx, dest) => {
      tone(ctx, dest, { freq: 660, endFreq: 990, duration: 0.18, volume: 0.18 });
      tone(ctx, dest, { freq: 1320, type: 'sine', start: 0.06, duration: 0.14, volume: 0.1 });
    },
  },
  {
    key: 'sfxOneUp', duration: 0.5,
    build: (ctx, dest) => arpeggio(ctx, dest, [659, 880, 1175, 1568], 0.1, 'triangle', 0.18),
  },
  {
    key: 'sfxCombo', duration: 0.14,
    build: (ctx, dest) => tone(ctx, dest, { freq: 1600, endFreq: 2400, type: 'sine', duration: 0.12, volume: 0.16 }),
  },
  {
    key: 'sfxWarning', duration: 0.46,
    build: (ctx, dest) => {
      tone(ctx, dest, { freq: 740, duration: 0.2, volume: 0.16, filter: { type: 'lowpass', freq: 1800 } });
      tone(ctx, dest, { freq: 560, start: 0.22, duration: 0.22, volume: 0.16, filter: { type: 'lowpass', freq: 1800 } });
    },
  },
];
