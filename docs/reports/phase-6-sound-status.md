# Phase 6 Status — Sound Overhaul

> Status report for a multi-model handoff. Spec: `../PHASES.md` §10. Live status: `../PROGRESS.md`.
>
> Created: 2026-12-23 · Last updated: 2026-12-24

## Status: DONE (verified)

- Owner: build-mode session (2026-12-24)
- Depends on: Phase 0 (DONE); ran after Phase 5
- Blocks: Phase 8 verification of audio-related bugs
- Delivered: `SoundGenerator.js`, `MusicPlayer.js`, `AudioManager.js`, `config.js`, `Player.js`,
  `Enemy.js`, `Boss.js`, `GameScene.js`, `HudScene.js`, `StageClearScene.js`, `GameOverScene.js`,
  `TitleScene.js`, `OptionsScene.js`, `StageSelectScene.js`, `BonusRoundScene.js`

## Objective

Richer procedural SFX and music: lookahead scheduling, per-stage/boss track variations, stingers,
crossfades, dynamic intensity layers, ducking, and an original driving bass ostinato in the spirit
of Spy Hunter (not the copyrighted theme).

## ⚠️ Audio restored first

The game had been **muted since Phase 2** (`SaveManager.settings.muted = true`). Phase 6 began by
calling `AudioManager.setMute(false)` and verifying `sound.mute === false` and
`musicBus.gain.value === musicVolume`. After testing, volumes were restored to defaults
(`musicVolume 0.35`, `sfxVolume 1`).

## Pre-flight

- [x] `cd /Users/jonathanwheat/Code/phaser/happy-sperm`
- [x] `git status --short` recorded
- [x] `npm run build` clean at phase start
- [x] Read `../reports/phase-0-architecture-status.md` and `../reports/phase-5-boss-status.md`
- [x] **Unmuted and verified both buses before starting**

## Work checklist

- [x] `SoundGenerator.js` rewritten: `renderSfx()` via `OfflineAudioContext`, `tone()`/`noise()`
      voices with ADSR envelopes, pitch sweeps and biquad filters, `arpeggio()` helper, and a
      `SOUND_DEFS` table of **21 sounds** (10 baseline/Phase-1 keys improved + 11 new)
- [x] New SFX: `sfxHitEnemy`, `sfxShieldAbsorb`, `sfxBossCharge`, `sfxBossFire`, `sfxBossDeath`,
      `sfxFanfare`, `sfxMenuMove`, `sfxMenuSelect`, `sfxOneUp`, `sfxCombo`, `sfxWarning`
- [x] `MusicPlayer.js` rewritten: 25ms lookahead scheduler with notes scheduled against
      `ctx.currentTime` (`nextNoteTime`, `stepDuration`, 0.12s window), `playStep(track, when)`
      with `when` passed to every voice, `setIntensity()` dynamic layers (extra hats at 1, extra
      hats + octave arp at 2), `cleanNodes()` retained
- [x] Tracks: `title`, `gameUterus`, `gameCanal`, `gameGauntlet` (transposed/rotated variants from
      shared patterns), `game` alias, `bonus`, `boss`, `gameOver`, `victory`. Boss uses an
      **original** 16-step ostinato (`BOSS_BASS`/`BOSS_LEAD`/`BOSS_ARP`/`BOSS_DRUMS`) in the
      spy-chase spirit — not the Peter Gunn melody
- [x] `config.js`: stages 0–2 → `gameUterus`, 3–5 → `gameCanal`, 6–8 → `gameGauntlet`;
      `BOSSES[].musicTrack` → `boss`
- [x] `AudioManager`: `duckKeys` populated (`sfxExplosion`, `sfxBossDeath`, `sfxBossFire`,
      `sfxFanfare`, `sfxOneUp`), `setMusicIntensity()` added; existing `crossfadeTo()`/`duck()`
      reused
- [x] `GameScene`: intensity computed every 250ms (boss HP < 34% → 2, boss or ≤1 life → 1),
      `crossfadeTo(bossCfg.musicTrack)` on boss start, `sfxBossDeath` on defeat, `sfxOneUp`,
      `sfxCombo` on weak-point hits
- [x] `Boss.js`: `sfxBossCharge` on telegraph, `sfxBossFire` on attack, `sfxWarning` on phase
      change; `Enemy.js` uses `sfxHitEnemy` for armor/non-lethal hits; `Player.js` uses
      `sfxShieldAbsorb`
- [x] UI/scene wiring: `sfxMenuMove`/`sfxMenuSelect` (Title/Options/StageSelect),
      `sfxFanfare` (StageClear/GameOver win), `sfxWarning` (HUD zone changes),
      `crossfadeTo('bonus')` (BonusRound), `crossfadeTo('victory'/'gameOver')` (GameOver)
- [x] Autoplay/`visibilitychange` handling in `main.js` left intact and verified

## Acceptance criteria

- [x] `npm run build` succeeds (only the pre-existing Phaser chunk-size warning)
- [x] Lookahead scheduler verified (`intervalId` set, `nextNoteTime` advances, `step` increments);
      no audible jitter from setInterval-based note timing
- [x] Volumes/mute persist across fresh page loads; `sound.mute === false`,
      `musicBus.gain.value === musicVolume`
- [x] `visibilitychange` suspend/resume both fire exactly once; no console errors
- [x] Per-stage/boss/bonus/victory tracks switch correctly; boss charge/fire SFX observed during
      a live boss phase
- [x] SFX wired for shooting, hits, pickups, powerups, boss telegraph/attack/death, stars, menus,
      1-up, warnings; ducking observed (0.75 → 0.375 → 0.75)
- [x] All earlier flows still work: mini-boss → stage clear → bonus → stage 5, buff carry-over,
      final boss → cinematic → finale → victory; zero console errors
- [x] `../PROGRESS.md` updated, this report's boxes ticked, phase marked `DONE (verified)`

## Verification notes

| Check | Result |
|---|---|
| Boot | 21/21 `sfx*` keys cached, `title` track playing, scheduler live, unmuted, musicGain 0.75 |
| Scheduler | `nextNoteTime` advanced after 30 frames, `step: 6`, `playing: true` |
| Track switch | `gameCanal` (bpm 168); `crossfadeTo('boss')` → `boss` |
| Intensity | `setMusicIntensity(2)` → `music.intensity: 2`; live boss → `1` |
| Ducking | `sfxBossDeath` → 0.75 → 0.375 → 0.75 |
| Visibility | `suspend: 1`, `resume: 1`, no errors |
| Boss SFX | `sfxBossCharge`, `sfxBossFire` recorded during a mini-boss fight; `startTrack: gameCanal` → `bossTrack: boss` |
| Flows | bonus `bonus` track, stage 5 `gameCanal`, finale → victory `victory` track, intensity 0 |
| Persistence | fresh tab: `musicVolume 0.5`, `sfxVolume 0.8`, musicGain 0.5, `sound.volume 0.8`, 21 SFX, title playing |
| Final state | volumes restored to defaults 0.35 / 1.0 |

`npm run build` regenerates `dist/`; current bundle `dist/assets/index-DmPfZrhL.js`.

## Deviations from `PHASES.md`

1. **Stingers as SFX, not music tracks**: `sfxFanfare` plays on stage clear / victory instead of
   dedicated `stageClear`/`victory` stinger tracks, so the background music isn't interrupted.
2. **3 gameplay variations** (assigned to stage groups) rather than one per stage, plus `bonus`
   and `boss`: 9 named tracks total including the `game` compatibility alias.
3. **`game` track kept as an alias** of `gameUterus` so any legacy call still resolves.
4. `AudioManager.crossfadeTo()` was already implemented in Phase 0; Phase 6 wired it into
   transitions rather than rewriting it.
5. `setMusicVolume`/`setSfxVolume` use `AudioParam.setValueAtTime`, so reading `.value`
   immediately after a change can show the previous quantum — persistence verified from a fresh
   page load instead.
6. Testing temporarily set volumes to 0.5/0.8, then restored defaults (0.35/1.0).

## Handoff notes for the next model

- Read `../PROGRESS.md` → `../PHASES.md` §11/§13 → completed phase reports → this file →
  `../reports/phase-7-graphics-status.md`.
- Phase 7 (`Graphics polish & performance`) is current; Phase 8 fixes/docs after that.
- **Audio is unmuted now** — silence would indicate a real regression.
- APIs to build on: `AudioManager.playSfx/crossfadeTo/setMusicIntensity/duckKeys`,
  `MusicPlayer.setIntensity/TRACKS`, `stage.musicTrack`, `BOSSES[].musicTrack`,
  `SOUND_DEFS` keys.
- Five open product decisions in `../PHASES.md` §14 (defaults proposed).
