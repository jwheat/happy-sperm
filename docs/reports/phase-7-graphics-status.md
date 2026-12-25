# Phase 7 Status — Graphics Polish & Performance

> Status report for a multi-model handoff. Spec: `../PHASES.md` §11. Live status: `../PROGRESS.md`.
>
> Created: 2026-12-24 · Last updated: 2026-12-24

## Status: DONE (verified)

- Owner: build-mode session (2026-12-24)
- Depends on: Phase 0 (DONE), Phase 2 (DONE — theming), Phase 6 (DONE — audio)
- Blocks: Phase 8 fixes/docs
- Delivered: `TextureGenerator.js`, `Fx.js`, `Bullet.js`, `Collectible.js`, `GameScene.js`,
  `HudScene.js`, `StageClearScene.js`, `GameOverScene.js`, new `src/utils/UiStyle.js`

## Objective

Polish the visuals and keep performance stable: additive glow, player trail, multi-color
explosions, damage vignette, CRT overlay, combo meter, shared UI style system, victory cinematic
polish — all honoring `reducedEffects` with capped particle counts.

## Pre-flight

- [x] `cd /Users/jonathanwheat/Code/phaser/happy-sperm`
- [x] `git status --short` recorded
- [x] `npm run build` clean at phase start
- [x] Read `../reports/phase-2-levels-theming-status.md` and `../reports/phase-6-sound-status.md`
- [x] Audio confirmed unmuted; verified no audio regressions after changes

## Work checklist

- [x] New boot textures: `glow` (radial, tintable), `bubble` (player wake),
      `scanline` (4x4 CRT tile), `vignette` (480x720 white-ring overlay)
- [x] `playerBullet` / `enemyBullet` regenerated with soft halos; `Bullet` sets
      `Phaser.BlendModes.ADD`
- [x] `Collectible` gained one pooled `glow` halo image per instance (tinted from
      `POWERUP_TYPES.color`, follows the pickup, fades on pickup, hidden under reduced effects)
- [x] `GameScene.create()`: dark vignette + red damage vignette images, scanline tileSprite and a
      `bubble` particle emitter with `startFollow(player)` — both disabled under `reducedEffects`
- [x] `Fx`: `reduced` flag read from the save, `count()` scales particle counts (12 → 5 when
      reduced), `burst()` uses ADD blending, new `deathBurst()` (two-color burst + ring),
      `damageFlash()` (red then cyan chromatic flash), `glow()` (short-lived additive sprite)
- [x] `GameScene.killEnemy()` uses `fx.deathBurst()`; `playerHit()` triggers `fx.damageFlash()`,
      a red vignette alpha tween, and combo reset
- [x] Combo meter: `GameScene.registerKill()` increments `combo` with a 2.5s decay, emits
      `comboChanged`, plays `sfxCombo` + message every 5; `HudScene` shows `COMBO xN` and a bar
- [x] `src/utils/UiStyle.js`: shared `UI` colors/fonts + `headerStyle`/`valueStyle`/`bodyStyle`;
      adopted in `HudScene` (combo), `StageClearScene` (title), `GameOverScene` (title)
- [x] Victory polish: `startFertilization()` gained additive glows, a second burst/glow, and a
      two-beat heartbeat; `GameOverScene` win screen gained a pulsing additive glow behind the egg
- [x] Performance: all textures generated once at boot, particle counts capped via `Fx.count()`,
      emitter objects destroyed after 500ms, reduced-effects path removes scanlines/trail/extra
      parallax layers

## Acceptance criteria

- [x] `npm run build` succeeds (only the pre-existing Phaser chunk-size warning)
- [x] `reducedEffects` toggle visibly works: ON → no scanlines/trail, 1 parallax layer, halo
      hidden, `Fx.count(12) === 5`; OFF → scanlines/trail, 3 parallax layers
- [x] Stable frame rate in scripted playthroughs; no new per-frame texture generation
- [x] All earlier flows unaffected (mini-boss → clear → bonus → stage 5, final boss → cinematic →
      finale → victory); star ratings intact
- [x] No regressions in audio (unmuted, correct tracks), touch controls, or persistence
- [x] `../PROGRESS.md` updated, this report's boxes ticked, phase marked `DONE (verified)`

## Verification notes

| Check | Result |
|---|---|
| Boot textures | `glow`, `bubble`, `scanline`, `vignette` all exist; `title` track playing, unmuted |
| Effects on | scanlines + trail present, parallax 3, `Fx.reduced: false`, vignette alpha 0.35, bullet blend 1 (ADD) |
| Combo | 3 kills → `combo: 3`, HUD `COMBO x3` alpha 1 |
| Damage | `playerHit()` → damage vignette 0.48 → 0 after fade, combo reset, lives 2 |
| Reduced ON | no scanlines/trail, parallax 1, `Fx.reduced: true`, `Fx.count(12): 5`, halo hidden |
| Reduced OFF | scanlines/trail restored, parallax 3, `gameCanal` track, unmuted |
| Full flows | mini-boss → clear → stage 5 (`gameCanal`) → final boss (`boss`) → finale → victory (`victory`), egg glow present |
| Audio | tracks correct, `sound.mute: false`, `sound.play`/`localStorage` still confined to managers |
| Errors | zero console errors across all tests |

`npm run build` regenerates `dist/`; current bundle `dist/assets/index-BWIqKQ9O.js`.

## Deviations from `PHASES.md`

1. **Shared UI style system adopted incrementally** — `UiStyle.js` exists and is used in HUD,
   StageClear and GameOver headers; other scenes keep their inline styles to avoid a risky full
   typography rewrite (Phase 8 can finish this).
2. **Combo meter is display-only** (text + bar + `sfxCombo` milestone); it does not alter scoring
   or star ratings, so Phase 1 tuning is untouched.
3. **CRT scanlines tied to `reducedEffects`** (shown when OFF, hidden when ON) rather than a
   separate toggle — reuses the existing Options setting.
4. `GameScene.drawTubeWalls()` still redraws ~100 Graphics ops per frame because the tube
   boundaries are dynamic; no tileSprite substitute without changing the wall system.
5. `reducedEffects` is read at scene creation, so toggling it mid-run takes effect on the next
   scene (Options is only reachable from the title, so there is no live game to affect).
6. `Fx.glow()` / `deathBurst()` create short-lived emitters/images; all are tween/delayedCall
   destroyed (500ms) so pooled objects don't leak.

## Handoff notes for the next model

- Read `../PROGRESS.md` → `../PHASES.md` §12/§13 → completed phase reports → this file →
  `../reports/phase-8-fixes-status.md`.
- Phase 8 (`Fixes & docs`) is the final phase; remaining baseline bugs are listed in
  `../PHASES.md` §2 and `../PROGRESS.md` → Known issues.
- **Audio is unmuted** — silence would indicate a regression.
- APIs to build on: `Fx.count/deathBurst/damageFlash/glow`, `UI`/`headerStyle`, `reducedEffects`
  setting, `combo`/`comboChanged` event, `vignette`/`damageVignette`/`scanlines`/`trailEmitter`.
- Five open product decisions in `../PHASES.md` §14 (defaults proposed).
