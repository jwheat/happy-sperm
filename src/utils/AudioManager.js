/**
 * Central audio control: music bus, SFX bus, settings and SFX playback.
 *
 * The chiptune synth (MusicPlayer) is raw Web Audio, so it gets its own gain node
 * (`musicBus`). Phaser-managed SFX go through Phaser's master volume node, which
 * `this.sound.volume` controls. Keeping them separate allows independent volume
 * and mute without changing per-SFX mix levels.
 */
import { MusicPlayer } from './MusicPlayer.js';
import { STORAGE_KEY } from './SaveManager.js';

const MIN_SFX_GAP = 30; // ms — stops overlapping events from piling up voices

function clamp01(v) {
  return Math.max(0, Math.min(1, Number(v) || 0));
}

export class AudioManager {
  constructor(scene) {
    this.scene = scene;
    this.sound = scene.sound;             // Phaser WebAudioSoundManager (global)
    this.audioCache = scene.cache.audio;  // global audio cache
    this.save = scene.registry.get('save');
    this.ctx = this.sound.context || null;

    this.lastPlayed = Object.create(null);
    this.duckKeys = new Set([             // big sounds briefly duck the music
      'sfxExplosion', 'sfxBossDeath', 'sfxBossFire', 'sfxFanfare', 'sfxOneUp',
    ]);
    this.duckTimer = null;

    // Music bus
    this.musicBus = null;
    if (this.ctx) {
      this.musicBus = this.ctx.createGain();
      this.musicBus.connect(this.ctx.destination);
    }

    this.music = new MusicPlayer();
    if (this.ctx) this.music.init(this.ctx, this.musicBus);

    this.applySettings();

    // Another tab changed the save (e.g. Options screen) — re-apply both buses
    // so a mute/volume change takes effect everywhere without a reload.
    try {
      window.addEventListener('storage', (event) => {
        if (event.key === STORAGE_KEY || event.key === null) this.applySettings();
      });
    } catch (e) { /* storage events unavailable — ignore */ }
  }

  getSettings() {
    return this.save ? this.save.getSettings()
      : { musicVolume: 0.35, sfxVolume: 1, muted: false };
  }

  /** Push persisted settings into both buses. Called on boot and after changes. */
  applySettings() {
    const s = this.getSettings();
    if (this.sound) {
      this.sound.volume = clamp01(s.sfxVolume);
      this.sound.mute = !!s.muted;
    }
    if (this.musicBus) {
      const target = s.muted ? 0 : clamp01(s.musicVolume);
      this.musicBus.gain.setValueAtTime(target, this.ctx.currentTime);
    }
  }

  setMusicVolume(v) {
    const value = clamp01(v);
    if (this.save) this.save.setSetting('musicVolume', value);
    if (this.musicBus && !this.getSettings().muted) {
      this.musicBus.gain.setValueAtTime(value, this.ctx.currentTime);
    }
  }

  setSfxVolume(v) {
    const value = clamp01(v);
    if (this.save) this.save.setSetting('sfxVolume', value);
    if (this.sound) this.sound.volume = value;
  }

  setMute(muted) {
    if (this.save) this.save.setSetting('muted', !!muted);
    this.applySettings();
  }

  /** Dynamic music layers (0 normal, 1 extra hats, 2 extra hats + arp). */
  setMusicIntensity(level) {
    if (this.music) this.music.setIntensity(level);
  }

  /**
   * Play a generated SFX with throttling. Replaces the old
   * `cache.audio.exists(key)` + `sound.play(key, opts)` pattern.
   */
  playSfx(key, opts = {}) {
    if (!this.audioCache.exists(key)) return null;
    const now = Date.now();
    if (now - (this.lastPlayed[key] || -Infinity) < MIN_SFX_GAP) return null;
    this.lastPlayed[key] = now;
    if (this.duckKeys.has(key)) this.duck();
    return this.sound.play(key, opts);
  }

  /** Default track switching (identical to the original MusicPlayer.play call). */
  playMusic(track) {
    if (this.music) this.music.play(track);
  }

  stopMusic() {
    if (this.music) this.music.stop();
  }

  /** Fade out, switch track, fade back in. Opt-in (Phase 6+ transitions). */
  crossfadeTo(track, duration = 400) {
    if (!this.musicBus || !this.music) { this.playMusic(track); return; }
    const now = this.ctx.currentTime;
    const half = duration / 2000;
    const target = this.getSettings().muted ? 0 : clamp01(this.getSettings().musicVolume);

    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setValueAtTime(this.musicBus.gain.value, now);
    this.musicBus.gain.linearRampToValueAtTime(0, now + half);

    window.setTimeout(() => {
      this.music.play(track);
      const t = this.ctx.currentTime;
      this.musicBus.gain.setValueAtTime(0, t);
      this.musicBus.gain.linearRampToValueAtTime(target, t + half);
    }, duration / 2);
  }

  /** Briefly lower music under an important SFX. */
  duck(duration = 180, amount = 0.5) {
    if (!this.musicBus || this.getSettings().muted) return;
    const base = clamp01(this.getSettings().musicVolume);
    const now = this.ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setValueAtTime(base * amount, now);
    if (this.duckTimer) window.clearTimeout(this.duckTimer);
    this.duckTimer = window.setTimeout(() => {
      this.musicBus.gain.setValueAtTime(base, this.ctx.currentTime);
    }, duration);
  }
}
