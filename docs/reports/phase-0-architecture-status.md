# Phase 0 Status — Architecture Foundation

> Status report for a multi-model handoff. Spec: `../PHASES.md` §4. Live status: `../PROGRESS.md`.
>
> Created: 2026-12-23 · Last updated: 2026-12-23

## Status: DONE (verified)

Build mode enabled. Docs relocated into the repo's `docs/` directory; the baseline user work was
committed (`3b9bc0b`), so the tree was clean at phase start.

- Owner: build-mode session (2026-12-23)
- Depends on: nothing (foundation phase)
- Blocks: Phases 1–8
- Delivered: 9 new files + refactors to `config.js`, `main.js`, `BootScene.js`, `GameScene.js`,
  `StageClearScene.js`, `BonusRoundScene.js`, `TitleScene.js`, `GameOverScene.js`, `Player.js`,
  `Enemy.js`, `MusicPlayer.js`, `SoundGenerator.js`, `README.md`

## Objective

Introduce shared infrastructure (persistence, audio bus, FX helpers, stage theming, spawn director,
run state, config schema, options/level-select scenes) **without changing gameplay behavior**.

## Pre-flight

- [x] `cd /Users/jonathanwheat/Code/phaser/happy-sperm`
- [x] `git status --short` recorded (clean tree except `docs/`; user work committed as `3b9bc0b`)
- [x] `npm run dev` baseline checked
- [x] `npm run build` baseline clean

## Work checklist

### 1. `src/utils/SaveManager.js` (new)
- [x] localStorage wrapper with versioned schema + in-memory fallback when storage is unavailable
- [x] Settings, per-stage records, high scores, unlocks, cumulative stats
- [x] `load()` / `save()` / getters/setters; no direct `localStorage` calls anywhere else
- [x] Corrupt/older JSON handled without throwing during boot

### 2. `src/utils/AudioManager.js` (new)
- [x] Music gain bus (own Web Audio node) + SFX bus (Phaser master volume node)
- [x] `playSfx(key, opts)` with 30ms per-key voice throttling, ducking API, `crossfadeTo()`
- [x] `setMusicVolume`, `setSfxVolume`, `setMute`, `applySettings`, `playMusic`, `stopMusic`
- [x] Instantiated in `BootScene`, stored in registry; `registry.get('music')` kept for compatibility
- [x] Replaced all ~20 `cache.audio.exists()` / `sound.play()` call sites across scenes and entities
- [x] `MusicPlayer.init(ctx, destination)` accepts a bus; `masterGain` stays at 1 when a bus is supplied

### 3. `src/utils/Fx.js` (new)
- [x] `floatingText`, `damageNumber`, `shockwave`, `burst`, `starBurst`, `flash`, `shake`, `hitStop`
- [x] No call sites yet (later phases consume it); shockwave uses a scale tween so it renders correctly

### 4. `src/utils/StageTheme.js` (new)
- [x] Palette (`wall`, `background` from `bgColor`, `glow`), `createBackground()`,
      `createParallax()`, `update()`, `destroy()`, `wallColor` getter
- [x] Phase 0 default reproduces the current `bgTile` look; called from `GameScene.create()`
- [x] `GameScene.drawTubeWalls()` now uses `stageTheme.wallColor` (identical value)

### 5. `src/utils/SpawnDirector.js` (new)
- [x] Stage-driven interval + weighted `enemyPool` (`{key, weight}` or string entries)
- [x] `selectEnemyType()`, `update(delta, stageComplete)`; fallback reproduces legacy stage gating
- [x] Replaces `GameScene.spawnEnemy()`'s random single spawn and hardcoded stage-index availability
- [x] Difficulty setting (`easy`/`normal`/`hard`) scales the spawn interval opt-in; default is unchanged

### 6. `src/scenes/OptionsScene.js` (new)
- [x] Music/SFX volume sliders, mute, reduced effects, difficulty, reset save
- [x] Reachable from `TitleScene` via `OPTIONS (O)` link / `O` key; keyboard + pointer/touch
- [x] Registered in `main.js`; settings pushed through `AudioManager.applySettings()`

### 7. `src/scenes/StageSelectScene.js` (new)
- [x] Level map with stars/best times, locked stages, replay any unlocked stage
- [x] Reachable from `TitleScene` via `STAGES (S)` link / `S` key; keyboard + pointer/touch
- [x] Registered in `main.js`; uses `SaveManager.getUnlockedStages()` / `getStageRecord()`

### 8. `src/config.js` refactor
- [x] Data-driven stage schema with `parTime`, `theme`, `backgroundTile`, `musicTrack`, `boss`,
      `scrollSpeed`, `spawnRules`, `hazards`, `starCriteria`
- [x] All 4 existing stages mapped; numeric tuning verified identical to baseline
      (scroll 120/130/140/150; spawn 1200/1150/1100/1050; debris 8000/7500/7000/6500)
- [x] `DEBRIS_SPAWN_*` constants moved above `STAGES` (avoids TDZ error)
- [x] `ENEMY_TYPES` extended with `movement`, `attack`, `onDeath`, `armor`, `telegraph`, `weight`,
      `minStage`; legacy flags retained
- [x] `POWERUP_TYPES` extended with `category`, `label`, `color`, `icon`
- [x] `StageClearScene.calculateStars()` now reads `starCriteria` from stage config
- [x] `GameScene.spawnPowerupDrop()` now derives drop textures from `POWERUP_TYPES`

### 9. Run state
- [x] `src/utils/RunState.js` (new) — `getRunState`, `startRun`, `patchRunState` in registry
- [x] Wired into `GameScene.init`, `addScore`, `playerHit`, `completeStage`, `onReachEgg`,
      `StageClearScene.advance`, `BonusRoundScene.endBonusRound`, `TitleScene.startGame`,
      `StageSelectScene.launch`, `GameOverScene.handleEnter`
- [x] `completeStage()` calls `save.unlockStage(nextStage)` so StageSelect unlocks work
- [x] Kept all existing `scene.start(key, data)` payloads as the authoritative input

### 10. Cleanups
- [x] Removed dead broken `createSound()` from `SoundGenerator.js`
- [x] `main.js` registers the new scenes; `visibilitychange` audio suspend/resume unchanged
- [x] `MusicPlayer` scheduler untouched (Phase 6)
- [x] `TouchControls.js` untouched
- [x] `README.md` project structure/features updated; added a Development / Multi-Model Handoff section

## Acceptance criteria

- [x] `npm run build` succeeds (only the pre-existing Phaser chunk-size warning)
- [x] Full flow smoke-tested in the browser: Title → Options → Stage Select → GameScene →
      StageClear → BonusRound → GameScene(stage 1); win path (egg → victory → restart) and
      lose path (game over) both exercised; no console errors or warnings at any step
- [x] Settings survive a page reload (`musicVolume` persisted at 0.75 and applied to the music bus);
      storage-disabled fallback verified in Node (in-memory, `available === false`, no crash)
- [x] No `localStorage` calls outside `SaveManager.js`; no direct `sound.play()` outside
      `AudioManager.js` (verified by grep)
- [x] `STAGES`, `ENEMY_TYPES`, `POWERUP_TYPES` are the single source of truth; no stage-index
      arithmetic left for difficulty in `GameScene` (verified by grep)
- [x] `InstructionsScene` and `HudScene` work with extended config shapes (rendered in browser)
- [x] Mobile touch controls still work (`TouchControls.js` unchanged; reviewed by code inspection —
      not exercised on a physical touch device)
- [x] Pre-existing uncommitted files remained untouched (tree was clean at phase start)
- [x] `../PROGRESS.md` updated, this report's boxes ticked, phase marked `DONE (verified)`

## Verification notes

The dev-only `window.__game` handle in `main.js` (stripped from production builds) was used to
script scene transitions and force stage completion, avoiding a ~6 minute manual playthrough.
Checks performed: stage 0/1/3 config values, spawn pools, hazard lists, star calculation (1★ and
3★), unlock count, run-state propagation, bonus round handoff, win/lose flows, character and lives
preserved across restart, config-driven powerup drop keys, and `InstructionsScene` rendering.

Note: `npm run build` regenerates `dist/` (tracked in this repo); the current bundle is
`dist/assets/index-BwF8F17V.js` with `dist/index.html` pointing at it.

## Deviations from `PHASES.md`

1. **Added `src/utils/RunState.js`** (8th new file) — cleaner than embedding transient run state in
   `SaveManager` (which is persistent).
2. **Added dev-only `window.__game`** in `main.js` behind `import.meta.env.DEV` for scripted
   verification; Vite eliminates it from production builds. Useful for later phases' smoke tests.
3. **Difficulty setting is live in Phase 0** (opt-in spawn-interval multiplier in `SpawnDirector`,
   default `normal` = 1.0), so the Options control isn't inert.
4. **`GameOverScene` restart bug fixed early** (part of run-state wiring): restart now preserves the
   chosen character and its configured lives instead of resetting to `happy`/`PLAYER_LIVES`.
5. **`spawnPowerupDrop()` made config-driven** ahead of Phase 4 to satisfy the single-source-of-truth
   criterion; produces exactly the same four texture keys as before.
6. Phase 0 did not add new sounds or rewrite `MusicPlayer`'s scheduler — deliberately left to Phase 6.

## Handoff notes for the next model

- Read `../PROGRESS.md` → `../PHASES.md` §2/§4/§13 → this file.
- Phase 1 (`Star ratings & meta progression`) is now the current phase; its report is
  `../reports/phase-1-star-ratings-status.md`.
- Foundation APIs to build on: `SaveManager.recordStage/getTotalStars/addHighScore`,
  `Rating` (to be created in Phase 1), `AudioManager.playSfx/crossfadeTo`, `Fx.starBurst`,
  `RunState.stars`, `stage.starCriteria`, `stage.parTime`.
- Watch-out carried into Phase 2: `StageSelectScene` needs pagination/scrolling once `STAGES`
  grows beyond ~7 entries (see `../PHASES.md` §6).
