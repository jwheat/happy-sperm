# Phase 4 Status — Powerups

> Status report for a multi-model handoff. Spec: `../PHASES.md` §8. Live status: `../PROGRESS.md`.
>
> Created: 2026-12-23 · Last updated: 2026-12-23

## Status: NOT STARTED (current)

- Owner: unassigned
- Depends on: Phase 2 (DONE); Phase 3 (DONE, supplies the Supply Pod hook)
- Blocks: Phase 5 (Boss)
- Estimated shape: `config.js`, `Player.js`, `GameScene.js`, `HudScene.js`, `Collectible.js`,
  `TextureGenerator.js`, `InstructionsScene.js`, `RunState.js`
  (no sound/music content — game is muted until Phase 6)

## Objective

Add new powerups, upgrade levels, stacking timers, carry-over across stages via run state, and HUD
icons generated from `POWERUP_TYPES`. Make Lucky/Brainiac specials apply generically through
config rather than `characterId` string checks in `GameScene`.

## Pre-flight

- [ ] `cd /Users/jonathanwheat/Code/phaser/happy-sperm`
- [ ] `git status --short` — record baseline; do not revert pre-existing user work
- [ ] `npm run build` clean at phase start
- [ ] Read `../reports/phase-3-enemies-status.md` for current APIs
- [ ] **Audio is muted** at user request; silence is expected (Phase 6 unmutes)

## Work checklist

- [ ] New powerups: 1-up, screen-clear shockwave, x2 score multiplier, energy magnet, piercing
      laser, homing shot, reflecting shield, bullet-time/slow, run-persistent weapon upgrade from
      the Supply Pod (`GameScene.grantSupplyPod()`)
- [ ] Procedural textures for each new pickup in `TextureGenerator.js`
- [ ] Upgrade levels (e.g. triple → five-way shot), stacking timers, powerup carry-over across
      stages via `RunState` (`runState.powerups`, `runState.upgrades`)
- [ ] `HudScene` powerup bars generated from `POWERUP_TYPES` instead of 4 hardcoded keys
- [ ] Lucky (`dropMult`, `energyIntervalMult`) and Brainiac (`durationMult`, `scoreMult`) specials
      apply generically through config
- [ ] `InstructionsScene` powerup list already config-driven (Phase 3) — verify new entries render
- [ ] `POWERUP_TYPES` shape extended with `category`, `label`, `desc`, `color`, `icon`, `duration`,
      `weight`, `level` as needed
- [ ] Pooling preserved (`Collectible`/`Bullet` groups use `getFirstDead()`)

## Acceptance criteria

- [ ] `npm run build` succeeds
- [ ] Manual/scripted playthrough collecting every powerup; timers visible in HUD
- [ ] Buffs survive stage transitions; character specials still correct
- [ ] Star ratings, enemy behaviors, and stage-clear/bonus/finale flows unaffected
- [ ] No pooled-object leaks; no regressions in touch controls
- [ ] `../PROGRESS.md` updated, this report's boxes ticked, phase marked `DONE (verified)`

## Risks / watch-outs

- `Player.powerups` is a fixed 4-key object and `HudScene.powerupBars` has 4 hardcoded entries;
  both need to become config-driven.
- `Player` is constructed fresh in `GameScene.create()` and `BonusRoundScene.create()`, so
  carry-over requires reading `runState.powerups` on spawn and writing on change/expiry.
- `GameScene.onPlayerCollect` is a switch on texture keys (`shieldPickup` vs `SHIELD.key='shield'`);
  keep the icon/key distinction clear when adding types.
- `GameScene.spawnPowerupDrop()` currently derives pickups from `POWERUP_TYPES` entries with
  `category === 'timed'` — new instant/upgrade categories need deliberate handling.
- `POWERUP_TYPES` is also consumed by `Player.activatePowerup()` (converts camelCase to UPPER_SNAKE)
  and `InstructionsScene`; keep that mapping or replace it consistently.
- **Do not unmute** or rework music/SFX (Phase 6 owns that).

## Deviations from `PHASES.md`

None yet.

## Handoff notes for the next model

- Read `../PROGRESS.md` → `../PHASES.md` §8/§13 → completed phase reports → this file.
- Phase 5 (`Boss & fertilization finale`) becomes available after this phase.
- Five open product decisions in `../PHASES.md` §14 (defaults proposed).
- On finishing, set the next phase as current and create its status report from
  `../reports/_status-report-template.md`.
