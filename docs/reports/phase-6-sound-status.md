# Phase 6 Status — Sound Overhaul

> Status report for a multi-model handoff. Spec: `../PHASES.md` §10. Live status: `../PROGRESS.md`.
>
> Created: 2026-12-23 · Last updated: 2026-12-23

## Status: NOT STARTED (current)

- Owner: unassigned
- Depends on: Phase 0 (DONE); parallelizable with everything done so far
- Blocks: Phase 8 verification of audio-related bugs
- Estimated shape: `MusicPlayer.js`, `SoundGenerator.js`, `AudioManager.js`, `config.js`,
  `GameScene.js`, `StageClearScene.js`, `GameOverScene.js`, `Boss.js`

## Objective

Richer procedural SFX and music: lookahead scheduling, per-stage/boss track variations, stingers,
crossfades, dynamic intensity layers, ducking, and an original driving bass ostinato in the spirit
of Spy Hunter (do **not** copy the copyrighted "Peter Gunn" melody).

## ⚠️ First step: restore audio

The game has been **muted since Phase 2** at the user's request (`SaveManager.settings.muted =
true`, set via `AudioManager.setMute(true)`, with storage-event sync across tabs). Before any sound
work, clear it (`AudioManager.setMute(false)` or OPTIONS → MUTE) and verify both buses are live:
`sound.mute === false` and `musicBus.gain.value === musicVolume`. Otherwise every change will look
broken. `docs/PROGRESS.md` has the same reminder.

## Pre-flight

- [ ] `cd /Users/jonathanwheat/Code/phaser/happy-sperm`
- [ ] `git status --short` — record baseline; do not revert pre-existing user work
- [ ] `npm run build` clean at phase start
- [ ] Read `../reports/phase-0-architecture-status.md` (AudioManager) and
      `../reports/phase-5-boss-status.md` (boss music hook)
- [ ] **Unmute and verify audio before starting**

## Work checklist

- [ ] `SoundGenerator.js`: synth helper (ADSR, filtered noise, layered tones via
      `OfflineAudioContext`) for ~20 richer SFX — punchier shoot, non-lethal hit, armor clink,
      shield absorb, boss charge/fire/death, star chimes, stage-clear fanfare, menu move/select,
      1-up, combo tick, warning siren
- [ ] `MusicPlayer.js`: replace `setInterval` with lookahead scheduling off `ctx.currentTime`
      (fixes timing jitter); 6–8 track variations (per-stage key/tempo/pattern + boss +
      stage-clear/victory stingers); smooth crossfades via `AudioManager.crossfadeTo()`; dynamic
      intensity layers (extra drums/arp when boss HP low or lives low)
- [ ] `config.js`: per-stage `musicTrack` values (currently all `'game'`) and `BOSSES[].musicTrack`
      (currently `'game'`) set to the new tracks
- [ ] Original driving bass ostinato in the Spy Hunter spirit — **new melody, not the copyrighted
      theme**
- [ ] Autoplay user-gesture handling, music ducking under big SFX (`AudioManager.duckKeys`),
      volume/mute persistence verified
- [ ] Scene wiring: `playMusic`/`crossfadeTo` on transitions, `playSfx` for new effects across
      scenes/entities; keep `visibilitychange` suspend/resume in `main.js`

## Acceptance criteria

- [ ] `npm run build` succeeds
- [ ] No audible jitter; volumes/mute persist; no console errors when the audio context is
      suspended by tab blur
- [ ] Per-stage and boss tracks audible and distinct; stingers fire on stage clear / victory
- [ ] SFX audible for shooting, hits, pickups, powerups, boss telegraph/attack/death, stars
- [ ] All earlier flows (stage clear, bonus, boss, finale, victory) still work
- [ ] `../PROGRESS.md` updated, this report's boxes ticked, phase marked `DONE (verified)`

## Risks / watch-outs

- `AudioManager` owns `musicBus` (raw Web Audio) and Phaser's master volume node for SFX;
      `MusicPlayer.init(ctx, destination)` sets `masterGain = 1` when a bus is supplied — do not
      double-apply gain.
- `AudioManager.playSfx()` throttles per key by 30ms; new rapid-fire SFX should respect that.
- `SoundGenerator.generateSounds()` is awaited in `BootScene` before `TitleScene`; heavy offline
      rendering lengthens boot — keep it bounded.
- `MusicPlayer` uses `this.nodes` with `cleanNodes()`; lookahead scheduling must not leak nodes.
- `sfxStar` (Phase 1) and the 9 baseline SFX already exist; avoid duplicate keys.
- `Boss.performAttack()` and `GameScene` boss events are ready hooks for boss SFX.

## Deviations from `PHASES.md`

None yet.

## Handoff notes for the next model

- Read `../PROGRESS.md` → `../PHASES.md` §10/§13 → completed phase reports → this file.
- Phase 7 (`Graphics polish`) can run in parallel; Phase 8 fixes/docs after both.
- Five open product decisions in `../PHASES.md` §14 (defaults proposed).
- On finishing, set the next phase as current and create its status report from
  `../reports/_status-report-template.md`.
