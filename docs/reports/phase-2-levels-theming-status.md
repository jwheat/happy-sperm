# Phase 2 Status — More Levels & Visual Theming

> Status report for a multi-model handoff. Spec: `../PHASES.md` §6. Live status: `../PROGRESS.md`.
>
> Created: 2026-12-23 · Last updated: 2026-12-23

## Status: DONE (verified)

- Owner: build-mode session (2026-12-23)
- Depends on: Phase 1 (DONE, verified)
- Blocks: Phases 3, 4, 5, 7
- Delivered: `config.js`, `TextureGenerator.js`, `StageTheme.js`, `GameScene.js`, `HudScene.js`,
  `StageSelectScene.js`, `InstructionsScene.js`, `SpawnDirector.js`, `SaveManager.js`,
  `AudioManager.js` (mute-sync only), `README.md`

## Objective

Expand 4 → 9 distinct stages with their own palettes, background tiles, parallax layers, wall
styles, hazard mixes, enemy pools, lengths/par times and star criteria. Fully wire stage intros and
stage select; keep the difficulty curve sane. **No sound/music content was changed** (deferred to
Phase 6, at the user's request the game is muted meanwhile).

## Pre-flight

- [x] `cd /Users/jonathanwheat/Code/phaser/happy-sperm`
- [x] `git status --short` recorded
- [x] `npm run build` clean at phase start
- [x] Read `../reports/phase-0-architecture-status.md` and `../reports/phase-1-star-ratings-status.md`

## Work checklist

- [x] `STAGES` expanded to 9: The Uterus, The Narrows, Cervical Canal, Antibody Alley,
      Cilia Rapids, Fallopian Tube, The Gauntlet, Ovarian Approach, The Egg (finale stays last)
- [x] Per-stage `scrollSpeed`, `spawnRules`, `hazards`, `parTime`, `starCriteria`, `theme`,
      `backgroundTile`, `musicTrack`, `boss`; distinct `color`/`bgColor` palettes
- [x] `TextureGenerator.generateStageBackgroundTiles()`: 9 `bgTile_<theme>` 64x64 tiles
      (bubbles / striations / speckles variants) plus a transparent `motes` parallax tile
- [x] `StageTheme.createParallax()`: 3 tinted `motes` tileSprites at 0.18/0.42/0.70 of
      `effectiveScrollSpeed`, reduced to 1 layer when `reducedEffects` is on
- [x] `GameScene.drawTubeWalls()`: layered membrane shading, inner edge glow, scrolling organic
      bumps and animated cilia along both edges (config palette driven)
- [x] `HudScene.showStageIntro()`: animated slide-in card with stage number/name, best stars/time
      and par time
- [x] `StageSelectScene`: paginated (5 rows/page, 2 pages), LEFT/RIGHT or arrow buttons to change
      page, continuous UP/DOWN selection across pages, star + best/par time on each row
- [x] `SpawnDirector`: weighted enemy pools, `waveChance`/`waveSize`/`breather`/`formation`,
      `formationPositions()` with `line`/`vee`/`column`; `GameScene.spawnEnemy()` accepts
      `xOverride`/`yOverride` for formation slots
- [x] `InstructionsScene` goal line now uses `${STAGES.length}` (9 stages)
- [x] Difficulty curve validated: scroll 120→190 monotonic, spawn interval 1200→800 monotonic
      decreasing, debris 8000→5400 monotonic decreasing, `parTime === starCriteria.parTime`,
      all 9 background tile keys unique, `maxScroll 190`, `minInterval 800`

## Acceptance criteria

- [x] `npm run build` succeeds (only the pre-existing Phaser chunk-size warning)
- [x] Browser playthroughs of stage 0 clear → bonus round → stage 1, stage 4 (Cilia Rapids),
      stage 8 finale → summary → victory; zero console errors in every flow
- [x] Distinct visuals per stage (verified via screenshot: cyan striated Cilia Rapids, purple
      Cervical Canal), parallax layers present (3 normal / 1 reduced-effects)
- [x] Stage select usable for all 9 stages (`PAGE 1/2` 5 rows, `PAGE 2/2` 4 rows); star ratings
      and saves still correct (`TOTAL STARS ★ 6/27`)
- [x] Bonus-round / stage-clear / finale flows unaffected
- [x] No regressions in mobile touch controls / audio suspend on tab blur (`TouchControls.js` and
      `main.js` untouched)
- [x] `../PROGRESS.md` updated, this report's boxes ticked, phase marked `DONE (verified)`

## Verification notes

Used `window.__game` to script transitions and inspect scenes. Key results:

| Check | Result |
|---|---|
| Generated tiles | all 9 `bgTile_<theme>` + `motes` exist in the texture cache |
| Stage 4 config | `Cilia Rapids`, scroll 158, interval 1000, 4 weighted pool entries, both hazards, star criteria 32/64/par 110 |
| Forced wave | 3 `rivalSperm` in a `vee` formation, `waveCount: 1`, breather timer negative (~-584ms) |
| Stage-select pages | `PAGE 1/2` 35 objects (5 rows), `PAGE 2/2` shows stages 6–9 |
| Reduced effects | `stageTheme.parallax.length === 1` |
| Instructions | `Survive all 9 stages and reach the egg!` |
| Finale | `onReachEgg()` → `StageClearScene` (`finale: true`, `nextStage: 9`) → `GameOverScene` win |
| Mute (user request) | `settings.muted = true`, `sound.mute = true`, `musicBus.gain = 0` throughout |

Note: `bg.texture.key` returns an internal UUID-like key for generated canvas tileSprites, but
`textures.get('bgTile_uterus').key === 'bgTile_uterus'` and themed visuals render correctly — not
a bug.

`npm run build` regenerates `dist/` (tracked); current bundle `dist/assets/index-M3zy6VA_.js`.

## Deviations from `PHASES.md`

1. **9 stages**, using the full suggested name list from `../PHASES.md` §6; `The Egg` remains the
   final stage so the `spawnEgg()` / finale flow still works.
2. **Music variations deferred to Phase 6** (Sound overhaul) to avoid duplicating work; all stages
   still use `musicTrack: 'game'`. `musicTrack` is already a per-stage field ready for Phase 6.
3. **Audio muted** at the user's request: set `SaveManager.settings.muted = true` via
   `AudioManager.setMute(true)`. Added `STORAGE_KEY` export + an `AudioManager` `storage` listener
   so mute/volume changes apply to all open tabs instantly. No SFX or music content changed.
4. **Star criteria retuned** per stage (kills2/kills3/parTime scale with length and spawn rate)
   since Phase 1's values were tuned for the original 4 stages.
5. `StageSelectScene` was rewritten with a container-based paginated layout rather than adding
   a scroll container; `PAGE_SIZE = 5`, `ROW_START = 160` (moved down to avoid the header).

## Handoff notes for the next model

- Read `../PROGRESS.md` → `../PHASES.md` §7/§13 → completed phase reports → this file →
  `../reports/phase-3-enemies-status.md`.
- Phase 3 (`Enemies`) is current; Phase 4 (`Powerups`) is also unblocked now.
- **Audio is muted** — do not treat silence as broken audio. Phase 6 owns unmuting and the sound
  overhaul. To hear the game now: OPTIONS (`O` on title) → toggle MUTE.
- APIs to build on: `SpawnDirector.spawnWave()`/`formationPositions()`/`rules`, weighted
  `enemyPool`, `ENEMY_TYPES` behavior fields (already present from Phase 0, still inert),
  `Fx`, `StageTheme.palette`, `stage.backgroundTile`, `stage.hazards`.
- `InstructionsScene` still lists enemies/powerups manually — Phase 3 should update its enemy list
  when adding types (full config-generation is Phase 8).
- Five open product decisions in `../PHASES.md` §14 (defaults proposed).
