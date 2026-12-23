/**
 * Stage-driven enemy spawn director.
 *
 * Phase 0 reproduces the original behavior exactly: a fixed interval per stage
 * and a uniform random pick from that stage's enemy pool. Phase 2/3 extend this
 * with waves, formations and pacing curves.
 */
import {
  ENEMY_TYPES,
  BASE_SPAWN_INTERVAL,
  MIN_SPAWN_INTERVAL,
  SPAWN_INTERVAL_DECREASE,
} from '../config.js';

const DIFFICULTY_INTERVAL_MULT = { easy: 1.25, normal: 1, hard: 0.8 };

export class SpawnDirector {
  constructor(scene, stageConfig, stageIndex = 0, difficulty = 'normal') {
    this.scene = scene;
    this.stage = stageConfig;
    this.stageIndex = stageIndex;
    this.difficulty = difficulty;
    this.timer = 0;

    const rules = stageConfig.spawnRules || {};
    const baseInterval = rules.interval ?? Math.max(
      MIN_SPAWN_INTERVAL,
      BASE_SPAWN_INTERVAL - stageIndex * SPAWN_INTERVAL_DECREASE
    );
    this.interval = Math.max(
      MIN_SPAWN_INTERVAL,
      baseInterval * (DIFFICULTY_INTERVAL_MULT[difficulty] ?? 1)
    );

    this.pool = this.normalizePool(rules.enemyPool);
  }

  /** Accepts either key strings or `{ key, weight }` entries. */
  normalizePool(pool) {
    if (!pool || !pool.length) {
      // Fallback: the original stage-index gating.
      const keys = Object.values(ENEMY_TYPES).map((t) => t.key);
      return keys
        .filter((key, i) => i < 2 || (i === 2 && this.stageIndex >= 1) || (i === 3 && this.stageIndex >= 2))
        .map((key) => ({ key, weight: 1 }));
    }
    return pool.map((entry) => typeof entry === 'string'
      ? { key: entry, weight: 1 }
      : { key: entry.key, weight: entry.weight ?? 1 });
  }

  selectEnemyType() {
    const total = this.pool.reduce((sum, e) => sum + e.weight, 0);
    let roll = Math.random() * total;
    for (const entry of this.pool) {
      roll -= entry.weight;
      if (roll <= 0) return entry.key;
    }
    return this.pool[0].key;
  }

  update(delta, stageComplete = false) {
    this.timer += delta;
    if (this.timer >= this.interval && !stageComplete) {
      this.timer = 0;
      this.scene.spawnEnemy(this.selectEnemyType());
    }
  }
}
