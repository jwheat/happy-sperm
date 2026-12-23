# Phase 2 Status — More Levels & Visual Theming

> Status report for a multi-model handoff. Spec: `../PHASES.md` §6. Live status: `../PROGRESS.md`.
>
> Created: 2026-12-23 · Last updated: 2026-12-23

## Status: NOT STARTED (current)

- Owner: unassigned
- Depends on: Phase 1 (DONE, verified)
- Blocks: Phases 3, 4, 5, 7
- Estimated shape: `config.js` (8–10 stages), `TextureGenerator.js` (per-stage tiles),
  `StageTheme.js`, `GameScene.js` (intro card), `StageSelectScene.js` (pagination),
  `InstructionsScene.js`, `MusicPlayer.js` track variations (or defer to Phase 6)

## Objective

Expand the game from 4 to 8–10 distinct stages with their own palettes, background tiles, parallax
layers, wall styles, hazard mixes, enemy pools, lengths/par times, star criteria and music
variations. Fully wire stage intros and stage select; keep the difficulty curve sane.

## Pre-flight

- [ ] `cd /Users/jonathanwheat/Code/phaser/happy-sperm`
- [ ] `git status --short` — record baseline; do not revert pre-existing user work
- [ ] `npm run build` clean at phase start
- [ ] Read `../reports/phase-0-architecture-status.md` and `../reports/phase-1-star-ratings-status.md`

## Work checklist

- [ ] Expand `STAGES` to 8–10 entries (suggested: The Uterus → The Narrows → Cervical Canal →
      Antibody Alley → Cilia Rapids → Fallopian Tube → The Gauntlet → Ovarian Approach →
      The Egg (boss)); set per-stage `scrollSpeed`, `spawnRules`, `hazards`, `parTime`,
      `starCriteria`, `theme`, `backgroundTile`, `musicTrack`, `boss`
- [ ] Generate distinct procedural background tiles in `TextureGenerator.js` from each stage's
      palette (use `bgColor`, currently only exposed via `StageTheme.palette`)
- [ ] `StageTheme.js`: 2–3 parallax layers per stage scrolling at fractions of
      `effectiveScrollSpeed`; organic membrane walls with cilia animation / scrolling texture
- [ ] Animated stage intro card (name, number, par time, best stars) — `HudScene.showStageIntro()`
      is a starting point
- [ ] `StageSelectScene`: **pagination / scrolling / compact grid** so 8–10 stages fit in 720px
      (current 78px rows starting at y=140 only fit ~7)
- [ ] `SpawnDirector`: weighted waves, formations, breather beats, pacing curves
- [ ] Keep `InstructionsScene` stage count accurate (full config-generated content is Phase 8)
- [ ] Difficulty curve validated — no unbounded linear scaling

## Acceptance criteria

- [ ] `npm run build` succeeds
- [ ] Manual playthrough of every new stage (scripted transitions via `window.__game` are fine)
- [ ] Distinct visuals per stage, parallax scroll tied to `effectiveScrollSpeed`
- [ ] Stage select usable for all stages; star ratings and saves still correct
- [ ] Bonus-round / stage-clear / finale flows unaffected
- [ ] No regressions in mobile touch controls / audio suspend on tab blur
- [ ] `../PROGRESS.md` updated, this report's boxes ticked, phase marked `DONE (verified)`

## Risks / watch-outs

- `StageSelectScene` layout is the hard constraint (see above); decide pagination early.
- `GameScene.completeStage()` / `onReachEgg()` use `STAGES.length` for the finale summary; verify
  the new final stage index still routes correctly.
- `RATING` thresholds and `starCriteria.kills2/kills3` should scale with stage length/spawn rate;
  Phase 1's thresholds are tuned for the original 4 stages.
- `InstructionsScene` hardcodes "Survive all 4 stages" — must be updated when the count changes.
- `StageTheme.createBackground()` falls back to `bgTile`; new tiles must be generated in
  `BootScene` before `GameScene.create()` runs.
- Music variations may be deferred to Phase 6 (Sound overhaul) to avoid duplicated work; note any
  such deferral in Deviations below.

## Deviations from `PHASES.md`

None yet.

## Handoff notes for the next model

- Read `../PROGRESS.md` → `../PHASES.md` §6/§13 → the two completed phase reports → this file.
- Five open product decisions in `../PHASES.md` §14 (defaults proposed); record any decision made
  in the `../PROGRESS.md` Decisions log.
- On finishing, set Phases 3 and 4 as available next and create their status reports from
  `../reports/_status-report-template.md`.
