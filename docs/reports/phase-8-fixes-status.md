# Phase 8 Status — Fixes & Docs (Final Phase)

> Status report for a multi-model handoff. Spec: `../PHASES.md` §12. Live status: `../PROGRESS.md`.
>
> Created: 2026-12-24 · Last updated: 2026-12-24

## Status: NOT STARTED (current)

- Owner: unassigned
- Depends on: Phase 7 (DONE)
- Blocks: nothing — final phase
- Estimated shape: `config.js`, `StageClearScene.js`, `BonusRoundScene.js`, `HudScene.js`,
  `InstructionsScene.js`, `README.md`, `docs/`

## Objective

Fix the remaining baseline bugs, finish config-generated Instructions content, bring the README up
to date, and run final build/package smoke tests.

## Pre-flight

- [ ] `cd /Users/jonathanwheat/Code/phaser/happy-sperm`
- [ ] `git status --short` — record baseline; do not revert pre-existing user work
- [ ] `npm run build` clean at phase start
- [ ] Read all completed phase reports, especially `../reports/phase-7-graphics-status.md`
- [ ] Audio is unmuted; verify no audio regressions after changes

## Work checklist

Remaining bugs from `../PHASES.md` §2 (many already fixed in earlier phases):

- [ ] `StageClearScene.advance()` runs a bonus round whenever `nextStage < STAGES.length`, so the
      bonus round plays before the final stage despite the comment saying it shouldn't. Decide and
      fix (either correct the comment or skip the bonus round before the final stage), keeping
      `StageClearScene` finale (`nextStage === STAGES.length`) handling intact.
- [ ] `BONUS_SCORE_MULTIPLIER` imported into `BonusRoundScene` but unused (an "x2" text is
      hardcoded) — apply it or remove it.
- [ ] `SCORE_ENERGY` duplicates `POWERUP_TYPES.ENERGY.score` — unify.
- [ ] `sfxDive` name/usage mismatch (generated as "dive" but used for rival-sperm chase entrances
      since baseline; Phase 3 chase behavior still uses it) — rename or document.
- [ ] `HudScene` still has legacy inline styles; finish adopting `UiStyle.js` if desired.
- [ ] `InstructionsScene`: enemy and powerup rosters are already config-driven (Phases 3/4);
      verify controls text covers SHIFT specials, OPTIONS/STAGES keys, and current features.
- [ ] Update `README.md` with the final project structure, features, controls, and commands;
      ensure docs links (`docs/PROGRESS.md`, `docs/PHASES.md`, `docs/reports/`) are accurate.
- [ ] Final `npm run build` + `npm run package` smoke test (package creates a versioned zip).

## Acceptance criteria

- [ ] `npm run build` succeeds; `npm run package` produces a valid zip
- [ ] Full playthrough smoke test: title → stage → clear → bonus → boss → finale → victory,
      plus lose path and restart; zero console errors
- [ ] No regressions in audio (unmuted), touch controls, persistence, star ratings, or
      reduced-effects behavior
- [ ] README and docs consistent with the shipped code
- [ ] `../PROGRESS.md` updated, this report's boxes ticked, phase marked `DONE (verified)`

## Risks / watch-outs

- The bonus-round-before-final-stage change affects stage flow timing; verify `StageClearScene`
      finale path and `BonusRoundScene.endBonusRound()` handoff afterwards.
- `npm run package` writes `happy-sperm-<version>.zip` in the repo root — it's a build artifact;
      check `.gitignore` before committing.
- Don't revert user changes; the tree has many uncommitted phase changes from Phases 0–7.
- Phase 6 audio is live now; smoke tests should confirm music/SFX still play.

## Deviations from `PHASES.md`

None yet.

## Handoff notes for the next model

- Read `../PROGRESS.md` → `../PHASES.md` §12/§13 → all completed phase reports → this file.
- This is the last phase. On finishing, mark everything `DONE (verified)` in `../PROGRESS.md` and
  note that the roadmap is complete, including the five open product decisions from
  `../PHASES.md` §14 (defaults proposed; record any resolutions in the Decisions log).
