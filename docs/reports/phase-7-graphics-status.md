# Phase 7 Status — Graphics Polish & Performance

> Status report for a multi-model handoff. Spec: `../PHASES.md` §11. Live status: `../PROGRESS.md`.
>
> Created: 2026-12-24 · Last updated: 2026-12-24

## Status: NOT STARTED (current)

- Owner: unassigned
- Depends on: Phase 0 (DONE), Phase 2 (DONE — theming); Phase 6 (DONE) is parallel work
- Blocks: Phase 8 fixes/docs
- Estimated shape: `TextureGenerator.js`, `Fx.js`, `GameScene.js`, `HudScene.js`,
  `StageTheme.js`, `OptionsScene.js`, UI scenes

## Objective

Polish the visuals and keep performance stable: `ADD`-blend glow, player wake/bubble trail,
multi-color explosions + shockwave rings, damage vignette, optional CRT/scanline overlay, combo
meter, consistent UI typography/color system, victory cinematic polish. Honor `reducedEffects` on
mobile; cap particles and avoid per-frame texture generation.

## Pre-flight

- [ ] `cd /Users/jonathanwheat/Code/phaser/happy-sperm`
- [ ] `git status --short` — record baseline; do not revert pre-existing user work
- [ ] `npm run build` clean at phase start
- [ ] Read `../reports/phase-2-levels-theming-status.md` and `../reports/phase-6-sound-status.md`
- [ ] Audio is unmuted now — verify no audio regressions after changes

## Work checklist

- [ ] `ADD`-blend glow on bullets/pickups (procedural glow textures generated once at boot)
- [ ] Player wake/bubble trail via a particle emitter following the player
- [ ] Multi-color explosions + shockwave rings (extend `Fx.burst`/`shockwave` usage)
- [ ] Damage vignette + chromatic damage flash; tune existing camera shake/flash
- [ ] Optional CRT/scanline overlay toggle wired to the `reducedEffects` setting
- [ ] Combo meter in `HudScene` (consecutive kills / multiplier display)
- [ ] Consistent UI typography/color system across menus and summaries
- [ ] Victory cinematic polish (egg → zygote → heartbeat)
- [ ] Performance: textures generated once at boot, capped particle counts, reduced effects
      honored on mobile, no per-frame `Graphics.clear()` redraws where tileSprites suffice

## Acceptance criteria

- [ ] `npm run build` succeeds
- [ ] Stable frame rate on desktop and mobile touch; `reducedEffects` toggle visibly works
- [ ] All earlier flows (stage clear, bonus, boss, finale, victory) unaffected
- [ ] No regressions in audio (unmuted), touch controls, or persistence
- [ ] `../PROGRESS.md` updated, this report's boxes ticked, phase marked `DONE (verified)`

## Risks / watch-outs

- `GameScene.drawTubeWalls()` already redraws ~100 Graphics ops per frame; don't add more heavy
  per-frame graphics work there.
- `Fx` creates short-lived emitters; cap/destroy them properly to avoid leaks.
- `StageTheme.createParallax()` already reduces to 1 layer when `reducedEffects` is on; extend
      that pattern rather than adding a second effects switch.
- `HudScene` is a separate overlay scene; depth ordering matters for vignette/CRT overlays.
- Phaser particle API is 3.90 (`this.add.particles(x, y, texture, config)`).
- Audio is now unmuted (Phase 6); ensure `AudioManager`/`MusicPlayer` are untouched here.

## Deviations from `PHASES.md`

None yet.

## Handoff notes for the next model

- Read `../PROGRESS.md` → `../PHASES.md` §11/§13 → completed phase reports → this file.
- Phase 8 (`Fixes & docs`) comes after this phase.
- Five open product decisions in `../PHASES.md` §14 (defaults proposed).
- On finishing, set the next phase as current and create its status report from
  `../reports/_status-report-template.md`.
