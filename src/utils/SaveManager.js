/**
 * Persistence for Happy Sperm: settings, per-stage records, high scores and unlocks.
 * All localStorage access lives here. Falls back to an in-memory store when
 * storage is unavailable (private mode, quota errors, file:// restrictions).
 */

export const STORAGE_KEY = 'happy-sperm-save';
const SCHEMA_VERSION = 1;
const MAX_HIGH_SCORES = 5;

function defaultSave() {
  return {
    version: SCHEMA_VERSION,
    settings: {
      musicVolume: 0.35,      // matches the original MusicPlayer master gain
      sfxVolume: 1,           // multiplier over the per-SFX volumes
      muted: false,
      reducedEffects: false,
      difficulty: 'normal',
    },
    stages: {},               // stage index -> { stars, bestTime, bestScore, clears }
    highScores: [],           // { score, character, stars, date }
    unlocks: { stages: 1, characters: [] },
    stats: { gamesPlayed: 0, wins: 0, totalKills: 0, totalTime: 0 },
  };
}

export class SaveManager {
  constructor() {
    this.available = true;
    this.data = this.load();

    // Keep tabs in sync: another tab's write becomes our in-memory state so we
    // never overwrite fresher stars/settings/high scores with a stale cache.
    try {
      window.addEventListener('storage', (event) => {
        if (event.key !== STORAGE_KEY) return;
        if (!event.newValue) {
          this.data = defaultSave();
          return;
        }
        try {
          this.data = this.migrate(JSON.parse(event.newValue));
        } catch (e) { /* malformed payload from another tab — ignore */ }
      });
    } catch (e) { /* storage events unavailable — single-tab behavior is unaffected */ }
  }

  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultSave();
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return defaultSave();
      return this.migrate(parsed);
    } catch (e) {
      // SecurityError, QuotaExceededError or malformed JSON — keep playing in memory.
      this.available = false;
      return defaultSave();
    }
  }

  /** Merge a stored save over the defaults so older/partial saves stay valid. */
  migrate(parsed) {
    const base = defaultSave();
    return {
      ...base,
      ...parsed,
      version: SCHEMA_VERSION,
      settings: { ...base.settings, ...(parsed.settings || {}) },
      unlocks: { ...base.unlocks, ...(parsed.unlocks || {}) },
      stats: { ...base.stats, ...(parsed.stats || {}) },
      stages: (parsed.stages && typeof parsed.stages === 'object' && !Array.isArray(parsed.stages))
        ? parsed.stages : {},
      highScores: Array.isArray(parsed.highScores)
        ? parsed.highScores.slice(0, MAX_HIGH_SCORES) : [],
    };
  }

  save() {
    if (!this.available) return false;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      return true;
    } catch (e) {
      this.available = false;
      return false;
    }
  }

  // --- Settings ---
  getSettings() { return { ...this.data.settings }; }
  getSetting(key) { return this.data.settings[key]; }

  setSetting(key, value) {
    if (!(key in this.data.settings)) return false;
    this.data.settings[key] = value;
    this.save();
    return true;
  }

  // --- Per-stage records ---
  getStageRecord(index) {
    return this.data.stages[index] || { stars: 0, bestTime: null, bestScore: 0, clears: 0 };
  }

  /** Record a completed stage, keeping the best values. */
  recordStage(index, { stars = 0, time = 0, score = 0 } = {}) {
    const prev = this.getStageRecord(index);
    const next = {
      stars: Math.max(prev.stars, stars),
      bestTime: (prev.bestTime === null || (time > 0 && time < prev.bestTime)) ? time : prev.bestTime,
      bestScore: Math.max(prev.bestScore, score),
      clears: prev.clears + 1,
    };
    this.data.stages[index] = next;
    this.save();
    return next;
  }

  getTotalStars() {
    return Object.values(this.data.stages).reduce((sum, rec) => sum + (rec.stars || 0), 0);
  }

  // --- Unlocks ---
  getUnlockedStages() { return this.data.unlocks.stages; }

  unlockStage(index) {
    if (index > this.data.unlocks.stages) {
      this.data.unlocks.stages = index;
      this.save();
    }
    return this.data.unlocks.stages;
  }

  unlockCharacter(id) {
    if (!this.data.unlocks.characters.includes(id)) {
      this.data.unlocks.characters.push(id);
      this.save();
    }
  }

  // --- High scores ---
  getHighScores() { return [...this.data.highScores]; }

  addHighScore(entry) {
    this.data.highScores.push({
      score: entry.score || 0,
      character: entry.character || 'happy',
      stars: entry.stars || 0,
      date: entry.date || new Date().toISOString().slice(0, 10),
    });
    this.data.highScores.sort((a, b) => b.score - a.score);
    this.data.highScores = this.data.highScores.slice(0, MAX_HIGH_SCORES);
    this.save();
    return this.data.highScores;
  }

  // --- Cumulative stats ---
  addStats(patch) {
    Object.keys(patch).forEach((key) => {
      if (typeof this.data.stats[key] === 'number') this.data.stats[key] += patch[key];
    });
    this.save();
  }

  reset() {
    this.data = defaultSave();
    this.save();
    return this.data;
  }
}
