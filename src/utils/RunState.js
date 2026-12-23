/**
 * Transient per-run state, stored in the game registry so it survives scene
 * transitions. Distinct from SaveManager (persistent, localStorage-backed).
 *
 * Scene payloads (`scene.start(key, data)`) still win when present; the run
 * state is the fallback and the place phases 1/4/5 add stars, carried powerups
 * and upgrades.
 */

const RUN_KEY = 'runState';

function defaultRun() {
  return {
    character: 'happy',
    lives: 3,
    score: 0,
    totalTime: 0,
    stage: 0,
    stars: {},      // stage index -> best stars earned this run (Phase 1)
    powerups: {},   // carried buffs (Phase 4)
    upgrades: {},   // persistent weapon upgrades (Phase 4)
    difficulty: 'normal',
  };
}

export function getRunState(scene) {
  let run = scene.registry.get(RUN_KEY);
  if (!run) {
    run = defaultRun();
    scene.registry.set(RUN_KEY, run);
  }
  return run;
}

/** Start a fresh run; called from Title / GameOver / StageSelect. */
export function startRun(scene, data = {}) {
  const save = scene.registry.get('save');
  const run = {
    ...defaultRun(),
    difficulty: save ? save.getSetting('difficulty') : 'normal',
    ...data,
  };
  scene.registry.set(RUN_KEY, run);
  return run;
}

export function patchRunState(scene, patch) {
  const run = getRunState(scene);
  Object.assign(run, patch);
  return run;
}
