# Happy Sperm

A retro-style arcade shooter built with [Phaser 3](https://phaser.io/) and [Vite](https://vitejs.dev/).

## About

Happy Sperm is a vertically-scrolling arcade shooter where you guide a determined sperm through increasingly difficult stages. All game assets — textures, sound effects, and music — are procedurally generated at runtime using the Phaser Graphics API, Web Audio API, and a real-time chiptune synthesizer. No external asset files required!

### Features

- Procedurally generated sprites, 21 sound effects, and 9 chiptune tracks with lookahead scheduling
- 9 themed stages with increasing difficulty, parallax backgrounds and organic tube walls
- A multi-phase boss, a mid-game mini-boss, and a fertilization finale
- Bonus rounds
- Speed/position-based scoring system — move higher on screen to go faster
- 13 collectible power-ups, including shields, magnets, homing shots and run-persistent weapon upgrades
- 10 enemy types, including armored turrets, splitting macrophages, civilians and weapon pods
- HUD with score, timer, and stage info
- Star ratings, saved best times, high scores, stage select, and an options screen
- Additive glow, particle trails, CRT scanlines, damage vignette and a combo meter
- Fully playable in any modern browser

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

This starts a local Vite dev server with hot reload. Open the URL shown in the terminal (typically `http://localhost:5173`).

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

Builds and creates a versioned `.zip` file ready for upload (e.g. to itch.io).

## Development / Multi-Model Handoff

The implementation roadmap and live status live in `docs/`:

- [`docs/PROGRESS.md`](docs/PROGRESS.md) — **start here**: live status, current phase, blockers, change log, decisions log, and how to hand off between models
- [`docs/PHASES.md`](docs/PHASES.md) — full phased spec, architecture conventions, and acceptance criteria
- [`docs/reports/`](docs/reports) — per-phase status reports plus a template for new ones

When finishing a phase, update `docs/PROGRESS.md` and that phase's report, then run `npm run build`
and a manual playthrough.

## Tech Stack

- **Phaser 3.90** — game framework
- **Vite 7** — build tool / dev server
- **Vanilla JavaScript** — no framework, ES modules throughout

## Project Structure

```
src/
  main.js              # Phaser game config & entry point
  config.js            # Game constants, stage schema, enemy/powerup/character defs
  scenes/
    BootScene.js        # Asset generation / preload / global services
    TitleScene.js       # Title screen & character select
    InstructionsScene.js
    OptionsScene.js     # Volume, mute, effects, difficulty settings
    StageSelectScene.js # Level map with best stars/times
    GameScene.js        # Core gameplay
    HudScene.js         # Score / timer overlay
    StageClearScene.js  # Stage transition & star rating
    BonusRoundScene.js  # Bonus round
    GameOverScene.js    # Game over / victory screen
  entities/
    Player.js
    Enemy.js
    Bullet.js
    Collectible.js
    DebrisCloud.js
  utils/
    TextureGenerator.js # Procedural sprite generation
    SoundGenerator.js   # Procedural SFX via Web Audio
    MusicPlayer.js      # Real-time chiptune synthesizer
    SaveManager.js      # localStorage: settings, records, unlocks
    UiStyle.js          # Shared UI colors / fonts / text styles
    AudioManager.js     # Music/SFX buses, playback, volume & mute
    RunState.js         # Transient per-run state in the game registry
    Fx.js               # Shared visual feedback helpers
    StageTheme.js       # Per-stage palette / background / parallax
    SpawnDirector.js    # Stage-driven enemy spawning
  ui/
    TouchControls.js    # Mobile joystick & fire button
docs/                   # PHASES.md, PROGRESS.md, reports/ (handoff docs)
```
