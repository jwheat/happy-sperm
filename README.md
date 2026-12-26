# Happy Sperm

A retro-style arcade shooter built with [Phaser 3](https://phaser.io/) and [Vite](https://vitejs.dev/).

## About

Happy Sperm is a vertically-scrolling arcade shooter where you guide a determined sperm through increasingly difficult stages. All gameplay assets — textures, sound effects, and music — are procedurally generated at runtime using the Canvas2D/Phaser Graphics APIs, Web Audio API, and a real-time chiptune synthesizer. No external asset files are required beyond the character-select sprite sheets; the UI fonts are self-hosted (OFL, Latin subsets) so the packaged game runs offline.

### Features

- Glossy procedural gameplay sprites (gradient shading, specular highlights, rim light, expressive eyes) generated at boot via Canvas2D, styled to sit alongside the illustrated character-select art
- Procedurally generated sound effects and 12 chiptune tracks with lookahead scheduling
- Spy Hunter-style music cues: gameplay is silent until an important pickup (1-Up, Speed Boost, x2 Score) or a boss arrives, then its own 30-second arranged theme fades in, plays once and stops
- 9 themed stages with increasing difficulty, parallax backgrounds, organic tube walls and their own stage-select music preview
- A multi-phase boss (the Ovum Guardian), a mid-game mini-boss (the Cilia Warden), and a fertilization finale
- Bonus rounds between stages (but not before the final stage), with doubled scoring
- Speed/position-based scoring system — move higher on screen to go faster
- 13 collectible power-ups, including shields, magnets, homing shots and run-persistent weapon upgrades
- 10 enemy types, including armored turrets, splitting macrophages, civilians and weapon pods
- 5 playable characters with stats, passive perks and SHIFT-activated specials
- HUD with score, timer, stage progress, combo meter, boss HP and live star-power progress
- Star ratings, saved best times, high scores, stage select, and an options screen
- Additive glow, particle trails, CRT scanlines, damage vignette and a death/combo feedback system (all honoring the "reduced effects" setting)
- Touch controls (joystick + fire button) for mobile; fully playable in any modern browser

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18+)

### Install

```bash
npm install
```

### Run (Development)

```bash
npm run dev
```

This starts a local Vite dev server with hot reload. Open the URL shown in the terminal (typically `http://localhost:5173`). In dev builds `window.__game` is exposed for scripted verification.

### Build for Production

```bash
npm run build
```

Output goes to the `dist/` directory.

### Preview Production Build

```bash
npm run preview
```

### Package for Distribution

```bash
npm run package
```

Builds and creates `happy-sperm-<version>.zip` in the repo root, ready for upload (e.g. to itch.io). Zip files are gitignored.

## Controls

| Input | Action |
|---|---|
| Arrow keys / WASD | Move |
| SPACE | Shoot |
| SHIFT | Character special (ZIP: Hyper Swim, TANK: Wall Breaker; others are passive) |
| Move toward the top of the screen | Scroll faster (score/speed bonus) |
| ENTER / SPACE | Start game, continue past a stage-clear screen, restart after game over (SPACE → title) |
| Gear (top-right of title) | Open the settings menu: Options / Stages (becomes an X to close) |
| BACK button (top-left) | Return to the previous screen on Instructions / Options / Stage Select |
| SKIP / TITLE buttons | Cancel a bonus round / return to the title from game over |
| H | How To Play (from the title screen) |
| O | Options directly (shortcut from the title screen) |
| S | Stage select directly (shortcut from the title screen) |
| ESC | Close the settings menu, go back, or skip a bonus round (keyboard shortcut) |
| Arrow keys / A, D | Cycle characters on the title screen; navigate menus and stage select |
| ESC | Back from Options / Stage Select; skip a bonus round |
| Touch | Drag the on-screen joystick to steer, tap FIRE to shoot, tap buttons/links for menus |

## Development / Multi-Model Handoff

The implementation roadmap and live status live in `docs/`:

- [`docs/PROGRESS.md`](docs/PROGRESS.md) — **start here**: live status, current phase, blockers, change log, decisions log, and how to hand off between models
- [`docs/PHASES.md`](docs/PHASES.md) — full phased spec, architecture conventions, and acceptance criteria
- [`docs/reports/`](docs/reports) — per-phase status reports plus a template for new ones

When finishing a phase, update `docs/PROGRESS.md` and that phase's report, then run `npm run build`
and a manual playthrough. All 9 phases of the roadmap are complete; `docs/PROGRESS.md` records the
final status and decisions.

## Tech Stack

- **Phaser 3.90** — game framework
- **Vite 7** — build tool / dev server
- **Vanilla JavaScript** — no framework, ES modules throughout

## Project Structure

```
index.html              # Page shell + page frame styles
vite.config.js          # Vite config
src/
  main.js               # Phaser game config & entry point
  config.js             # Game constants, STAGES, BOSSES, enemy/powerup/character defs, music cues
  styles/fonts.css      # Self-hosted @font-face (Bungee, Audiowide, Fredoka)
  assets/fonts/         # Latin woff2 subsets
  scenes/
    BootScene.js        # Procedural texture/sound generation & global services
    TitleScene.js       # Title screen & character select
    InstructionsScene.js  # Config-generated controls, enemy & powerup rosters
    OptionsScene.js     # Volume, mute, effects, difficulty, reset-save
    StageSelectScene.js # Paginated level map with best stars/times + music preview
    GameScene.js        # Core gameplay, scoring, powerups, boss phase, rating
    HudScene.js         # Score / timer / bars / combo / boss HP overlay
    StageClearScene.js  # Stage transition, star reveal & finale summary
    BonusRoundScene.js  # Bonus round
    GameOverScene.js    # Game over / victory screen
  entities/
    Player.js           # Movement, firing, SHIFT specials, powerup timers
    Enemy.js            # Config-driven enemy behaviors
    Boss.js             # Boss phases, attacks & weak points
    Bullet.js           # Pooled bullets (ADD-blend halo)
    Collectible.js      # Pooled pickups (with glow)
    DebrisCloud.js      # Environmental hazard zones
  ui/
    TitleLogo.js        # Glossy "Bubbly" title wordmark (Canvas2D, supersampled)
    TouchControls.js    # Mobile joystick & fire button
  utils/
    TextureGenerator.js # Background tiles, ambient FX + animation registration
    GlossSprites.js     # Glossy Canvas2D sprites (players, enemies, bosses, pickups, egg)
    SoundGenerator.js   # Procedural SFX via OfflineAudioContext
    MusicPlayer.js      # Real-time chiptune synth, TRACKS & arranged theme cues
    AudioManager.js     # Music/SFX buses, cues, volume & mute
    SaveManager.js      # localStorage: settings, records, unlocks, high scores
    RunState.js         # Transient per-run state in the game registry
    Rating.js           # Points-based 1–3 star evaluation
    SpawnDirector.js    # Stage-driven waves & formations
    StageTheme.js       # Per-stage palette / background / parallax / walls
    Fx.js               # Shared visual feedback helpers
    UiStyle.js          # Design tokens + text style helpers
    UiControls.js       # Pill buttons, panel primitive, scene transitions, back/cancel buttons
  images/               # 3 character-select PNG sprite sheets
docs/                   # PHASES.md, PROGRESS.md, reports/ (handoff docs)
dist/                   # Production build output (npm run build)
```
