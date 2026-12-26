# Happy Sperm — Progress

> **Live status dashboard for a multi-model setup.** Any model starting work should read this file
> first, then the current phase's report in `reports/`, then `PHASES.md` for the full spec.
>
> Last updated: 2026-12-26

## Overall status

**ROADMAP COMPLETE — PHASES 0–8 DONE (verified): foundation, star ratings, 9 stages, enemies, powerups, boss finale, sound overhaul, graphics polish, final fixes and docs.**

> **Audio restored in Phase 6:** the temporary dev mute (`settings.muted = true`, set at the user's
> request during Phase 2) was cleared at the start of Phase 6. Audio is now unmuted with default
> volumes (`musicVolume 0.35`, `sfxVolume 1`). `AudioManager` storage-event sync keeps all tabs in
> agreement on mute/volume changes.

- Docs relocated from `/Users/jonathanwheat/.opencode/plan` into this repo's `docs/` so every model
  working in the repo can see them (relative links between docs are unchanged).
- Phase 0 delivered: `SaveManager`, `AudioManager`, `RunState`, `Fx`, `StageTheme`, `SpawnDirector`,
  `OptionsScene`, `StageSelectScene`, data-driven stage schema, run-state wiring, and full
  audio/persistence call-site migration. Details: `reports/phase-0-architecture-status.md`.
- Phase 1 delivered: `Rating.js` points-based multi-criteria stars, persisted best stars/times,
  animated star reveal with chimes/particles, live HUD star progress, stage intro card, final-stage
  rating summary, top-5 high-score table, career stars on title/stage select, 3★ extra-life reward,
  and `SaveManager` multi-tab sync. Details: `reports/phase-1-star-ratings-status.md`.
- Phase 2 delivered: 9 stages with distinct palettes, procedurally generated background tiles,
  2–3 parallax layers per stage, organic cilia walls, weighted enemy pools, wave/formations with
  breather pacing, paginated stage select, animated stage intro card, and config-driven
  stage count in Instructions. Details: `reports/phase-2-levels-theming-status.md`.
- Phase 3 delivered: config-driven enemy behaviors, 6 new enemy types with procedural textures and
  animations, armor/telegraph/HP pips/death effects, Spy Hunter-style civilians and weapon pods,
  split/burst/trail death behaviors, and a config-generated Instructions roster.
  Details: `reports/phase-3-enemies-status.md`.
- Phase 4 delivered: 8 new powerups (1-up, shockwave, x2 score, magnet, piercing laser, homing,
  reflect, bullet time), run-persistent weapon upgrades via the Supply Pod, stacking/upgrade shot
  levels, buff carry-over across stages and bonus rounds, config-driven HUD bars, and generic
  character specials. Details: `reports/phase-4-powerups-status.md`.
- Phase 5 delivered: `Boss.js` with 3-phase HP/telegraphed attacks/weak points, mini-boss and
  final boss configs, procedural boss textures/animations, segmented HUD boss bar, and a
  fertilization cinematic leading into the rated finale. Details: `reports/phase-5-boss-status.md`.
- Phase 6 delivered: unmuted audio, 21 procedural SFX via an offline synth helper (ADSR, filtered
  noise, layered tones), lookahead Web Audio music scheduling, 3 gameplay track variations + bonus
  + boss tracks, dynamic intensity layers, crossfades, ducking, and new SFX wiring across
  scenes/entities. Details: `reports/phase-6-sound-status.md`.
- Phase 7 delivered: additive bullet/pickup glow, player bubble trail, two-color death explosions,
  damage vignette + chromatic flash, CRT scanline overlay, combo meter, shared `UiStyle` constants,
  and victory cinematic/egg glow polish — all gated by `reducedEffects` with capped particle counts.
  Details: `reports/phase-7-graphics-status.md`.
- Phase 8 delivered: bonus rounds no longer run before the final stage, bonus-round scoring uses
  `BONUS_SCORE_MULTIPLIER` (base awards in config), `SCORE_ENERGY` removed in favor of
  `POWERUP_TYPES.ENERGY.score`, `sfxDive` renamed to `sfxChase` to match its chase-entrance use,
  `HudScene`/`InstructionsScene` adopted `UiStyle`, Instructions content fully config-generated
  (controls, counts, goals, specials), and the README now documents the final structure, features,
  controls and commands. Details: `reports/phase-8-fixes-status.md`.
- Current phase: **none — all phases complete**
- Next action: none required. Any future work should start from `PHASES.md` §13 (conventions) and
  add a new phase/report rather than editing completed phase records.
- Blocker: none.

## Phase table

| Phase | Name | Status | Depends on | Report |
|---|---|---|---|---|
| 0 | Architecture foundation | **DONE (verified)** | — | `reports/phase-0-architecture-status.md` |
| 1 | Star ratings & meta progression | **DONE (verified)** | 0 | `reports/phase-1-star-ratings-status.md` |
| 2 | More levels & visual theming | **DONE (verified)** | 1 | `reports/phase-2-levels-theming-status.md` |
| 3 | Enemies | **DONE (verified)** | 2 | `reports/phase-3-enemies-status.md` |
| 4 | Powerups | **DONE (verified)** | 2 | `reports/phase-4-powerups-status.md` |
| 5 | Boss & fertilization finale | **DONE (verified)** | 3, 4 | `reports/phase-5-boss-status.md` |
| 6 | Sound overhaul | **DONE (verified)** | 0 (parallelizable) | `reports/phase-6-sound-status.md` |
| 7 | Graphics polish & performance | **DONE (verified)** | 0, 2 (mostly) | `reports/phase-7-graphics-status.md` |
| 8 | Fixes & docs | **DONE (verified)** | 7 | `reports/phase-8-fixes-status.md` |

Status vocabulary: `NOT STARTED` · `IN PROGRESS` · `BLOCKED` · `DONE (verified)`.
`DONE` requires `npm run build` + a manual playthrough, plus the phase report's acceptance
criteria checked off.

## Current phase detail

**Phase 8 — Fixes & docs: DONE (verified).** Final baseline bugs fixed, Instructions content fully
config-generated, `README.md` brought up to date, and the final `npm run build` + `npm run package`
smoke tests passed. No further phases remain.

- Changes: `config.js`, `StageClearScene.js`, `BonusRoundScene.js`, `GameScene.js`, `Enemy.js`,
  `SoundGenerator.js`, `HudScene.js`, `InstructionsScene.js`, `README.md`, `docs/`
- Full checklist + acceptance criteria: `reports/phase-8-fixes-status.md`
- `POWERUP_CONFIG_KEYS` had no remaining references (removed by earlier phases); no action needed.

## Change log

| Date | Change |
|---|---|
| 2026-12-23 | Explored full codebase (~4,800 lines). Produced the phased enhancement plan in conversation. Created `PHASES.md`, `PROGRESS.md`, `reports/phase-0-architecture-status.md`, and `reports/_status-report-template.md`. No source files modified. |
| 2026-12-23 | Moved the four docs into `docs/` in the repo; baseline user work was committed as `3b9bc0b` ("graphic enhancements"), leaving a clean tree. Build mode enabled; Phase 0 started. |
| 2026-12-23 | **Phase 0 complete.** Added 9 new files (`SaveManager`, `AudioManager`, `RunState`, `Fx`, `StageTheme`, `SpawnDirector`, `OptionsScene`, `StageSelectScene`, `phase-1` report), refactored `config.js` to a data-driven stage schema, migrated all SFX/music and persistence call sites, wired run state across all scene transitions, added dev-only `window.__game` for scripted verification, and updated `README.md`. `npm run build` clean (pre-existing Phaser chunk-size warning only); browser smoke tests of all scene flows passed with zero console errors. Created `reports/phase-1-star-ratings-status.md` for the next phase. |
| 2026-12-23 | **Phase 1 complete.** Added `Rating.js` points-based multi-criteria ratings, `RATING`/`SCORE_STAR_BONUS` config, rating stat counters, `finalizeStage()`/`recordRating()` in `GameScene`, redesigned `StageClearScene` (star reveal + chimes + `Fx.starBurst` + objectives + finale variant), HUD star progress + intro card, `GameOverScene` top-5 high-score table + career stars, title/stage-select career stars, `sfxStar` chime, 3★ extra-life reward, and `SaveManager` storage-event sync for multi-tab safety. `npm run build` clean; browser tests covered 1★/2★/3★, finale summary, victory/lose screens, bonus-round handoff, and persistence across a fresh page load with zero console errors. Created `reports/phase-2-levels-theming-status.md`. |
| 2026-12-23 | **Phase 2 complete.** Expanded `STAGES` to 9 themed stages with bounded monotonic tuning; added procedural `bgTile_<theme>` textures + `motes` tile, 2–3 parallax layers (1 with reduced effects), organic cilia walls with layered glow, animated stage intro card, paginated `StageSelectScene` (2 pages), weighted enemy pools, `SpawnDirector` waves/formations/breathers, and config-driven stage count in `InstructionsScene`. Muted audio at user request (`muted: true`) and added `AudioManager` storage-event sync so the mute applies across tabs; no sound/music content changed. `npm run build` clean; browser tests covered all 9 tiles, pagination, waves, reduced effects, stage-clear/bonus/finale/victory flows and zero console errors. Created `reports/phase-3-enemies-status.md`. |
| 2026-12-23 | **Phase 3 complete.** Rewrote `Enemy.js` as a config-driven behavior system; added 6 enemy types (Cilia Turret, Macrophage, Virus Swarm, Spermicide Drone, Friendly Cell, Weapon Pod) with procedural textures/animations; armor deflection, telegraphs, HP pips, death particles/shockwaves/score popups; split/burst/guaranteed-drop/hazard-trail death behaviors; civilian penalty, weapon-pod weapon grant, special spawns and behavior-specific formations; config-generated Instructions roster. `npm run build` clean; browser tests covered all 10 enemy types, armor, civilian/pod interactions, split/burst/trail, spawn-director specials, Instructions, and stage-clear/bonus/finale/victory flows with zero console errors; mute stayed active. Created `reports/phase-4-powerups-status.md`. |
| 2026-12-23 | **Phase 4 complete.** Added 8 powerups with procedural icons, instant/timed effect resolution, weighted drops, x2 scoring, magnet/homing/pierce/reflect/bullet-time effects, shockwave screen clear, 1-up, run-persistent weapon upgrades (single→triple→five-way) from the Supply Pod, config-generated stacked HUD bars, buff carry-over across stages/bonus rounds via continuous run-state sync, and generic character-special lookups. `npm run build` clean; browser tests covered all 13 powerups, weapon upgrade, five-way fire, carry-over, character specials, Instructions layout, and finale/victory flows with zero console errors; mute stayed active. Created `reports/phase-5-boss-status.md`. |
| 2026-12-23 | **Phase 5 complete.** Added `BOSSES` config + `Boss.js` (phases, telegraphed radial/sweep/aimed/adds/wall attacks, orbiting weak points, vulnerability windows), procedural boss textures/animations, mini-boss on Cilia Rapids and the Ovum Guardian on The Egg, boss-phase integration in `GameScene` (colliders, damage, defeat explosions), segmented HUD boss bar with phase indicator, and a fertilization cinematic (zoom, bursts, zygote pulse) before the rated finale. `npm run build` clean; browser tests covered boss textures/anims, HP bar/phases, weak points, defeat → cinematic → finale → victory, mini-boss → stage clear → bonus → next stage, all 5 characters, and stage-select entry, with zero console errors; mute stayed active. Created `reports/phase-6-sound-status.md`. |
| 2026-12-24 | **Phase 6 complete.** Unmuted audio and restored default volumes; rewrote `SoundGenerator.js` with an offline synth helper (ADSR/filtered noise/layered tones) and 21 SFX; rewrote `MusicPlayer.js` with lookahead Web Audio scheduling, 3 gameplay variations + bonus/boss tracks, an original driving bass ostinato, dynamic intensity layers and crossfade support; added `AudioManager.setMusicIntensity()` + duck keys; assigned per-stage/boss `musicTrack` values; wired new SFX and `crossfadeTo` across scenes/entities. `npm run build` clean; browser tests verified 21 SFX, scheduler advance, track switching, gameplay/boss/bonus/victory tracks, intensity, ducking, `visibilitychange` suspend/resume, volume persistence across page loads, boss SFX events, and all earlier flows with zero console errors. Created `reports/phase-7-graphics-status.md`. |
| 2026-12-24 | **Phase 7 complete.** Added `glow`/`bubble`/`scanline`/`vignette` textures, additive bullet halos and collectible halo sprites, player wake particle trail, `Fx.deathBurst`/`damageFlash`/`glow`/`count()` with reduced-effects scaling, damage vignette + chromatic flash, CRT scanlines, combo meter (2.5s decay, HUD text/bar), `UiStyle.js` shared colors/fonts, and victory cinematic + egg glow polish. All effects honor `reducedEffects`; textures generated once at boot. `npm run build` clean; browser tests verified effects-on/off differences, combo/damage feedback, reduced-effects particle caps, and mini-boss → clear → bonus → final boss → finale → victory flows with zero console errors; audio stayed unmuted. Created `reports/phase-8-fixes-status.md`. |
| 2026-12-25 | **Music cue overhaul (user request).** Replaced the constantly looping gameplay track with Spy Hunter-style drop-in themes: `MusicPlayer` now supports finite arranged songs (intro/riffs/break/finale/outro, note lengths, filtered detuned voices, chord stabs, claps/toms) and 3 new 30s tracks (`themeTurbo`, `themeOneUp`, `themeDouble`); `AudioManager` gained `playMusicCue`/`cancelMusicCue` with a dedicated `cueBus` for scheduled fade in/out; `MUSIC_CUES` + `STAGES[].cuePowerup` (3 each) drive one cue per stage, with a guaranteed designated pickup and a `THEME: …` HUD message. Boss arrival also starts a 30s cue. Title/bonus/victory/game-over music unchanged. `npm run build` clean; browser tests verified silent gameplay, pickup-triggered themes, fade envelope, once-per-stage gating, boss cue, crossfade cancellation, scene-shutdown stop, volume/mute and zero console errors. Decision #6 recorded. |
| 2026-12-26 | **Stage-select music previews (user request).** Added `STAGES[].musicTrack` (9 distinct existing `TRACKS` entries, including the previously orphaned gameplay variations), let `AudioManager.playMusic()` forward opts so finite arranged themes can loop, and made `StageSelectScene.renderSelection()` switch the menu tune to the highlighted stage's theme. Gameplay stays silent/finite (Decision #6) — the preview is menu-only; Title still restores `title` on ESC. `npm run build` clean; browser tests covered track changes across selections/pages, cue-theme looping, ESC back to title, launch → GameScene music stop and zero console errors. |
| 2026-12-26 | **Phase 8 complete (final phase).** Fixed the bonus round running before the final stage (`StageClearScene.advance()` now skips it when `nextStage === STAGES.length - 1`), applied `BONUS_SCORE_MULTIPLIER` to every bonus award via `awardPoints()` with base scores in config (`BONUS_TURRET_HIT_SCORE`, `BONUS_TURRET_SCORE`, `BONUS_COMPLETE_SCORE`) and a generated `x2` label, removed `SCORE_ENERGY` in favor of `POWERUP_TYPES.ENERGY.score`, renamed `sfxDive` → `sfxChase` (and `playedDiveSound` → `playedChaseSound`) to match the rival-sperm chase entrance, adopted `UiStyle` helpers in `HudScene`/`InstructionsScene`, fully config-generated Instructions (controls incl. SHIFT specials / H·O·S keys / touch / ESC, section counts, boss/star goals, character specials), and rewrote `README.md` with final features, controls, commands and project structure. `npm run build` + `npm run package` clean; scripted browser playthrough (title → stage → clear → bonus → boss/finale → victory, lose → restart, no-bonus-before-final-stage) passed with zero console errors and audio unmuted. Decisions 1–5 recorded as shipped defaults. |

| 2026-12-26 | **Character-select portrait fix (user request).** The selector PNG is 1280×1115 (4 columns × 5 rows of 320×223), but `BootScene.js` loaded it with `frameHeight: 233`, producing only 16 frames: Tank/Brainiac portraits bled into the next row and Lucky's `sheetFrame: 16` didn't exist (it showed Happy). Changed `frameHeight` to `223` → 20 frames; all five `sheetFrame` values (0/4/8/12/16) now align with their rows at a consistent 320×223 size. Updated a stale sizing comment in `TitleScene.js`. No artwork edited. `npm run build` clean; browser check of all 5 characters showed correct frames/icons with zero console errors. |

| 2026-12-26 | **Character-select float/header overlap fix (user request).** The bouncing portrait's black frame covered the bottom ~10px of the icon next to the name at the top of its float (containers render in list order, so `setDepth` on children does not help). Moved the portrait's float range down 12px in `TitleScene.js` (`-cardH/2 + 142` → `+ 152`, same 10px bounce), leaving ~2.3px clearance below the icon and ~4.4px above the divider, and used `card.bringToTop(charIcon)` so the header icon always renders above the portrait. Verified at the highest float point for all 5 characters (correct frames/icons, zero overlap, zero console errors); `npm run build` clean. |

| 2026-12-26 | **Title-screen settings menu (user request).** The `OPTIONS (O)` / `STAGES (S)` links looked like `[O]`/`[S]` because the Bungee font draws parentheses as angular brackets. Replaced them with a procedurally generated `gear` texture (`TextureGenerator.js`) as a top-right button in `TitleScene.js` that opens a small right-aligned dropdown (OPTIONS / STAGES) with wide touch-friendly zones; clicking outside, ESC, or the gear again closes it. O/S keyboard shortcuts still open those scenes directly. Panel sized to clear the title/subtitle/career-stars text; `README.md` controls table and `InstructionsScene` controls text updated. Browser verification: gear toggle, both menu rows, outside click, ESC, O/S shortcuts and back-navigation all pass with zero console errors; `npm run build` clean. |

| 2026-12-26 | **Menu navigation polish (user request).** Replaced the rounded-cog `gear` texture with an 8-tooth angular/flat-topped cog (plus a new `closeIcon` texture) so the settings button no longer looks like a flower; the gear now morphs into an X cancel button while its menu is open. Added `src/utils/UiControls.js` with shared `createPillButton` / `createBackButton` (labelled back arrow in the top-left, ≥44px hit areas, hover + `sfxMenuSelect` feedback), following standard menu UX: a persistent back affordance, an explicit cancel/skip control, ESC as keyboard shortcut, and no "press any key" text. Replaced the old prompts in `OptionsScene` (`Tap or press ESC to go back`), `StageSelectScene`, `InstructionsScene` (`Press any key to return`), `BonusRoundScene` (`ESC to skip` → SKIP X button) and `GameOverScene` (`SPACE for title screen` → TITLE back button, with a pointer guard so it doesn't also restart the run). README controls/structure and `InstructionsScene` controls text updated. Browser verification: gear↔X morph, BACK buttons, ESC, SKIP, TITLE, and all scene handoffs pass with zero console errors; `npm run build` clean (40 modules). |

| 2026-12-26 | **Design polish Pass A (user request).** Foundations: `UiStyle.js` now owns design tokens (semantic colours, 4px spacing, radii, motion) and type roles — Bungee display, Audiowide numerics, Fredoka body, Rubik Wet Paint logo only. Removed every default-monospace/Oswald/Aladin usage and trimmed font loads (`index.html`, `BootScene.js`). Added Phaser `Scale.FIT` + centered canvas and a styled page backdrop (`main.js`, `index.html`). Rebuilt `UiControls.js` with shared `drawPanel` and primary/secondary/ghost `createPillButton` variants. Stage walls now use a palette mixed toward the stage background with the accent reserved for a crisp rim/cilia and symmetric tube targets (`StageTheme.js`, `GameScene.js`); dark contours added to player/rival-sperm sprites (`TextureGenerator.js`). HUD rebuilt (`HudScene.js`): 54px solid bar with fade, score/best left, stage name + live 3-star rating + progress centre, timer + lives (icon×count) right, icon+label powerup chips, combo chip, zone warning pill, single-bar boss HP with phase notches, scrim-backed toasts, redesigned intro card, and no duplicate stage-name message. `GameOverScene` rebuilt as a shared results screen: hero score number, TIME / CAREER STARS chips, rounded Top Swimmers table, primary SWIM AGAIN + secondary TITLE, softer egg glow, fallen-sperm art on loss, and tap-anywhere restart removed. Browser-verified Title, stages 1/2/5, boss phase, HUD extras, Stage Clear, Game Over lose+win; zero console errors; `npm run build` clean. Remaining polish is tracked in the design polish plan (Pass B menus/results/Bonus/Title card; Pass C art/a11y/motion). |

| 2026-12-26 | **Design polish Pass B (user request).** Menus/results/Bonus Round migrated to the new design system. `TitleScene`: full-width black portrait band that blends the illustrated frame, Bungee name in character colour, single-accent stat pips, career-stars/BEST chips, PLAY primary + HOW TO PLAY secondary, 44px gear zone, kit menu panel (340×460 card, 8px float). `OptionsScene`: AUDIO/GAMEPLAY panels with inline label/slider/value rows, toggle + difficulty rows, helper line under Reduced Effects, shared selection outline, reset-save confirm modal (Cancel/Reset), auto-save footer. `StageSelectScene`: selected-stage preview card (palette thumbnail, kicker/name, music cue, stars/best/par or lock hint), stage-colour accents, lock glyph + unlock hint, larger stars, pill pagination buttons, star-total chip. `InstructionsScene`: two tabs ("Enemies & Controls" / "Power-ups") with gold active pill, ≥12px text, aligned enemy points/tags/HP, 13 power-ups in two columns, shared footer. `StageClearScene`: veiled backdrop, kicker/title/badge header, pop-in stars, rounded stats + objectives cards, TOTAL SCORE / LIVES / STARS chips, NEXT line, readable prompt. `BonusRoundScene`: stage-themed backdrop + motes, muted wall body + accent rim, gameplay-height HUD (BONUS SCORE / BONUS ROUND + DOUBLE SCORE / ×2), intro banner, first wave visible immediately, SKIP button under HUD top-right, shared-panel result overlay. `UiControls` gained centred icon-only buttons + left/right arrows; TouchControls FIRE label 12px; Fx uses tokens. Browser-verified every screen plus scripted pointer checks (Cancel/RESET modal, Mute row, Title buttons, Stage Select pagination, Game Over flow); zero console errors; `npm run build` clean. Art pass/a11y/motion remain in the plan. |

| 2026-12-26 | **Design polish Pass C — glossy art pass, motion, a11y, copy, shipping (user request).** `ART-1`: new `src/utils/GlossSprites.js` generates all gameplay sprites at boot on Canvas2D with gradient-shaded volumes, specular highlights, dark contours, accent rim lights, glowing cores and expressive eyes (player static/6 swim/6 shield frames per character + default, rival sperm, white blood cell, antibody, mucus blob, cilia turret, macrophage, virus swarm, spermicide drone, friendly cell, supply pod, both bosses + weak point, 13 pickups, player/enemy bullets, egg, bonus turrets, rating stars) — matching the illustrated character sheets; `TextureGenerator.js` slimmed to background tiles, ambient FX, gear/close icons and animation registration. `ART-2`: four stage tile patterns + tinted bubble parallax layer; win egg redrawn glossy. `MOT-1`: `fadeInScene` / `transitionTo` helpers in `UiControls` (170ms out / 220ms in, honours reducedEffects, double-trigger guard) applied to all scenes/transitions. `A11Y-1`: locked-row text bumped to muted contrast, color-independent cues verified. `POL-1`: pluralised star hints, `BEST --`, `×2 Score`, `STAR POWER` spacing. `POL-2`: self-hosted woff2 fonts via `src/styles/fonts.css` + `src/assets/fonts/` (Google Fonts links/preconnect removed), dev error overlay removed from `index.html`, README updated. Verified: `npm run build` clean; browser checks for Title, menu tabs, stages, boss, Game Over win (glossy egg), fade transition handoff, zero console errors; `npm run package` zip rebuilt. |

| 2026-12-26 | **Title wordmark — "Bubbly" (user choice).** Tested four Canvas2D wordmark treatments (original plain Rubik Wet Paint, Bungee Gloss, Fredoka bubble letters, restyled candy-slim Rubik) on the live Title screen; user picked **Bubbly**. `src/ui/TitleLogo.js` now renders only the Fredoka 700 bubble wordmark (bob/tilt per letter, candy-pink gradient, plum contour, pink glow + highlights, sparkles/bubbles; 2× supersampled) and `TitleScene` always uses it. Removed the comparison variants/query param, dropped the Rubik Wet Paint woff2 + @font-face + Boot loader + `UI.fonts.logo`; README structure updated. `npm run build`/`package` clean; `dist` + zip rebuilt. |

| 2026-12-26 | **Character-select framing fix (user request).** Happy, Zip and Tank sat off-centre in the portrait band and had uneven empty space under the name. `TitleScene.js` now has a per-character `CHARACTER_LAYOUT` (dx/dy measured from the 320×223 sheet frames) so each portrait's visible art is horizontally centred and the gap below the name is uniform (~20px at rest) across all five characters; the float tween restarts from each character's tuned base position. The header now centres the whole [icon + name] group (full 290px icon frame + 8px gap) instead of centring the name alone. Verified with per-character zoomed screenshots: Happy, Zip, Tank, Brainiac and Lucky all centred with consistent spacing; `npm run build` clean. |

| 2026-12-26 | **Character-select layering + band fix (user follow-up).** Moving portraits up in the previous fix let their opaque 320×223 frame backdrops cross above the black band into the header and render over the name for Zip/Tank. `TitleScene.js` now builds per-character cropped, edge-faded portrait textures (`portrait_<id>`) from the sheet — cropped vertically around each character's artwork (+10px pad, 6px alpha fade on all four edges) and anchored at a fixed top inside the black band (`y=-178`, bob +4px) so the band/header stay clean and every character has the same gap under the name. Header layering fixed: portrait sprite is added first; character icon + name are added last and brought to top, so the logo + name always render above the character graphic. Verified with zoomed screenshots of all five characters. |

| 2026-12-26 | **Character-select header background (user follow-up).** The header behind the character icon + name now uses the same black window as the portrait band (rounded top corners, spanning from the card top down to the divider) instead of the purple card surface, so the whole area above the divider reads as one dark block and the icon tile blends into it. Verified with zoomed captures (Happy/Lucky etc.); `dist` + zip rebuilt. |

| 2026-12-26 | **Character-select mantra (user follow-up).** Removed the "Sir Swimsworth says:" attribution line. The quote is now a larger character mantra (Fredoka 17px bold italic, ~1.5× the old 13px) at the bottom of the card, highlighted in a rounded pill tinted/stroked with the selected character's ribbon colour (`drawMantra` in `TitleScene.js`). All five quotes fit on one line (max width 286px inside the 296px wrap) and the pill stays inside the card border. Verified with zoomed captures; `dist` + zip rebuilt. |

| 2026-12-26 | **Title-screen vertical balance (user request).** Rebalanced the Title layout so the spare gap under the card is shared evenly across the stack: logo centre 50→52, tagline 88→109, career chips 114→143, card centre 366→405 (top 175 / bottom 635), arrows follow the card centre, buttons 664→676, and swipe bounds updated to the new card range (160–640). Resulting gaps: ~16px top margin, 16px logo→tagline, 14px tagline→chips, 20px chips→card, 18px card→buttons, 21px bottom margin. Verified with full Title capture and bounds readout; `dist` + zip rebuilt. |

> When updating: append a row here with the date, phase, and what changed. Never delete prior rows.

## Decisions log

| # | Decision | Resolution | Date |
|---|---|---|---|
| 1 | Asset strategy | **Procedural gameplay assets as shipped.** All gameplay textures, SFX and music are generated at boot; the only authored art is the 3 character-select PNG sprite sheets (no authored boss/title art was added). | 2026-12-26 |
| 2 | Spy Hunter fidelity | **Weapons van + civilian penalty included** (Supply Pod / Friendly Cell); branching tube forks deferred. | 2026-12-26 |
| 3 | Star gating | **Purely score/unlocks** — stars grant an extra life at 3★ and per-star score bonus; level progression is never gated. | 2026-12-26 |
| 4 | First implementation slice | **Phase 0 + Phase 1** (foundation then star ratings) — completed first. | 2026-12-26 |
| 5 | "More levels" scope | **9 authored stages**; endless mode / New Game+ deferred. | 2026-12-26 |
| 6 | Music playback model | **Finite cues (Spy Hunter style).** Gameplay is silent by default; a themed powerup or boss arrival starts one 30s arranged theme, then music stops. No looping stage track. | 2026-12-25 |
| 7 | Art direction (design polish) | **Glossy.** Move gameplay/UI art toward the illustrated character-select style (character sheets are the benchmark); runtime-glossy vs hybrid illustrated sprites vs full set to be decided at ART-1. | 2026-12-26 |
| 8 | Design system | **Bungee (display) + Audiowide (numerics) + Fredoka (body); Rubik Wet Paint logo-only.** Semantic color/spacing/radius/motion tokens in `UiStyle.js`, shared controls in `UiControls.js`. | 2026-12-26 |
| 9 | Design polish menu/flow choices | **How to Play uses two tabs** (Enemies & Controls / Power-ups); **Stage Select adds a selected-stage preview card** (palette thumbnail, name, music cue, best/par or unlock hint) above the rows. | 2026-12-26 |
| 10 | Title wordmark | **Bubbly (Fredoka bubble letters) chosen** over Bungee Gloss and restyled Rubik Wet Paint variants. Rubik Wet Paint is no longer used or bundled — fonts are now Bungee, Audiowide, Fredoka only. | 2026-12-26 |

> When a decision is made, fill in the resolution + date here and update `PHASES.md` §14 if the
> default changed.

## Blockers / open questions

1. ~~Five open product decisions (`PHASES.md` §14)~~ — all five resolved as shipped defaults in
   the Decisions log above; none ever blocked a phase.
2. No other blockers (dev mute cleared in Phase 6). Roadmap complete.

## Known issues (baseline; fix in Phase 8 unless a phase touches the same code)

See `PHASES.md` §2 for the full baseline list — **all baseline bugs are now fixed**. Fixed in earlier
phases: `GameOverScene` restart bug (Phase 0), no persistence (Phase 0/1), `InstructionsScene` stage
count (Phase 2), `HudScene` hardcoded powerup keys (Phase 0/4 config shapes), `InstructionsScene`
enemy/powerup lists generated from config (Phase 3), `setInterval` music jitter (Phase 6), SFX volume
inconsistency + no mute/volume separation (Phase 6), dead `SoundGenerator.createSound()` (Phase 0/6
rewrite). Fixed in Phase 8: bonus round before the final stage, unused `BONUS_SCORE_MULTIPLIER`,
`SCORE_ENERGY` duplication, `sfxDive` name/usage mismatch, `HudScene` legacy inline styles, and
`InstructionsScene` controls/goal content. `POWERUP_CONFIG_KEYS` had no remaining references.
Boss/finale delivered in Phase 5. No known blocking issues remain (see phase reports for documented
non-blocking deviations, e.g. combo meter is display-only).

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
   current (Phase 8 was the final phase, so there is no next phase).
4. If blocked: set status `BLOCKED`, add an entry to "Blockers / open questions", and leave the phase
   report describing exactly what remains.
5. Keep `PHASES.md` as the spec (update only for scope changes); keep `PROGRESS.md` as the live status;
   keep `reports/` as the per-phase working record. Never rewrite history in the Change log.
