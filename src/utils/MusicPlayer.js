/**
 * Procedural chiptune music player (Phase 6 + music cues).
 *
 * Notes are scheduled ahead of time against the Web Audio clock (lookahead
 * scheduler), so playback no longer depends on setInterval jitter. Legacy
 * tracks are looping pattern arrays; `intensity` adds extra drum/arp layers
 * for boss fights and low-life situations.
 *
 * Cue tracks are arranged songs instead: `sections` give them an intro, riffs,
 * a break, a finale and an outro, and `loop: false` ends playback after the
 * last step (calling `onEnded` so AudioManager can clean up). Cue voices get
 * real note lengths (`HOLD`), ADSR-ish envelopes, lowpass filters and detuned
 * twin oscillators, plus claps/toms/open hats for a less mechanical groove.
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
    this.loop = true;
    this.onEnded = null;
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

  /**
   * Start playing a named track.
   * @param {string} trackName Key in TRACKS.
   * @param {object} [opts] `{ onEnded, loop }` — cue tracks end after their
   *   last step and call `onEnded`; `loop` overrides the track's own setting.
   */
  play(trackName, opts = {}) {
    if (this.currentTrack === trackName && this.playing) return;
    this.stop();
    const track = TRACKS[trackName];
    if (!track) return;

    this.currentTrack = trackName;
    this.track = track;
    this.playing = true;
    this.step = 0;
    this.loop = opts.loop ?? (track.loop !== false);
    this.onEnded = opts.onEnded || null;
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
      // Finite arrangement: stop at the last step instead of wrapping forever.
      if (this.step >= this.track.length) {
        if (this.loop) this.step = 0;
        else {
          const done = this.onEnded;
          this.stop();
          if (done) done();
          return;
        }
      }
      this.playStep(this.track, this.nextNoteTime);
      this.nextNoteTime += this.stepDuration;
      this.step++;
    }
  }

  stop() {
    this.playing = false;
    this.currentTrack = null;
    this.track = null;
    this.loop = true;
    this.onEnded = null;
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
    if (track.sections) {
      this.playCueStep(track, when);
    } else {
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
        this.playDrum(hit, when);
      }
    }

    // Dynamic intensity layers
    if (this.intensity >= 1 && this.step % 2 === 1) this.playHihat(when, 0.04);
    if (this.intensity >= 2 && track.arp) {
      const note = track.arp[this.step % track.arp.length];
      if (note > 0) this.playTone(note * 2, 'triangle', 0.05, 0.04, when);
    }
  }

  /** Single drum symbol for both legacy tracks and arranged cue sections. */
  playDrum(hit, when) {
    if (hit === 'K') this.playKick(when);
    else if (hit === 'S') this.playSnare(when);
    else if (hit === 'H') this.playHihat(when, 0.08);
    else if (hit === 'h') this.playHihat(when, 0.04);
    else if (hit === 'O') this.playHihat(when, 0.07, 0.12); // open hat
    else if (hit === 'C') this.playClap(when);
    else if (hit === 'T') this.playTom(when);
  }

  /** Play one step of an arranged theme (section patterns repeat locally). */
  playCueStep(track, when) {
    const section = track.sections.find(
      (s) => this.step >= s.start && this.step < s.start + s.steps
    ) || track.sections[0];
    const i = this.step - section.start;
    const voice = track.voice || {};
    const at = (arr) => (arr ? arr[i % arr.length] : 0);
    const held = (arr) => Math.max(0.07, holdSteps(arr, i) * this.stepDuration * 0.9);

    const bass = at(section.bass);
    if (bass > 0) this.playVoice(bass, when, {
      type: voice.bassType || 'triangle',
      duration: held(section.bass),
      volume: voice.bassVolume || 0.17,
      cutoff: voice.bassCutoff || 900,
      layers: voice.bassLayers || 1,
      detune: voice.bassDetune || 0,
    });

    const lead = at(section.lead);
    if (lead > 0) this.playVoice(lead, when, {
      type: voice.leadType || 'sawtooth',
      duration: held(section.lead),
      volume: voice.leadVolume || 0.1,
      cutoff: voice.leadCutoff || 3400,
      resonance: voice.leadResonance || 1.2,
      detune: voice.detune || 9,
      glide: voice.glide || 0,
      layers: 2,
    });

    const chord = at(section.chords);
    if (Array.isArray(chord)) {
      chord.forEach((freq) => this.playVoice(freq, when, {
        type: voice.chordType || 'square',
        duration: held(section.chords),
        volume: voice.chordVolume || 0.045,
        cutoff: voice.chordCutoff || 1900,
      }));
    }

    const arp = at(section.arp);
    if (arp > 0) this.playVoice(arp, when, {
      type: voice.arpType || 'triangle',
      duration: held(section.arp),
      volume: voice.arpVolume || 0.05,
      cutoff: voice.arpCutoff || 5000,
    });

    this.playDrum(at(section.drums), when);
  }

  /** ADSR-ish filtered voice with optional detuned twin oscillators. */
  playVoice(freq, when, opts = {}) {
    const {
      type = 'square', duration = 0.18, volume = 0.1, attack = 0.008,
      cutoff = 4000, resonance = 0.7, detune = 0, glide = 0, layers = 1,
    } = opts;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, when);
    filter.Q.value = resonance;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(volume, when + attack);
    gain.gain.setValueAtTime(volume * 0.7, when + Math.max(attack, duration * 0.45));
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    filter.connect(gain);
    gain.connect(this.masterGain);

    const count = Math.max(1, layers);
    for (let n = 0; n < count; n++) {
      const osc = this.ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, when);
      if (glide) osc.frequency.linearRampToValueAtTime(freq * (1 + glide), when + duration);
      osc.detune.value = count > 1 ? (n - (count - 1) / 2) * detune : 0;
      osc.connect(filter);
      osc.start(when);
      osc.stop(when + duration + 0.02);
      this.nodes.push(osc);
    }
    this.cleanNodes();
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

  playHihat(when = this.ctx.currentTime, volume = 0.08, duration = 0.03) {
    const bufSize = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, when);
    gain.gain.exponentialRampToValueAtTime(0.001, when + duration);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 8000;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(when);
    src.stop(when + duration + 0.01);
    this.nodes.push(src);
    this.cleanNodes();
  }

  /** Three staggered noise bursts = handclap / backbeat accent. */
  playClap(when = this.ctx.currentTime) {
    [0, 0.012, 0.026].forEach((offset, n) => {
      const dur = 0.05 - n * 0.01;
      const bufSize = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.12, when + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, when + offset + dur);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1500;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(when + offset);
      src.stop(when + offset + dur + 0.005);
      this.nodes.push(src);
    });
    this.cleanNodes();
  }

  /** Pitch-swept sine used for fills at the end of a theme. */
  playTom(when = this.ctx.currentTime) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, when);
    osc.frequency.exponentialRampToValueAtTime(85, when + 0.18);
    gain.gain.setValueAtTime(0.2, when);
    gain.gain.exponentialRampToValueAtTime(0.001, when + 0.19);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(when);
    osc.stop(when + 0.2);
    this.nodes.push(osc);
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

// --- Music cue themes ---
//
// Three original ~30s songs (160 bpm × 320 sixteenths = exactly 30s), played
// once instead of looping. Each is a small arrangement: intro → main riff →
// variation → break → big finale → outro. Spy-chase spirit (driving bass,
// backbeat, chord stabs), but no copyrighted melody.
const HOLD = -1;   // extend the previous note instead of retriggering it

// Sharps / high octave for blues licks and the octave-up finale
const Fs3 = 185, As3 = 233;
const Fs4 = 370;
const Ds5 = 622, Fs5 = 740, As5 = 932;
const C6 = 1047, D6 = 1175;

// Chord stabs (one array of frequencies per hit)
const CH_EM = [E4, G4, B4];
const CH_G = [G4, B4, D5];
const CH_D = [D4, Fs4, A4];
const CH_C = [C4, E4, G4];
const CH_F = [F4, A4, C5];
const CH_AM = [A4, C5, E5];
const CH_DM = [D4, F4, A4];

// Drum grooves: K kick · S snare · H/h hats · O open hat · C clap · T tom
const DRIVE = ['K', _, 'h', _, 'S', _, 'h', 'h', 'K', _, 'h', _, 'S', _, 'h', _];
const FULL = ['K', _, 'H', _, 'S', _, 'H', 'h', 'K', 'K', 'H', _, 'S', _, 'H', 'C'];
const HALF = ['K', _, _, _, 'S', _, _, 'h', _, _, 'h', _, 'C', _, _, 'O'];
const FUNK = ['K', _, 'h', 'K', 'S', _, 'h', _, 'K', 'K', 'h', _, 'S', _, 'O', 'h'];
const FILL = ['K', _, 'H', _, 'C', _, 'T', _, 'T', _, 'T', _, 'K', _, 'C', _];

/** How many steps a note at `i` lasts (HOLD extends it, a rest ends it). */
function holdSteps(pattern, i) {
  if (!pattern || (pattern[i % pattern.length] ?? 0) <= 0) return 0;
  let n = 1;
  while (n < pattern.length && pattern[(i + n) % pattern.length] === HOLD) n++;
  return n;
}

/**
 * Build a finite arranged track. `sets` holds reusable pattern bundles;
 * `plan` lists sections (bars, set, optional overrides) in playback order.
 */
function cueTrack(bpm, voice, sets, plan) {
  let start = 0;
  const sections = plan.map(({ bars, set, ...overrides }) => {
    const section = { steps: bars * 16, start, ...(sets[set] || {}), ...overrides };
    start += section.steps;
    return section;
  });
  return { bpm, loop: false, length: start, sections, voice };
}

const VOICES = {
  turbo: {
    bassType: 'triangle', bassCutoff: 850,
    leadType: 'sawtooth', detune: 12, leadCutoff: 3200, leadResonance: 1.6,
    glide: 0.004, chordType: 'square', chordCutoff: 1700,
  },
  oneUp: {
    bassType: 'triangle', bassCutoff: 1200,
    leadType: 'square', detune: 7, leadCutoff: 4600, leadResonance: 0.9,
    chordType: 'triangle', chordCutoff: 2600,
  },
  double: {
    bassType: 'square', bassCutoff: 650,
    leadType: 'sawtooth', detune: 15, leadCutoff: 2200, leadResonance: 2.6,
    chordType: 'square', chordCutoff: 1400,
  },
};

// "Turbo Chase" — speed boost: E minor, relentless eighths, octave-up finale
const TURBO_HOOK = [
  E5, _, G5, _, Fs5, HOLD, HOLD, E5, D5, _, B4, _, E5, HOLD, HOLD, HOLD,
  G5, _, Fs5, _, E5, HOLD, _, D5, B4, _, D5, _, E5, HOLD, HOLD, HOLD,
];
const TURBO_RIDE = [
  B4, _, D5, _, E5, _, G5, _, Fs5, HOLD, E5, _, D5, _, B4, _,
  E5, _, G5, _, B5, _, A5, _, G5, HOLD, Fs5, _, E5, HOLD, HOLD, _,
];
const TURBO_ARP = [E4, G4, B4, E5, G4, B4, D5, G5, D4, Fs4, A4, D5, B3, D4, Fs4, B4];
const TURBO_SETS = {
  intro: {
    bass: [E3, _, E3, _, E3, _, E3, _, G3, _, G3, _, D4, _, B3, _],
    lead: [_, _, _, _, _, _, _, _, _, _, _, _, B4, HOLD, _, E5],
    drums: DRIVE,
  },
  main: {
    bass: [E3, E3, _, E3, G3, _, E3, _, D4, _, B3, _, E3, _, G3, _],
    lead: TURBO_HOOK,
    chords: [CH_EM, _, _, _, _, _, _, _, CH_G, _, _, _, CH_D, _, _, HOLD],
    drums: FULL,
  },
  ride: {
    bass: [E3, _, G3, E3, A3, _, G3, _, Fs3, _, Fs3, _, B3, _, D4, _],
    lead: TURBO_RIDE,
    chords: [CH_EM, _, _, _, CH_C, _, _, _, CH_G, _, _, _, CH_D, _, _, HOLD],
    arp: TURBO_ARP,
    drums: FULL,
  },
  break: {
    bass: [E3, _, _, _, E3, _, _, _, G3, _, _, _, D4, _, _, _],
    lead: [E5, HOLD, HOLD, _, G5, HOLD, _, _, Fs5, HOLD, HOLD, _, D5, _, B4, _],
    drums: HALF,
  },
  outro: {
    bass: [E3, HOLD, _, _, E3, HOLD, _, _, _, _, _, _, _, _, _, _],
    lead: [E5, HOLD, HOLD, HOLD, HOLD, HOLD, HOLD, HOLD, _, _, _, _, _, _, _, _],
    chords: [CH_EM, HOLD, HOLD, HOLD, HOLD, HOLD, HOLD, HOLD, _, _, _, _, _, _, _, _],
    drums: FILL,
  },
};

// "Extra Life Cruise" — 1-Up: bright C major fanfare-rock, singable hook
const ONEUP_HOOK = [
  C5, _, E5, _, G5, HOLD, HOLD, E5, C5, _, D5, _, E5, HOLD, HOLD, HOLD,
  A4, _, C5, _, E5, HOLD, HOLD, D5, C5, _, E5, _, G5, HOLD, HOLD, HOLD,
];
const ONEUP_RIDE = [
  G5, _, E5, _, C5, _, D5, _, E5, HOLD, G5, _, A5, _, G5, _,
  A5, _, G5, _, E5, _, G5, _, C6, HOLD, HOLD, HOLD, _, _, _, _,
];
const ONEUP_ARP = [C4, E4, G4, C5, F4, A4, C5, F5, G4, B4, D5, G5, C4, E4, G4, C5];
const ONEUP_SETS = {
  intro: {
    bass: [C3, _, C3, _, G3, _, A3, _, F3, _, G3, _, C4, _, E4, _],
    lead: [_, _, _, _, _, _, _, _, _, _, _, _, G4, _, A4, C5],
    drums: DRIVE,
  },
  main: {
    bass: [C3, _, C3, C3, G3, _, A3, _, F3, _, G3, _, C4, _, E4, _],
    lead: ONEUP_HOOK,
    chords: [CH_C, _, _, _, _, _, _, _, CH_F, _, _, _, CH_G, _, _, HOLD],
    drums: FULL,
  },
  ride: {
    bass: [A3, _, A3, _, E3, _, F3, _, C3, _, G3, _, F3, _, G3, _],
    lead: ONEUP_RIDE,
    chords: [CH_AM, _, _, _, CH_F, _, _, _, CH_C, _, _, _, CH_G, _, _, HOLD],
    arp: ONEUP_ARP,
    drums: FULL,
  },
  break: {
    bass: [C3, _, _, _, G3, _, _, _, A3, _, _, _, F3, _, _, _],
    lead: [E5, HOLD, HOLD, _, G5, HOLD, _, _, C6, HOLD, HOLD, _, G5, _, E5, _],
    drums: HALF,
  },
  outro: {
    bass: [C3, HOLD, _, _, C3, HOLD, _, _, _, _, _, _, _, _, _, _],
    lead: [C6, HOLD, HOLD, HOLD, HOLD, HOLD, HOLD, HOLD, _, _, _, _, _, _, _, _],
    chords: [CH_C, HOLD, HOLD, HOLD, HOLD, HOLD, HOLD, HOLD, _, _, _, _, _, _, _, _],
    drums: FILL,
  },
};

// "Double or Nothing" — x2 score: D minor funk, syncopated stabs and slap bass
const DOUBLE_HOOK = [
  D5, _, F5, _, G5, _, A5, _, As5, _, A5, _, F5, HOLD, HOLD, _,
  C5, _, D5, _, F5, _, G5, _, Ds5, _, D5, _, C5, HOLD, HOLD, _,
];
const DOUBLE_RIDE = [
  A4, _, C5, _, D5, _, F5, _, G5, HOLD, F5, _, D5, _, C5, _,
  D5, _, F5, _, A5, _, C6, _, As5, HOLD, A5, _, G5, HOLD, HOLD, _,
];
const DOUBLE_ARP = [D4, F4, A4, D5, F4, A4, C5, F5, G4, B4, D5, G5, A4, C5, E5, A5];
const DOUBLE_SETS = {
  intro: {
    bass: [D3, HOLD, D3, _, F3, _, G3, _, A3, _, As3, _, G3, _, F3, _],
    lead: [_, _, _, _, _, _, _, _, _, _, _, _, A4, _, C5, D5],
    drums: FUNK,
  },
  main: {
    bass: [D3, HOLD, D3, _, F3, _, G3, _, A3, _, As3, _, G3, _, F3, _],
    lead: DOUBLE_HOOK,
    chords: [CH_DM, _, _, _, _, _, CH_F, _, CH_G, _, _, _, CH_AM, _, _, _],
    drums: FUNK,
  },
  ride: {
    bass: [D3, _, D3, A3, F3, _, C4, _, G3, _, G3, _, As3, _, A3, _],
    lead: DOUBLE_RIDE,
    chords: [CH_DM, _, _, _, CH_F, _, _, _, CH_G, _, _, _, CH_AM, _, _, _],
    arp: DOUBLE_ARP,
    drums: FUNK,
  },
  break: {
    bass: [D3, HOLD, _, _, _, _, D3, _, F3, HOLD, _, _, G3, _, _, _],
    lead: [D5, HOLD, HOLD, _, F5, HOLD, _, _, A5, HOLD, HOLD, _, As5, _, A5, _],
    drums: HALF,
  },
  outro: {
    bass: [D3, HOLD, _, _, D3, HOLD, _, _, _, _, _, _, _, _, _, _],
    lead: [D6, HOLD, HOLD, HOLD, HOLD, HOLD, HOLD, HOLD, _, _, _, _, _, _, _, _],
    chords: [CH_DM, HOLD, HOLD, HOLD, HOLD, HOLD, HOLD, HOLD, _, _, _, _, _, _, _, _],
    drums: FILL,
  },
};

// 20 bars × 16 sixteenths = 320 steps = 30s at 160 bpm.
const THEME_TURBO = cueTrack(160, VOICES.turbo, TURBO_SETS, [
  { bars: 2, set: 'intro' },
  { bars: 4, set: 'main' },
  { bars: 4, set: 'ride' },
  { bars: 2, set: 'break' },
  { bars: 6, set: 'main', lead: pitch(TURBO_HOOK, 2), arp: TURBO_ARP },
  { bars: 2, set: 'outro' },
]);
const THEME_ONEUP = cueTrack(160, VOICES.oneUp, ONEUP_SETS, [
  { bars: 2, set: 'intro' },
  { bars: 4, set: 'main' },
  { bars: 4, set: 'ride' },
  { bars: 2, set: 'break' },
  { bars: 6, set: 'main', lead: pitch(ONEUP_HOOK, 2), arp: ONEUP_ARP },
  { bars: 2, set: 'outro' },
]);
const THEME_DOUBLE = cueTrack(160, VOICES.double, DOUBLE_SETS, [
  { bars: 2, set: 'intro' },
  { bars: 4, set: 'main' },
  { bars: 4, set: 'ride' },
  { bars: 2, set: 'break' },
  { bars: 6, set: 'main', lead: pitch(DOUBLE_HOOK, 2), arp: DOUBLE_ARP },
  { bars: 2, set: 'outro' },
]);

// --- Track definitions ---
export const TRACKS = {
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

  // Gameplay variations (reused as stage-select previews via STAGES[].musicTrack)
  gameUterus: gameVariant(160, 1, 0),
  gameCanal: gameVariant(168, 1.122, 3),
  gameGauntlet: gameVariant(176, 0.891, 6),
  game: gameVariant(160, 1, 0), // compatibility alias

  // Finite powerup themes (~30s each, played as music cues instead of loops)
  themeTurbo: THEME_TURBO,     // Speed Boost
  themeOneUp: THEME_ONEUP,     // 1-Up
  themeDouble: THEME_DOUBLE,   // x2 Score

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
