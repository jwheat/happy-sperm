# Phase 1 Status — Star Ratings & Meta Progression

> Status report for a multi-model handoff. Spec: `../PHASES.md` §5. Live status: `../PROGRESS.md`.
>
> Created: 2026-12-23 · Last updated: 2026-12-23

## Status: NOT STARTED (current)

- Owner: unassigned
- Depends on: Phase 0 (DONE, verified)
- Blocks: Phases 2–5 (stage count, level select, rewards)
- Estimated shape: new `src/utils/Rating.js`; changes to `StageClearScene.js`, `GameScene.js`,
  `HudScene.js`, `GameOverScene.js`, `TitleScene.js`, `StageSelectScene.js`, `config.js`

## Objective

Turn the existing kill-count-only star display into a meaningful, persisted, multi-criteria rating
system: clear time vs par, kills, no-hit/accuracy, energy collected, powerups used. Persist best
stars/times, show them across title / stage intro / stage select / win summary, and let stars unlock
rewards without gating progression.

## Pre-flight

- [ ] `cd /Users/jonathanwheat/Code/phaser/happy-sperm`
- [ ] `git status --short` — record baseline; do not revert pre-existing user work
- [ ] `npm run build` clean at phase start
- [ ] Read `../reports/phase-0-architecture-status.md` for the foundation APIs

## Work checklist

- [ ] `src/utils/Rating.js`: compute 1–3 stars from stage `starCriteria` (Phase 0 already supplies
      `kills2`, `kills3`, `parTime`) plus no-hit/accuracy/energy/powerups; "1 star = clear" stays
- [ ] `StageClearScene`: animated star-by-star reveal with escalating chime SFX + `Fx.starBurst()`;
      show "next star needs X"; record via `SaveManager.recordStage()` and `RunState.stars`
- [ ] Rate the final/boss stage too (insert a clear summary before the egg/victory); show total stars
      on the win screen (`SaveManager.getTotalStars()`, `RunState.stars`)
- [ ] Surface best stars/times on title, stage intro card, and StageSelect
- [ ] Star rewards (recommended default: extra life at 3★, bonus-round entry, cosmetic
      skins/characters) — do **not** gate level progression on stars
- [ ] `HudScene`: progress indicator toward the next star during play
- [ ] `SaveManager.addHighScore()` + local high-score table (top 5 with character, date, stars)
- [ ] Extend `stageStats` in `GameScene` with criteria-relevant counters (accuracy, energy, hits taken)

## Acceptance criteria

- [ ] `npm run build` succeeds
- [ ] Manual playthrough of a stage clear, final-stage/boss summary, and win screen
- [ ] Stars visible and correct across stages, persisted across reload (`localStorage`)
- [ ] No progression gating; bonus-round/final-stage flows unaffected
- [ ] No regressions in mobile touch controls / audio suspend on tab blur
- [ ] `../PROGRESS.md` updated, this report's boxes ticked, phase marked `DONE (verified)`

## Risks / watch-outs

- `StageClearScene` currently receives `stats` via `GameScene.completeStage()`; new counters must be
  added there and in `GameScene.init()`'s `stageStats`.
- The final stage never enters `StageClearScene` today (`GameScene.spawnEgg()` → `onReachEgg()` →
  `GameOverScene`). Decide where its rating summary goes without breaking the fertilization flow.
- `StageSelectScene` has ~7 rows of vertical space (see `../PHASES.md` §6); Phase 2 will expand it.
- SFX chimes don't exist yet in `SoundGenerator` (Phase 6); reuse existing generated sounds or add a
  minimal one via `AudioManager`.
- `SaveManager.recordStage()` already keeps best stars/time/score and `getTotalStars()` exists.

## Deviations from `PHASES.md`

None yet.

## Handoff notes for the next model

- Read `../PROGRESS.md` → `../PHASES.md` §5/§13 → `../reports/phase-0-architecture-status.md` →
  this file.
- Five open product decisions in `../PHASES.md` §14 (defaults proposed); record any decision made in
  the `../PROGRESS.md` Decisions log.
- On finishing, set Phase 2 (`More levels & visual theming`) as current and create its status report
  from `../reports/_status-report-template.md`.
