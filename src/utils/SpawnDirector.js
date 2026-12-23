/**
 * Stage-driven enemy spawn director (Phase 2).
 *
 * Reads `stage.spawnRules` for pacing, weighted enemy pools, wave chance/size,
 * formation style and a breather pause after a wave. Phase 3 will add
 * behavior-specific spawning on top of this.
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
    this.waveCount = 0;

    const rules = stageConfig.spawnRules || {};
    const baseInterval = rules.interval ?? Math.max(
      MIN_SPAWN_INTERVAL,
      BASE_SPAWN_INTERVAL - stageIndex * SPAWN_INTERVAL_DECREASE
    );
    this.interval = Math.max(
      MIN_SPAWN_INTERVAL,
      baseInterval * (DIFFICULTY_INTERVAL_MULT[difficulty] ?? 1)
    );
    this.rules = rules;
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
      this.spawnWave();
    }
  }

  /** A single enemy, a special, or a formation followed by a short breather. */
  spawnWave() {
    // Spy Hunter-style specials: civilians and weapon pods appear occasionally.
    const specials = this.rules.specialPool || [];
    if (specials.length && Math.random() < (this.rules.specialChance ?? 0)) {
      this.scene.spawnEnemy(Phaser.Utils.Array.GetRandom(specials));
      return;
    }

    const chance = this.rules.waveChance ?? 0;
    if (Math.random() >= chance) {
      this.scene.spawnEnemy(this.selectEnemyType());
      return;
    }

    const [min, max] = this.rules.waveSize || [2, 3];
    const count = Phaser.Math.Between(min, max);
    const type = this.selectEnemyType(); // one type per formation for readability
    // Swarm enemies always arrive in a vee, regardless of the stage's default.
    const cfg = Object.values(ENEMY_TYPES).find((t) => t.key === type);
    const formation = cfg && cfg.movement === 'formation'
      ? 'vee' : (this.rules.formation || 'line');
    const positions = this.formationPositions(count, formation);

    positions.forEach(({ x, y }) => this.scene.spawnEnemy(type, x, y));
    this.waveCount++;

    // Breather: delay the next spawn so waves feel like beats, not a flood.
    this.timer = -(this.rules.breather ?? 600);
  }

  /** Compute formation slots inside the current tube bounds. */
  formationPositions(count, formation) {
    const pad = 40;
    const left = (this.scene.currentTubeLeft ?? 40) + pad;
    const right = (this.scene.currentTubeRight ?? 440) - pad;
    const width = Math.max(60, right - left);
    const center = (left + right) / 2;
    const slots = [];

    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      if (formation === 'column') {
        slots.push({ x: center, y: -40 - i * 55 });
      } else if (formation === 'vee') {
        const offset = t - 0.5;
        slots.push({ x: center + offset * width, y: -40 - Math.abs(offset) * 70 });
      } else {
        // line
        slots.push({ x: left + t * width, y: -40 });
      }
    }
    return slots;
  }
}
