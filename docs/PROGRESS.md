# Happy Sperm — Progress

> **Live status dashboard for a multi-model setup.** Any model starting work should read this file
> first, then the current phase's report in `reports/`, then `PHASES.md` for the full spec.
>
> Last updated: 2026-12-23

## Overall status

**PHASES 0–1 COMPLETE — foundation and star ratings implemented and verified.**

- Docs relocated from `/Users/jonathanwheat/.opencode/plan` into this repo's `docs/` so every model
  working in the repo can see them (relative links between docs are unchanged).
- Phase 0 delivered: `SaveManager`, `AudioManager`, `RunState`, `Fx`, `StageTheme`, `SpawnDirector`,
  `OptionsScene`, `StageSelectScene`, data-driven stage schema, run-state wiring, and full
  audio/persistence call-site migration. Details: `reports/phase-0-architecture-status.md`.
- Phase 1 delivered: `Rating.js` points-based multi-criteria stars, persisted best stars/times,
  animated star reveal with chimes/particles, live HUD star progress, stage intro card, final-stage
  rating summary, top-5 high-score table, career stars on title/stage select, 3★ extra-life reward,
  and `SaveManager` multi-tab sync. Details: `reports/phase-1-star-ratings-status.md`.
- Current phase: **Phase 2 — More levels & visual theming**
- Next action: execute Phase 2 from `PHASES.md` §6 and `reports/phase-2-levels-theming-status.md`.
- Blocker: none.

## Phase table

| Phase | Name | Status | Depends on | Report |
|---|---|---|---|---|
| 0 | Architecture foundation | **DONE (verified)** | — | `reports/phase-0-architecture-status.md` |
| 1 | Star ratings & meta progression | **DONE (verified)** | 0 | `reports/phase-1-star-ratings-status.md` |
| 2 | More levels & visual theming | **NOT STARTED** (current) | 1 | `reports/phase-2-levels-theming-status.md` |
| 3 | Enemies | NOT STARTED | 2 | create when started |
| 4 | Powerups | NOT STARTED | 2 | create when started |
| 5 | Boss & fertilization finale | NOT STARTED | 3, 4 | create when started |
| 6 | Sound overhaul | NOT STARTED | 0 (parallelizable) | create when started |
| 7 | Graphics polish & performance | NOT STARTED | 0, 2 (mostly) | create when started |
| 8 | Fixes & docs | NOT STARTED | 7 | create when started |

Status vocabulary: `NOT STARTED` · `IN PROGRESS` · `BLOCKED` · `DONE (verified)`.
`DONE` requires `npm run build` + a manual playthrough, plus the phase report's acceptance
criteria checked off.

## Current phase detail

**Phase 2 — More levels & visual theming.** Expand 4 → 8–10 stages with distinct palettes,
procedural background tiles, parallax layers, wall styles, hazard mixes, enemy pools, par times,
star criteria and music variations. Fully wire stage intros and stage select.

- Changes: `config.js`, `TextureGenerator.js`, `StageTheme.js`, `GameScene.js`, `HudScene.js`,
  `StageSelectScene.js`, `InstructionsScene.js`, `SpawnDirector.js`
- **Watch-out:** `StageSelectScene` needs pagination/scrolling for 8–10 stages
- Full checklist + acceptance criteria: `reports/phase-2-levels-theming-status.md`

## Change log

| Date | Change |
|---|---|
| 2026-12-23 | Explored full codebase (~4,800 lines). Produced the phased enhancement plan in conversation. Created `PHASES.md`, `PROGRESS.md`, `reports/phase-0-architecture-status.md`, and `reports/_status-report-template.md`. No source files modified. |
| 2026-12-23 | Moved the four docs into `docs/` in the repo; baseline user work was committed as `3b9bc0b` ("graphic enhancements"), leaving a clean tree. Build mode enabled; Phase 0 started. |
| 2026-12-23 | **Phase 0 complete.** Added 9 new files (`SaveManager`, `AudioManager`, `RunState`, `Fx`, `StageTheme`, `SpawnDirector`, `OptionsScene`, `StageSelectScene`, `phase-1` report), refactored `config.js` to a data-driven stage schema, migrated all SFX/music and persistence call sites, wired run state across all scene transitions, added dev-only `window.__game` for scripted verification, and updated `README.md`. `npm run build` clean (pre-existing Phaser chunk-size warning only); browser smoke tests of all scene flows passed with zero console errors. Created `reports/phase-1-star-ratings-status.md` for the next phase. |
| 2026-12-23 | **Phase 1 complete.** Added `Rating.js` points-based multi-criteria ratings, `RATING`/`SCORE_STAR_BONUS` config, rating stat counters, `finalizeStage()`/`recordRating()` in `GameScene`, redesigned `StageClearScene` (star reveal + chimes + `Fx.starBurst` + objectives + finale variant), HUD star progress + intro card, `GameOverScene` top-5 high-score table + career stars, title/stage-select career stars, `sfxStar` chime, 3★ extra-life reward, and `SaveManager` storage-event sync for multi-tab safety. `npm run build` clean; browser tests covered 1★/2★/3★, finale summary, victory/lose screens, bonus-round handoff, and persistence across a fresh page load with zero console errors. Created `reports/phase-2-levels-theming-status.md`. |

> When updating: append a row here with the date, phase, and what changed. Never delete prior rows.

## Decisions log

| # | Decision | Resolution | Date |
|---|---|---|---|
| 1–5 | See `PHASES.md` §14 | **OPEN** — defaults proposed; Phase 0 does not depend on them | — |

> When a decision is made, fill in the resolution + date here and update `PHASES.md` §14 if the
> default changed.

## Blockers / open questions

1. Five open product decisions (`PHASES.md` §14) — none block Phase 0.
2. No other blockers.

## Known issues (baseline; fix in Phase 8 unless a phase touches the same code)

See `PHASES.md` §2 for the full list (`GameOverScene` restart bug already fixed in Phase 0).
Highlights remaining: bonus round runs before the final stage despite its comment;
`InstructionsScene` hardcodes "4 stages";
`HudScene` hardcodes 4 powerup keys; no boss; no persistence; `setInterval` music scheduling jitter.

## Baseline state

The uncommitted work present during planning was committed by the user as `3b9bc0b`
("graphic enhancements") before Phase 0 began; the tree was clean except for `docs/`.
**Re-run `git status` before starting each phase** so phase changes can be distinguished from any
new user work. Never revert or clobber user changes.

## How to update these docs (for the next model)

1. Before starting a phase: set the phase's status to `IN PROGRESS` in the table above, update
   "Current phase", and create `reports/phase-N-<name>-status.md` from
   `reports/_status-report-template.md`.
2. While working: tick checkboxes in the phase report and note deviations from `PHASES.md`.
3. On completion: verify acceptance criteria, run `npm run build` + manual playthrough, mark the phase
   `DONE (verified)`, append a row to the Change log, record any decisions, and set the next phase as
   current.
4. If blocked: set status `BLOCKED`, add an entry to "Blockers / open questions", and leave the phase
   report describing exactly what remains.
5. Keep `PHASES.md` as the spec (update only for scope changes); keep `PROGRESS.md` as the live status;
   keep `reports/` as the per-phase working record. Never rewrite history in the Change log.
