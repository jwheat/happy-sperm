# Phase 4 Status — Powerups

> Status report for a multi-model handoff. Spec: `../PHASES.md` §8. Live status: `../PROGRESS.md`.
>
> Created: 2026-12-23 · Last updated: 2026-12-23

## Status: DONE (verified)

- Owner: build-mode session (2026-12-23)
- Depends on: Phase 2 (DONE), Phase 3 (DONE — supplied the Supply Pod hook)
- Blocks: Phase 5 (Boss)
- Delivered: `config.js`, `Player.js`, `GameScene.js`, `HudScene.js`, `BonusRoundScene.js`,
  `TextureGenerator.js`, `InstructionsScene.js`. **No sound/music content changed** (mute stays).

## Objective

Add new powerups, upgrade levels, stacking timers, carry-over across stages via run state, and HUD
bars generated from `POWERUP_TYPES`. Make Lucky/Brainiac specials apply generically through config.

## Pre-flight

- [x] `cd /Users/jonathanwheat/Code/phaser/happy-sperm`
- [x] `git status --short` recorded
- [x] `npm run build` clean at phase start
- [x] Read `../reports/phase-3-enemies-status.md`
- [x] Audio confirmed muted (`settings.muted = true`); silence expected

## Work checklist

- [x] `POWERUP_TYPES` rewritten with `icon`, `effect`, `category`, `label`, `desc`, `color`,
      `dropWeight`, `duration`, plus effect-specific fields (`value`, `radius`, `pierceCount`,
      `worldMult`). 13 entries total (5 existing + 8 new)
- [x] New powerups: `extraLife` (1-up), `shockwave` (screen clear), `scoreMultiplier` (x2),
      `energyMagnet`, `piercingLaser`, `homingShot`, `reflectShield`, `bulletTime`
- [x] 8 procedural pickup icons in `TextureGenerator.js`
- [x] `Player`: powerup keys generated from timed configs, `special(name, fallback)` helper,
      `activatePowerup(effect, durationOverride)`, `serializePowerups()` / `restorePowerups()`,
      `weaponLevel` from run state, `fire()` with single/triple/five-way levels, `spawnBullet()`
      sets `pierceLeft`
- [x] `GameScene`: `special()` helper, `applyPowerup(cfg)` generic effect resolution,
      `clearScreen()`, weighted `spawnPowerupDrop()`, `syncPowerups()`, `steerHomingBullets()`,
      `applyMagnet()`, bullet-time world multiplier, pierce in `onBulletHitEnemy`, reflect in
      `onEnemyBulletHitPlayer`, x2 in `addScore()`, generic specials in drop chance / energy
      interval / score, and `grantSupplyPod()` run-persistent weapon upgrade
- [x] `HudScene`: powerup bars generated from `POWERUP_DEFS`, only active buffs stacked and shown,
      panel resized to fit
- [x] `BonusRoundScene`: restores buffs on create, syncs run state during update and at
      `endBonusRound()` so bonus rounds don't wipe carried buffs
- [x] `InstructionsScene`: 2-column config-driven powerup roster (13 entries)
- [x] Lucky (`dropMult`, `energyIntervalMult`) and Brainiac (`durationMult`, `scoreMult`) now
      read via `special()` instead of `characterId` checks in `GameScene`

## Acceptance criteria

- [x] `npm run build` succeeds (only the pre-existing Phaser chunk-size warning)
- [x] All 13 powerups resolvable; instant effects (energy/1-up/shockwave) and all 10 timed effects
      verified; HUD shows 10 stacked active bars with a resized panel
- [x] Buffs survive stage transitions and the bonus round (remaining durations decrease correctly)
- [x] Character specials correct (`lucky.dropMult 2`, `energyIntervalMult 0.6`,
      `brainiac.scoreMult 1.25` → `addScore(100) = 125`, `durationMult 1.5`)
- [x] Star ratings, enemy behaviors, stage-clear/bonus/finale/victory flows unaffected
- [x] No pooled-object leaks; no `sound.play`/`localStorage` outside the managers; mute stayed active
- [x] `../PROGRESS.md` updated, this report's boxes ticked, phase marked `DONE (verified)`

## Verification notes

Used `window.__game` plus `await import('/src/config.js')` for config access. Key results:

| Check | Result |
|---|---|
| Icons / keys | all 8 new icons exist; player & HUD powerup keys = 10 timed effects |
| Energy / 1-Up | `+25` score, `energyCollected: 1`; lives `3 → 4` (cap 5) |
| Shockwave | 3 active enemies → 0, 2 kills, enemy bullets cleared |
| Timed effects | all 10 active, 10 visible HUD bars, panel height 144, snapshot keys = 10 |
| x2 score | `addScore(100)` → `+200` |
| Pierce | 3 bullets each with `pierceLeft: 3` |
| Weapon pod | 2 pods → `weaponLevel: 2`, `runState.upgrades.weaponLevel: 2` |
| Five-way fire | 5 active player bullets |
| Character specials | lucky `dropMult 2`/`energyIntervalMult 0.6`; brainiac `1.25`/`1.5`, `+125` |
| Carry-over | shield + scoreMult survived clear → bonus → stage 3 (`~7624ms → ~6742ms`) |
| Full-buff play | 200 frames with all 10 buffs, enemies/pickups/bullets active, no errors |
| Instructions | 13 powerup labels, no overlap with the goal line |
| Finale / victory | `finale: true` → `GameOverScene` win; zero console errors |

**Bug found and fixed:** buffs did not carry over at first because `Player.destroy()` removes
powerup timers during scene shutdown, so the `shutdown` handler always snapshotted `{}`.
Replaced with continuous throttled `syncPowerups()` (250ms) in `GameScene.update` /
`BonusRoundScene.update` plus explicit syncs at transitions; death still clears the snapshot.

`npm run build` regenerates `dist/`; current bundle `dist/assets/index-dtlCDV2W.js`.

## Deviations from `PHASES.md`

1. **Shield stayed a separate absorb effect**; `reflectShield` is its own timed powerup that
   bounces enemy bullets back as player bullets (rather than a shield upgrade level).
2. **Supply Pod grants a run-persistent `weaponLevel`** (0→1→2) instead of a temporary weapon;
   `tripleShot` stacks +1 level on top, capped at five-way.
3. **Bullet time** slows world entities (enemies/collectibles/clouds) via a `worldMult` applied to
   their update delta/scroll speed, leaving stage progress/timer untouched.
4. `POWERUP_TYPES` gained `dropWeight` for weighted drops; `spawnPowerupDrop()` no longer filters
   only `category === 'timed'`, so instant 1-up/shockwave pickups can drop too.
5. No new SFX (Phase 6 owns the sound overhaul); new effects reuse existing generated sounds.
6. `InstructionsScene` powerups were already config-driven from Phase 3; Phase 4 only changed the
   layout to 2 columns and moved the goal line to y=610 to avoid overlap.
7. `Player.destroy()` still clears timers; restored buffs come from the run-state snapshot, not
   from live timers.

## Handoff notes for the next model

- Read `../PROGRESS.md` → `../PHASES.md` §9/§13 → completed phase reports → this file →
  `../reports/phase-5-boss-status.md`.
- Phase 5 (`Boss & fertilization finale`) is current; Phases 6 and 7 are parallelizable later.
- **Audio is muted** — silence is expected, not broken audio. Phase 6 owns unmuting.
- APIs to build on: `GameScene.syncPowerups()`, `applyPowerup(cfg)`, `clearScreen()`, `Fx`,
  `POWERUP_TYPES` effects, `Player.weaponLevel`, `runState.upgrades/powerups`, `special()`,
  `STAGES[].boss` (currently all `null`).
- Five open product decisions in `../PHASES.md` §14 (defaults proposed).
