# Happy Sperm — Enhancement Phases

> **Handoff doc for a multi-model setup.** Read `PROGRESS.md` first (live status), then the current
> phase's report in `reports/`, then this file for the full spec.
>
> Last revised: 2026-12-23

## 1. Project facts

| Item | Value |
|---|---|
| Repo | `/Users/jonathanwheat/Code/phaser/happy-sperm` |
| Game | "Happy Sperm" — vertical-scrolling arcade shooter, conceptually based on *Spy Hunter*; you are a sperm swimming to the egg |
| Stack | Phaser 3.90, Vite 7, vanilla JS ES modules, no framework |
| Canvas | 480 x 720, Arcade physics, gravity 0 |
| Assets | **100% procedural** — textures via Phaser Graphics API, SFX via Web Audio, music via a real-time chiptune synth. Only external art: `src/images/sprite-sheet-character-selector.png`, `src/images/ss-character-icons.png`, `src/images/ss-character-portraits.png`, plus Google Fonts |
| Commands | `npm run dev`, `npm run build`, `npm run preview`, `npm run package` (builds + zips `dist/`) |
| Entry | `src/main.js` registers scenes: `BootScene, TitleScene, InstructionsScene, GameScene, HudScene, GameOverScene, StageClearScene, BonusRoundScene` |
| Central tuning | `src/config.js` (223 lines of constants, `ENEMY_TYPES`, `POWERUP_TYPES`, `STAGES`, `CHARACTERS`) |

### Directory layout (current)

```
src/
  main.js, config.js
  scenes/   BootScene, TitleScene, InstructionsScene, GameScene, HudScene,
            GameOverScene, StageClearScene, BonusRoundScene,
            OptionsScene, StageSelectScene        (added in Phase 0)
  entities/ Player, Enemy, Bullet, Collectible, DebrisCloud
  utils/    TextureGenerator, SoundGenerator, MusicPlayer,
            SaveManager, AudioManager, RunState, Fx, StageTheme, SpawnDirector  (Phase 0)
            Rating                                                            (Phase 1)
            UiStyle                                                           (Phase 7)
  ui/       TouchControls
  images/   (3 PNG sprite sheets)
docs/       PHASES.md, PROGRESS.md, reports/       (handoff docs)
```

Global services live in the game registry: `save` (SaveManager), `audio` (AudioManager),
`music` (AudioManager.music, kept for compatibility), `runState` (RunState).
Scenes expose `this.audio`, and entities reach it via `this.scene.audio`.
In dev builds `main.js` exposes `window.__game` for scripted verification; Vite strips this
branch from production builds.

## 2. Current-state findings (baseline for all phases)

- `STAGES` had 4 entries at baseline: The Uterus, The Narrows, Fallopian Tube, The Egg, and
  `bgColor` was **unused**. **Phase 2 expanded this to 9 themed stages** with per-stage tiles,
  palettes, parallax and tuning.
- Difficulty is linear index arithmetic (`SCROLL_SPEED_INCREMENT`, `SPAWN_INTERVAL_DECREASE`,
  `DEBRIS_SPAWN_DECREASE`) and `GameScene.spawnEnemy()` hardcodes enemy availability by stage index.
- **Star ratings at baseline were minimal**: `StageClearScene.js` used `KILLS_2_STAR=25`,
  `KILLS_3_STAR=50`, not persisted, not used for anything, not shown elsewhere, and the final stage
  was never rated. **Phase 1 replaced this** with `Rating.evaluateStage()` (six weighted criteria),
  persisted records, rewards, high scores, HUD progress and a rated finale summary.
- **At baseline there was no boss** (final stage just spawned the egg, touching it → win).
  **Phase 5 added** `Boss.js`, the Ovum Guardian (3 phases, weak points, telegraphed attacks), a
  Cilia Warden mini-boss, a segmented HUD boss bar, and a fertilization cinematic before the rated
  finale. The premise is now complete.
- 4 enemies at baseline (`whiteBloodCell`, `antibody`, `rivalSperm`, `mucusBlob`) with
  `zigzag`/`chase`/`shoots` flags; 5 powerups with flat 25% drop chance.
  **Phase 3 expanded to 10 config-driven enemy types** and added `CIVILIAN_PENALTY`.
  **Phase 4 expanded powerups to 13** with instant/timed effects, weighted drops and a
  run-persistent weapon level. **Phase 6 replaced the 9 baseline SFX (+ `sfxStar`) with 21
  offline-synthesized sounds** and moved music to lookahead scheduling with 9 named tracks.
- **No persistence at baseline**: no localStorage anywhere, no high scores, no settings, no
  unlocks, no level select. Phase 0/1 added `SaveManager` (settings, per-stage records, unlocks,
  high scores, stats, multi-tab `storage` sync).
- Spy Hunter DNA present: vertical auto-scroll, `SCROLL_POSITION_BONUS` (move up = go faster),
  tube walls, debris cloud hazard zones, bonus rounds between stages. Missing: weapons van, civilian
  penalty, branching paths, mission structure.
- Scene data is passed via `scene.start(key, data)` / `init(data)`; `BootScene` stores a `MusicPlayer`
  in `this.registry` under `'music'`; `GameScene` ↔ `HudScene` communicate via `gs.events.emit(...)`.
- `Player` is constructed fresh in `GameScene.create()` and `BonusRoundScene.create()`, so all powerups
  are wiped at every stage transition.
- SFX are played at ~20 call sites with hardcoded volumes via `this.sound.play(key, { volume })`,
  guarded by `this.cache.audio.exists(key)`.

### Known pre-existing bugs (all fixed by the end of Phase 8)

- ~~`GameOverScene.handleEnter()` restarts with `PLAYER_LIVES` and no `character`, dropping the chosen character.~~ **Fixed in Phase 0** via `startRun()`.
- ~~`StageClearScene.advance()` runs a bonus round whenever `nextStage < STAGES.length`; the comment says "not before the final stage" but the bonus round does run before the final stage.~~ **Fixed in Phase 8** (`nextStage < STAGES.length - 1`).
- ~~`InstructionsScene.js` hardcodes "Survive all 4 stages" and manual enemy/powerup lists.~~ **Fixed in Phases 2/3/8** (config-generated stage count, rosters, controls and goals).
- ~~`HudScene.js` hardcodes 4 powerup keys/labels/colors/config keys.~~ **Fixed in Phases 4/8** (config-driven bars, `UiStyle` helpers).
- ~~`SoundGenerator.createSound()` is dead broken code (`arguments[3]` is undefined).~~ **Fixed in Phase 6** (offline synth rewrite).
- ~~`BONUS_SCORE_MULTIPLIER` is imported into `BonusRoundScene` but unused (an "x2" text is hardcoded).~~ **Fixed in Phase 8** (`awardPoints()` + generated label).
- ~~`SCORE_ENERGY` duplicates `POWERUP_TYPES.ENERGY.score`.~~ **Fixed in Phase 8** (constant removed).
- ~~`sfxDive` is generated but used for the rival-sperm *chase* entrance, not a dive behavior.~~ **Fixed in Phase 8** (renamed `sfxChase`).
- ~~`MusicPlayer` uses `setInterval` for note scheduling → timing jitter.~~ **Fixed in Phase 6**
  (25ms lookahead scheduler, notes scheduled against `ctx.currentTime`).
- ~~`sfx...` volumes are inconsistent across scenes; no music/SFX volume separation or mute.~~ **Fixed in Phase 6** (`AudioManager` buses + persisted settings).

### Baseline state (as of Phase 0 start)

The uncommitted work present during planning was committed by the user as `3b9bc0b`
("graphic enhancements"), leaving a clean tree. **Re-run `git status` before starting any phase**
and never revert or clobber user changes.

## 3. Phase dependency graph

```
Phase 0  Architecture foundation
   │
   ├──> Phase 1  Star ratings & meta progression
   │       │
   │       └──> Phase 2  More levels & visual theming
   │               │
   │               ├──> Phase 3  Enemies ──┐
   │               └──> Phase 4  Powerups ─┴─> Phase 5  Boss & finale
   │
   ├──> Phase 6  Sound overhaul   (isolated; can run in parallel with 1–5)
   └──> Phase 7  Graphics polish  (mostly relies on Phase 2 theming + Phase 0 Fx)
                                      │
                                      └──> Phase 8  Fixes & docs
```

**Rule:** each phase must leave the game buildable and playable (`npm run build` + a manual playthrough)
so work can be handed between models at any phase boundary.

## 4. Phase 0 — Architecture foundation (START HERE)

**Objective:** introduce the shared infrastructure every later phase depends on, without changing
gameplay behavior. Refactors must be behavior-preserving; the game should play identically afterward.

### New files

| File | Responsibility |
|---|---|
| `src/utils/SaveManager.js` | localStorage wrapper: best stars/time/score per stage, high-score table, unlocked stages/characters, settings (music volume, SFX volume, mute, reduced effects, difficulty), cumulative stats. Provide `load()`, `save()`, typed getters/setters, schema versioning, and a safe fallback when storage is unavailable (private mode / quota). |
| `src/utils/AudioManager.js` | Owns music & SFX gain buses; `playSfx(key, opts)` with voice limiting, throttling, ducking of music under big SFX; `setMusicVolume()`, `setSfxVolume()`, `setMute()`, `crossfadeTo(track)`; reads/writes settings via `SaveManager`; exposed through `registry` like the existing `music` object. Replace hardcoded `this.sound.play(...)` / `this.cache.audio.exists(...)` call sites. |
| `src/utils/Fx.js` | Shared "juice" helpers: floating score/combo text, shockwave rings, hit-stop, camera flash/shake presets, damage numbers, star-burst particles. Purely additive; no gameplay logic. |
| `src/utils/StageTheme.js` | Generate per-stage background tiles, parallax layers, and wall style from stage config; apply the stage palette (including the currently unused `bgColor`). Called from `GameScene.create()`. |
| `src/utils/SpawnDirector.js` | Wave/formation spawner driven by stage config; replaces `GameScene.spawnEnemy()`'s single random spawn and hardcoded stage-index availability. Phase 0 delivers the interface + a default implementation that reproduces current spawn behavior exactly. |
| `src/scenes/OptionsScene.js` | Volume sliders, mute toggle, reduced-effects toggle, difficulty, reset-save. Reachable from `TitleScene`. |
| `src/scenes/StageSelectScene.js` | Level map showing best stars/times, replay any cleared stage. Reachable from `TitleScene`. |

### Refactors

- `src/config.js`: introduce a **data-driven stage schema** —
  `{ name, color, bgColor, length, parTime, theme, enemyPool (weighted), spawnRules, hazards, musicTrack, boss, starCriteria }`.
  Keep the 4 existing stages working, mapped into the new schema. Replace index-based difficulty
  arithmetic with per-stage values (so extending to 10 stages doesn't produce absurd scroll/spawn rates).
  Extend `ENEMY_TYPES` / `POWERUP_TYPES` with optional behavior fields; keep existing shape/keys intact.
- `src/main.js`: register any new scenes; instantiate `SaveManager` + `AudioManager` in `BootScene` and
  store in `registry` (keep `registry.get('music')` working during transition).
- **Run state**: add a run-state object in `registry` (character, lives, score, stars, active powerups,
  upgrades, totalTime) so buffs and unlocks survive stage transitions. Wire `GameScene.init()`,
  `StageClearScene`, `BonusRoundScene`, and `GameOverScene` to read/write it instead of only `init(data)`.
- `src/utils/SoundGenerator.js`: remove the dead `createSound()` helper. No new sounds yet (Phase 6).
- `src/utils/MusicPlayer.js`: keep as the low-level synth; let `AudioManager` own buses/volume/crossfade.
  Do **not** rewrite its scheduler yet (Phase 6).

### Phase 0 acceptance criteria

- [ ] `npm run build` succeeds with no new warnings/errors.
- [ ] Full playthrough (4 stages + bonus rounds + win and lose paths) behaves identically to baseline.
- [ ] Settings survive a page reload; storage-disabled browsers don't crash boot.
- [ ] No `localStorage` calls outside `SaveManager.js`; no direct `sound.play()` outside `AudioManager.js`.
- [ ] `STAGES`, `ENEMY_TYPES`, `POWERUP_TYPES` are the single source of truth; no stage-index
      arithmetic left for difficulty in `GameScene`.
- [ ] `InstructionsScene` and `HudScene` still work with the extended config shapes (full de-hardcoding
      is Phase 8, but nothing may break).
- [ ] Mobile touch controls still work (`TouchControls.js` untouched).
- [ ] Pre-existing uncommitted files remain untouched.

## 5. Phase 1 — Star ratings & meta progression

- New `src/utils/Rating.js`: 1–3 stars from **clear time vs par, kills, no-hit/accuracy, energy
  collected, powerups used**, thresholds from per-stage `starCriteria` in config. Keep "1 star = clear".
- `StageClearScene`: animated star-by-star reveal with escalating chime SFX + particle burst; show
  "next star needs X" so the rating is actionable.
- Rate the final/boss stage too (insert a clear summary before the egg/victory); show **total stars**
  on the win screen.
- Persist best stars/times via `SaveManager`; surface on title, stage intro card, and stage select.
- Stars unlock rewards (recommended default: extra life at 3★, bonus-round entry, cosmetic
  skins/characters) but **do not gate progression**.
- `HudScene`: progress indicator toward the next star during play.

**Acceptance:** stars visible and correct across stages, persisted across reload, no progression gating,
bonus-round/final-stage flows unaffected.

## 6. Phase 2 — More levels & visual theming

- Expand 4 → **8–10 stages** (anatomy-flavored journey): The Uterus → The Narrows → Cervical Canal →
  Antibody Alley → Cilia Rapids → Fallopian Tube → The Gauntlet → Ovarian Approach → The Egg (boss).
  Distinct palette, `bgColor` applied, generated background tile, wall style, hazard mix, enemy pool,
  length/par time, star criteria, music variation per stage.
- `StageTheme.js`: 2–3 parallax layers (cells, motes, light shafts, distant tissue) scrolling at
  fractions of `effectiveScrollSpeed`; organic membrane walls with cilia animation and scrolling texture.
- Animated stage intro card (name, number, par time, best stars); `StageSelectScene` fully wired.
  **Phase 2 delivered:** 9 stages, paginated `StageSelectScene` (5 rows/page), procedural
  `bgTile_<theme>` textures, `motes` parallax, and animated stage intro/walls. Music variations
  were deferred to Phase 6; all stages still use `musicTrack: 'game'`.
- `SpawnDirector` fully implements weighted waves, formations, breather beats, pacing curves.

**Acceptance:** all stages completable, distinct visuals, difficulty curve sane (no unbounded linear
scaling), `InstructionsScene` stage count still accurate or generated.

## 7. Phase 3 — Enemies

- Extend `ENEMY_TYPES` with `movement` (drift, zigzag, chase, sine, formation, orbit, dive-bomb),
  `attack` (aimed, spread, burst), `onDeath` (split, bullet burst, guaranteed drop), `armor`,
  `telegraph`, `weight`, `minStage`.
- New enemies: Cilia Turret (stationary spread fire), Macrophage (tanky, splits), Virus Swarm
  (formation swarmers), Spermicide Drone (hazard trails), plus Spy Hunter nods — **Friendly Cells**
  (non-hostile "civilians" penalized if shot) and a **Supply Pod / weapons van** for a temporary
  special weapon.
- Telegraphing, death animations, HP pips for tanks, damage flash, score popups via `Fx.js`.
- `Enemy.js` becomes behavior-driven from config rather than `if (this.config.zigzag)` chains.

**Acceptance:** every enemy type spawns correctly via `SpawnDirector`, pooled/recycled (no leaks),
`InstructionsScene` enemy list generated from config, mobile performance holds.

**Phase 3 delivered:** 10 config-driven types, procedural textures/animations, armor/telegraph/HP
pips/death effects, civilian penalty, weapon-pod grant, split/burst/trail behaviors, and a
config-generated Instructions roster. `Supply Pod` currently grants `tripleShot`; Phase 4 can
extend it into a run-persistent weapon upgrade.

## 8. Phase 4 — Powerups

- Add: 1-up, screen-clear shockwave, x2 score multiplier, energy magnet, piercing laser, homing shot,
  reflecting shield, bullet-time/slow, run-persistent weapon upgrade from the Supply Pod.
- Upgrade levels (triple → five-way), stacking timers, carry-over across stages via run state,
  HUD icons generated from `POWERUP_TYPES` instead of 4 hardcoded bars.
- Make Lucky's drop chance and Brainiac's duration/score specials apply generically through config
  instead of `characterId` string checks in `GameScene`.

**Acceptance:** all powerups collectible, timers shown in HUD, buffs survive stage transitions,
character specials still correct, no pooled-object leaks.

**Phase 4 delivered:** 13 powerups, 8 new icons, weighted drops, `applyPowerup()` generic effect
resolution, `syncPowerups()` carry-over (continuous 250ms snapshot), config-driven stacked HUD bars,
`special()` generic character specials, and `Player.weaponLevel` (single/triple/five-way) driven by
the Supply Pod. Phase 5 then filled `STAGES[4].boss` / `STAGES[8].boss` with `BOSSES` configs.

## 9. Phase 5 — Boss & fertilization finale

- `src/entities/Boss.js` + boss phase within `GameScene` (or `BossScene.js`): **"The Ovum Guardian"** —
  giant immune-system entity, segmented HP bar, 3 phases, telegraphed attacks (radial spreads,
  sweeping cilia lasers, spawned adds, mucus walls), destructible weak points; a mini-boss on an
  earlier stage to reuse the system.
- Boss HP bar in `HudScene`; boss SFX + dedicated music track; hit-stop on phase transitions.
- On defeat: multi-stage explosion → egg becomes vulnerable → **fertilization cinematic** (camera zoom,
  particle burst, zygote formation, heartbeat) → victory summary with total stars, time, high-score entry.

**Acceptance:** boss beatable with each character, finale reachable from both normal play and stage
select, victory/game-over flows intact.

**Phase 5 delivered:** `BOSSES` config, `Boss.js` (phases/attacks/weak points), procedural boss
textures/anims, boss-phase integration and colliders, multi-stage defeat explosions, segmented HUD
bar, and `GameScene.startFertilization()`. `BOSSES[].musicTrack` remains `'game'` — Phase 6 supplies
the dedicated boss track; no new SFX were added.

## 10. Phase 6 — Sound overhaul (isolated; parallelizable)

- Synth helper (ADSR envelopes, filtered noise, layered tones via `OfflineAudioContext`) for ~20 richer
  SFX: punchier shoot, non-lethal hit, armor clink, shield absorb, boss charge/fire/death, star chimes,
  stage-clear fanfare, menu move/select, 1-up, combo tick, warning siren.
- `MusicPlayer`: replace `setInterval` with **lookahead scheduling** off `ctx.currentTime`; 6–8 track
  variations (per-stage key/tempo/pattern + boss + stage-clear/victory stingers); smooth crossfades;
  dynamic intensity layers (extra drums/arp when boss HP low or lives low).
- Original driving bass ostinato in the spirit of the Spy Hunter / "Peter Gunn" feel — **do not copy
  the copyrighted melody**.
- Autoplay user-gesture handling, mute/volume persistence, music ducking under big SFX.
- ~~**Phase 6 must verify the temporary dev mute**~~ **Done in Phase 6:** the mute was cleared at
  the start of the phase and volumes restored to defaults. `AudioManager` storage-event sync keeps
  mute/volume changes consistent across tabs.

**Phase 6 delivered:** 21 SFX via an offline synth helper (ADSR/filtered noise/layered tones),
lookahead Web Audio scheduling, `gameUterus`/`gameCanal`/`gameGauntlet` variants + `bonus`/`boss`
tracks, an original driving bass ostinato, `setMusicIntensity()` dynamic layers, `duckKeys`,
`crossfadeTo()` transitions, and new SFX wiring across scenes/entities. `stage.musicTrack` and
`BOSSES[].musicTrack` now point at distinct tracks.

**Acceptance:** no audible jitter, volumes/mute persist, no console errors when audio context is
suspended by tab blur (`visibilitychange` handler in `main.js` must keep working).

## 11. Phase 7 — Graphics polish & performance

- `ADD`-blend glow on bullets/pickups, player wake/bubble trail, multi-color explosions + shockwave
  rings, damage vignette, optional CRT scanline overlay, combo meter, consistent UI typography/color
  system, victory cinematic polish.
- "Reduced effects" setting honored on mobile; all textures generated once at boot; particle counts
  capped; avoid per-frame `Graphics.clear()` redraws where tileSprites suffice.

**Acceptance:** stable frame rate on desktop and mobile touch, `reduced-effects` toggle visibly works.

**Phase 7 delivered:** additive glow textures/halos, player bubble trail, `Fx.deathBurst`/
`damageFlash`/`glow`/`count()`, damage vignette + chromatic flash, CRT scanlines, combo meter,
`UiStyle.js`, and victory cinematic/egg glow polish — all gated by `reducedEffects`.

## 12. Phase 8 — Fixes & docs

- Fix every bug in §2; generate `InstructionsScene` content from `config.js`; update `README.md` with
  new structure, features, controls, and commands; final `npm run build` + `npm run package` smoke test.

**Phase 8 delivered:** bonus-round scheduling fix before the final stage, `BONUS_SCORE_MULTIPLIER`
applied to all bonus awards with config-driven base scores, `SCORE_ENERGY` unified with
`POWERUP_TYPES.ENERGY.score`, `sfxDive` → `sfxChase` rename, `UiStyle` adoption in HUD/Instructions,
config-generated Instructions content (controls, rosters, counts, goals, specials), rewritten README,
and final build/package/browser smoke tests. **Roadmap complete.**

## 13. Cross-cutting conventions for every model

1. **Config is the single source of truth.** New content = new data in `config.js`, not new hardcoded
   switch statements in scenes.
2. **Persistence only through `SaveManager`; audio only through `AudioManager`; visual juice through `Fx`.**
3. Keep scenes communicating via `registry`/`scene.start(key, data)` and `gs.events.emit(...)` —
   don't introduce a new state framework.
4. Preserve procedural asset generation at boot (`BootScene` → `generateTextures`, `generateSounds`,
   `MusicPlayer.init`); no per-frame texture generation.
5. Reuse existing pooled groups (`playerBullets`, `enemyBullets`, `enemies`, `collectibles`,
   `debrisClouds`) with `getFirstDead()`; don't create unbounded sprites in `update()`.
6. Preserve mobile support: `TouchControls` reads `dirX`/`dirY`/`isFiring`; `Player.handleInput()`
   merges it. New input (options, stage select) needs pointer/touch equivalents.
7. Don't touch pre-existing uncommitted user work.
8. **End every phase by updating `PROGRESS.md` and the phase's `reports/*.md`, then running
   `npm run build` and a manual playthrough.**

## 14. Open decisions (defaults proposed; Phase 0 does not depend on them)

| # | Decision | Recommended default |
|---|---|---|
| 1 | Asset strategy: 100% procedural vs. authored art/audio | Procedural for gameplay; optional authored art for boss/title only |
| 2 | Spy Hunter fidelity | Include weapons van + civilian penalty; defer branching tube forks |
| 3 | Star gating | Purely score/unlocks — never gate level progression |
| 4 | First implementation slice | Foundation (Phase 0) + Phase 1 |
| 5 | "More levels" scope | 8–10 authored stages; defer endless / New Game+ |

Record any decision made in `PROGRESS.md` → "Decisions log" so later models see it.

## 15. Bugs Noticed during gameplay
1. Transition Challenge:  The gate challenge screens in between levels has an issue.  Bullets do not kill the turrets.
2. 