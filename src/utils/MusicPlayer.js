/**
 * Procedural chiptune music player (Phase 6).
 *
 * Notes are scheduled ahead of time against the Web Audio clock (lookahead
 * scheduler), so playback no longer depends on setInterval jitter. Tracks are
 * generated from pattern arrays; `intensity` adds extra drum/arp layers for
 * boss fights and low-life situations.
 */
export class MusicPlayer {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.playing = false;
    this.currentTrack = null;
    this.track = null;
    this.intervalId = null;   // 25ms lookahead scheduler (not the audio clock)
    this.step = 0;
    this.bpm = 140;
    this.stepDuration = 60 / 140 / 4;
    this.nextNoteTime = 0;
    this.intensity = 0;
    this.nodes = [];
  }

  /**
   * @param {AudioContext} audioContext
   * @param {AudioNode} [destination] Optional bus (AudioManager's musicBus).
   *   When supplied the bus owns the gain, so masterGain stays at 1.
   */
  init(audioContext, destination = null) {
    this.ctx = audioContext;
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = destination ? 1 : 0.35;
    this.masterGain.connect(destination || this.ctx.destination);
  }

  /** Set dynamic layer intensity: 0 normal, 1 extra hats, 2 extra hats + arp. */
  setIntensity(level) {
    this.intensity = Math.max(0, Math.min(2, Number(level) || 0));
  }

  /** Start playing a named track. */
  play(trackName) {
    if (this.currentTrack === trackName && this.playing) return;
    this.stop();
    const track = TRACKS[trackName];
    if (!track) return;

    this.currentTrack = trackName;
    this.track = track;
    this.playing = true;
    this.step = 0;
    this.bpm = track.bpm || 140;
    this.stepDuration = 60 / this.bpm / 4; // 16th notes
    this.nextNoteTime = this.ctx.currentTime + 0.06;

    // Only a coarse scheduler; actual note timing comes from ctx.currentTime.
    this.intervalId = setInterval(() => this.scheduler(), 25);
    this.scheduler();
  }

  /** Schedule every note that falls inside the lookahead window. */
  scheduler() {
    if (!this.playing || !this.track) return;
    const lookahead = 0.12;
    while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
      this.playStep(this.track, this.nextNoteTime);
      this.nextNoteTime += this.stepDuration;
      this.step++;
      if (this.step >= this.track.length) this.step = 0;
    }
  }

  stop() {
    this.playing = false;
    this.currentTrack = null;
    this.track = null;
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    // Kill lingering notes
    this.nodes.forEach((n) => {
      try { n.stop(); } catch (e) { /* already stopped */ }
    });
    this.nodes = [];
  }

  setVolume(v) {
    if (this.masterGain) this.masterGain.gain.value = v;
  }

  playStep(track, when) {
    if (track.bass) {
      const note = track.bass[this.step % track.bass.length];
      if (note > 0) this.playTone(note, 'square', 0.12, 0.18, when);
    }

    if (track.lead) {
      const note = track.lead[this.step % track.lead.length];
      if (note > 0) this.playTone(note, 'square', 0.08, 0.1, when);
    }

    if (track.arp) {
      const note = track.arp[this.step % track.arp.length];
      if (note > 0) this.playTone(note, 'triangle', 0.06, 0.08, when);
    }

    if (track.drums) {
      const hit = track.drums[this.step % track.drums.length];
      if (hit === 'K') this.playKick(when);
      else if (hit === 'S') this.playSnare(when);
      else if (hit === 'H') this.playHihat(when, 0.08);
    }

    // Dynamic intensity layers
    if (this.intensity >= 1 && this.step % 2 === 1) this.playHihat(when, 0.04);
    if (this.intensity >= 2 && track.arp) {
      const note = track.arp[this.step % track.arp.length];
      if (note > 0) this.playTone(note * 2, 'triangle', 0.05, 0.04, when);
    }
  }

  playTone(freq, type, duration, volume, when = this.ctx.currentTime) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, when);
    gain.gain.exponentialRampToValueAtTime(0.001, when + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(when);
    osc.stop(when + duration + 0.01);
    this.nodes.push(osc);
    this.cleanNodes();
  }

  playKick(when = this.ctx.currentTime) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, when);
    osc.frequency.exponentialRampToValueAtTime(30, when + 0.1);
    gain.gain.setValueAtTime(0.3, when);
    gain.gain.exponentialRampToValueAtTime(0.001, when + 0.15);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(when);
    osc.stop(when + 0.16);
    this.nodes.push(osc);
    this.cleanNodes();
  }

  playSnare(when = this.ctx.currentTime) {
    const bufSize = this.ctx.sampleRate * 0.08;
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.2, when);
    gain.gain.exponentialRampToValueAtTime(0.001, when + 0.08);
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = 200;
    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(0.15, when);
    oscGain.gain.exponentialRampToValueAtTime(0.001, when + 0.05);
    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    src.connect(gain);
    gain.connect(this.masterGain);
    src.start(when);
    osc.start(when);
    osc.stop(when + 0.06);
    src.stop(when + 0.09);
    this.nodes.push(src, osc);
    this.cleanNodes();
  }

  playHihat(when = this.ctx.currentTime, volume = 0.08) {
    const bufSize = this.ctx.sampleRate * 0.03;
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, when);
    gain.gain.exponentialRampToValueAtTime(0.001, when + 0.03);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 8000;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(when);
    src.stop(when + 0.04);
    this.nodes.push(src);
    this.cleanNodes();
  }

  cleanNodes() {
    // Keep node list from growing forever
    if (this.nodes.length > 50) {
      this.nodes = this.nodes.slice(-20);
    }
  }
}

// --- Note frequencies ---
const A2 = 110;
const C3 = 131, D3 = 147, E3 = 165, F3 = 175, G3 = 196, A3 = 220, B3 = 247;
const C4 = 262, D4 = 294, E4 = 330, F4 = 349, G4 = 392, A4 = 440, B4 = 494;
const C5 = 523, D5 = 587, E5 = 659, F5 = 698, G5 = 784, A5 = 880, B5 = 988;
const _ = 0; // rest

// Base gameplay patterns (transposed/varied per stage group)
const GAME_BASS = [
  A3, _, A3, _, A3, _, A3, _, C4, _, C4, _, D4, _, D4, _,
  A3, _, A3, _, G3, _, G3, _, F3, _, F3, _, G3, _, A3, _,
  A3, _, A3, _, A3, _, A3, _, C4, _, C4, _, D4, _, D4, _,
  F3, _, F3, _, G3, _, G3, _, A3, _, A3, _, A3, _, _, _,
];
const GAME_LEAD = [
  A5, _, _, _, C5, _, D5, _, E5, _, _, _, D5, _, C5, _,
  A4, _, _, _, G4, _, A4, _, C5, _, _, _, D5, _, _, _,
  E5, _, _, _, G5, _, E5, _, D5, _, _, _, C5, _, A4, _,
  C5, _, D5, _, E5, _, D5, _, C5, _, A4, _, A4, _, _, _,
];
const GAME_ARP = [
  A4, C5, E5, A4, C5, E5, A4, C5, C5, E5, G5, C5, D5, F5, A5, D5,
  A4, C5, E5, A4, G4, B4, D5, G4, F4, A4, C5, F4, G4, B4, D5, G4,
  A4, C5, E5, A4, C5, E5, A4, C5, C5, E5, G5, C5, D5, F5, A5, D5,
  F4, A4, C5, F4, G4, B4, D5, G4, A4, C5, E5, A4, A4, C5, E5, _,
];
const GAME_DRUMS = [
  'K', _, 'H', _, 'S', _, 'H', _, 'K', 'K', 'H', _, 'S', _, 'H', 'H',
  'K', _, 'H', _, 'S', _, 'H', 'H', 'K', _, 'H', _, 'S', _, 'K', _,
  'K', _, 'H', _, 'S', _, 'H', _, 'K', 'K', 'H', _, 'S', _, 'H', 'H',
  'K', _, 'H', 'H', 'S', _, 'H', _, 'K', 'K', 'S', 'S', 'K', _, 'S', _,
];

const pitch = (arr, factor) => arr.map((n) => (typeof n === 'number' && n > 0 ? Math.round(n * factor) : n));
const rotate = (arr, n) => arr.slice(n).concat(arr.slice(0, n));

function gameVariant(bpm, factor, drumShift) {
  return {
    bpm,
    length: 64,
    bass: pitch(GAME_BASS, factor),
    lead: pitch(GAME_LEAD, factor),
    arp: pitch(GAME_ARP, factor),
    drums: rotate(GAME_DRUMS, drumShift),
  };
}

// Original driving bass ostinato in the spirit of a spy-rock chase theme
// (new melody, not the copyrighted Spy Hunter / Peter Gunn riff).
const BOSS_BASS = [A3, _, A3, _, C4, _, E4, _, A3, _, G3, _, E3, _, C3, _];
const BOSS_LEAD = [_, _, E5, _, _, G5, _, _, _, A5, _, _, G5, _, E5, _];
const BOSS_ARP = [A4, C5, E5, A4, C5, E5, A4, C5, G4, B4, D5, G4, E4, G4, B4, E4];
const BOSS_DRUMS = ['K', _, 'H', _, 'S', _, 'H', 'H', 'K', _, 'H', _, 'S', _, 'K', 'H'];

// --- Track definitions ---
const TRACKS = {
  // Title screen: upbeat and catchy
  title: {
    bpm: 150,
    length: 64,
    bass: [
      C3, _, C3, _, G3, _, G3, _, A3, _, A3, _, F3, _, G3, _,
      C3, _, C3, _, G3, _, G3, _, A3, _, A3, _, F3, _, F3, _,
      C3, _, C3, _, E3, _, E3, _, F3, _, F3, _, G3, _, G3, _,
      A3, _, A3, _, G3, _, F3, _, E3, _, E3, _, G3, _, G3, _,
    ],
    lead: [
      E5, _, G5, _, A5, _, G5, _, E5, _, D5, _, C5, _, D5, _,
      E5, _, G5, _, A5, _, B5, _, A5, _, G5, _, E5, _, _, _,
      C5, _, E5, _, G5, _, A5, _, G5, _, E5, _, D5, _, C5, _,
      E5, _, D5, _, C5, _, D5, _, E5, _, G5, _, A5, _, _, _,
    ],
    drums: [
      'K', _, 'H', _, 'S', _, 'H', _, 'K', _, 'H', _, 'S', _, 'H', 'H',
      'K', _, 'H', _, 'S', _, 'H', _, 'K', 'K', 'H', _, 'S', _, 'H', _,
      'K', _, 'H', _, 'S', _, 'H', _, 'K', _, 'H', _, 'S', _, 'H', 'H',
      'K', _, 'H', _, 'S', _, 'H', 'H', 'K', 'K', 'S', _, 'S', _, 'K', _,
    ],
  },

  // Gameplay variations (assigned to stage groups in config.js)
  gameUterus: gameVariant(160, 1, 0),
  gameCanal: gameVariant(168, 1.122, 3),
  gameGauntlet: gameVariant(176, 0.891, 6),
  game: gameVariant(160, 1, 0), // compatibility alias

  // Bonus round: brighter, faster take on the title pattern
  bonus: {
    bpm: 172,
    length: 64,
    bass: [C3, _, G3, _, A3, _, F3, _, C3, _, G3, _, A3, _, G3, _],
    lead: [E5, _, G5, _, A5, _, G5, _, E5, _, C5, _, D5, _, E5, _],
    arp: [C5, E5, G5, C5, A4, C5, E5, A4, F4, A4, C5, F4, G4, B4, D5, G4],
    drums: ['K', _, 'H', 'H', 'S', _, 'H', _, 'K', 'K', 'H', _, 'S', _, 'H', 'H'],
  },

  // Boss: original driving ostinato
  boss: {
    bpm: 168,
    length: 64,
    bass: BOSS_BASS,
    lead: BOSS_LEAD,
    arp: BOSS_ARP,
    drums: BOSS_DRUMS,
  },

  // Game over (loss): somber and slow
  gameOver: {
    bpm: 80,
    length: 32,
    bass: [
      A3, _, _, _, _, _, E3, _, F3, _, _, _, _, _, E3, _,
      D3, _, _, _, _, _, E3, _, A3, _, _, _, _, _, _, _,
    ],
    lead: [
      A4, _, _, C5, _, _, A4, _, F4, _, _, E4, _, _, _, _,
      D4, _, _, E4, _, _, C4, _, A3, _, _, _, _, _, _, _,
    ],
    drums: [
      'K', _, _, _, _, _, _, _, 'S', _, _, _, _, _, _, _,
      'K', _, _, _, _, _, _, _, 'S', _, _, _, _, _, _, _,
    ],
  },

  // Victory: triumphant fanfare
  victory: {
    bpm: 130,
    length: 64,
    bass: [
      C3, _, C3, _, G3, _, G3, _, A3, _, A3, _, E3, _, E3, _,
      F3, _, F3, _, C3, _, C3, _, G3, _, G3, _, C4, _, C4, _,
      C3, _, C3, _, G3, _, G3, _, A3, _, A3, _, E3, _, E3, _,
      F3, _, F3, _, G3, _, G3, _, C4, _, _, _, C4, _, _, _,
    ],
    lead: [
      C5, _, E5, _, G5, _, A5, _, G5, _, E5, _, C5, _, E5, _,
      F5, _, E5, _, C5, _, E5, _, G5, _, B5, _, C5, _, _, _,
      C5, _, E5, _, G5, _, A5, _, B5, _, A5, _, G5, _, E5, _,
      F5, _, G5, _, A5, _, G5, _, C5, _, _, _, _, _, _, _,
    ],
    arp: [
      C5, E5, G5, C5, G4, B4, D5, G4, A4, C5, E5, A4, E4, G4, B4, E4,
      F4, A4, C5, F4, C4, E4, G4, C4, G4, B4, D5, G4, C5, E5, G5, C5,
      C5, E5, G5, C5, G4, B4, D5, G4, A4, C5, E5, A4, E4, G4, B4, E4,
      F4, A4, C5, F4, G4, B4, D5, G4, C5, E5, G5, _, _, _, _, _,
    ],
    drums: [
      'K', _, 'H', _, 'S', _, 'H', _, 'K', _, 'H', _, 'S', _, 'H', 'H',
      'K', _, 'H', _, 'S', _, 'H', _, 'K', 'K', 'S', _, 'S', _, 'K', _,
      'K', _, 'H', _, 'S', _, 'H', _, 'K', _, 'H', _, 'S', _, 'H', 'H',
      'K', _, 'H', 'H', 'S', _, 'H', _, 'K', 'K', 'S', 'S', 'K', _, _, _,
    ],
  },
};
