# Phase 3 Status — Enemies

> Status report for a multi-model handoff. Spec: `../PHASES.md` §7. Live status: `../PROGRESS.md`.
>
> Created: 2026-12-23 · Last updated: 2026-12-23

## Status: DONE (verified)

- Owner: build-mode session (2026-12-23)
- Depends on: Phase 2 (DONE, verified)
- Blocks: Phase 5 (Boss); Phase 4 also unblocked
- Delivered: `config.js`, `Enemy.js`, `TextureGenerator.js`, `SpawnDirector.js`, `GameScene.js`,
  `InstructionsScene.js`. **No sound/music content changed** (mute stays in effect until Phase 6).

## Objective

Make `Enemy.js` behavior-driven from config rather than `if (config.zigzag)` chains, add new enemy
types, and add telegraphing, death animations, HP pips, damage flash, score popups and
Spy Hunter-style civilian / weapons-van behavior.

## Pre-flight

- [x] `cd /Users/jonathanwheat/Code/phaser/happy-sperm`
- [x] `git status --short` recorded
- [x] `npm run build` clean at phase start
- [x] Read `../reports/phase-2-levels-theming-status.md` for current APIs
- [x] Audio confirmed muted (`settings.muted = true`); silence expected

## Work checklist

- [x] `ENEMY_TYPES` extended/rewritten: `name`, `desc`, `color`, `anim`, `movement`, `attack`,
      `fireRate`, `onDeath`, `armor`, `telegraph`, `weight`, `minStage`, `hostile`, `friendly`,
      `supply`, plus per-type extras (`spreadCount`, `spreadAngle`, `burstCount`, `splitInto`,
      `splitCount`, `trail`, `trailInterval`). Added `CIVILIAN_PENALTY = 200`.
- [x] 6 new enemies: `ciliaTurret` (stationary, spread fire, 2 armor, telegraph),
      `macrophage` (5 hp, 1 armor, splits into 3 viruses), `virusSwarm` (formation swarm,
      guaranteed drop), `spermicideDrone` (sine movement, burst fire, SLOW hazard trail),
      `friendlyCell` (civilian), `supplyPod` (weapons van — grants triple shot)
- [x] `TextureGenerator`: `NEW_ENEMY_FRAMES` helper generates 4 animation frames + a static
      texture for each new type and registers its animation; 10 anims total verified
- [x] `Enemy.js` rewritten: `getEnemyConfig()`, `init()` reset, `computeVelocity()` switch on
      `movement` (drift/zigzag/chase/sine/formation/orbit/dive/escort/stationary),
      `handleAttack()` with optional telegraph window, `fireAttack()` (aimed/spread/burst),
      `spawnBullet()`, `handleTrail()`, `takeDamage()` with armor deflection + damage numbers,
      `setupPips()`/`drawPips()` for tanks, and pool-safe `deactivate()`
- [x] `GameScene`: `fx = new Fx(this)`; `onBulletHitEnemy` branches for supply/civilian;
      `grantSupplyPod()`, `penalizeFriendly()`, `killEnemy()` (particles, colored burst, shockwave,
      score popup, guaranteed drop), `handleEnemyOnDeath()` (split / burst),
      `spawnEnemyBullet()`, `spawnDebrisCloudAt()` / `onEnemyTrail()`;
      `spawnPowerupDrop(x, y, force)`; `onPlayerHitEnemy` respects `hostile`
- [x] `SpawnDirector`: `specialChance`/`specialPool` civilian/pod spawns, swarm types always use
      `vee` formations; all 9 stage pools updated with new weighted types respecting `minStage`
- [x] `InstructionsScene`: enemy roster generated from `ENEMY_TYPES` in 2 compact columns;
      powerups also generated from `POWERUP_TYPES` (added `desc` to config)
- [x] `POWERUP_TYPES` gained `desc` fields so the Instructions list is config-driven

## Acceptance criteria

- [x] `npm run build` succeeds (only the pre-existing Phaser chunk-size warning)
- [x] All 10 enemy types spawned via `GameScene.spawnEnemy()` with correct anims, HP, armor,
      movement and pips; pooled via `getFirstDead()`, `deactivate()` clears pips/tints/tweens
- [x] `InstructionsScene` enemy list generated from config (10 names verified)
- [x] Stage-clear / bonus-round / finale / victory flows unaffected; star ratings still correct
- [x] No regressions in touch controls or audio/persistence conventions (grep-confirmed no
      `sound.play`/`localStorage` outside the managers); mute stayed active
- [x] `../PROGRESS.md` updated, this report's boxes ticked, phase marked `DONE (verified)`

## Verification notes

`window.__game` was used to script spawns and interactions. Key results:

| Check | Result |
|---|---|
| Textures / anims | all 10 static textures and all 10 anims exist |
| Spawn all 10 | 10 active enemies with correct `config.anim`, hp, armor, `movement`, pips (mucusBlob, ciliaTurret, macrophage) |
| Armor | turret `armorLeft 2 → 1`, hp unchanged, `takeDamage` returns false |
| Civilian | `scoreDelta: -200`, `civiliansHit: 1`, enemy deactivated |
| Weapon pod | `player.powerups.tripleShot: true`, kill counted |
| Macrophage split | 1 → 3 `virusSwarm` on death |
| Mucus blob burst | 6 active enemy bullets on death |
| Drone trail | 1 active debris cloud via `enemyTrail` event |
| Director specials | 40 forced `specialChance: 1` waves produced 41 active specials; pool bounded (`totalEnemies: 47`) |
| Natural play | stage 6 ran 200 frames, `waveCount: 1`, no errors |
| Flows | clear (3★) → bonus → stage 7; finale → `StageClearScene` finale → victory; zero console errors |

`npm run build` regenerates `dist/`; current bundle `dist/assets/index-uFjgWVY9.js`.

## Deviations from `PHASES.md`

1. **`armor` implemented as deflected hits** (shield charges) rather than damage reduction —
   visible via blue pips and a clink flash, simple to reason about.
2. **Supply Pod grants `tripleShot`** (an existing powerup) rather than a new weapon system;
   Phase 4 can extend it into the run-persistent weapon upgrade.
3. **Friendly Cells** are harmless on contact; shooting them applies a `-200` score penalty and a
   `CIVILIAN!` message (no life loss) — a lighter Spy Hunter civilian penalty.
4. **No new SFX** (Phase 6 owns the sound overhaul, and the game is muted meanwhile); new
   behaviors reuse `sfxHit`, `sfxEnemyShoot`, `sfxExplosion`, `sfxPowerup`, `sfxDive`.
5. **Collision kills now use `killEnemy()`**, so they also drop powerups, show popups and count as
   kills; previously they only added half score.
6. `InstructionsScene` powerups were also made config-driven (Phase 8 work pulled forward) and
   `POWERUP_TYPES` gained `desc` fields.
7. Enemy body sizes were left at their texture-frame defaults (no hitbox retuning).

## Handoff notes for the next model

- Read `../PROGRESS.md` → `../PHASES.md` §8/§13 → completed phase reports → this file →
  `../reports/phase-4-powerups-status.md`.
- Phase 4 (`Powerups`) is current; Phase 5 (`Boss`) needs both 3 and 4.
- **Audio is muted** — silence is expected, not broken audio. Phase 6 owns unmuting.
- APIs to build on: `ENEMY_TYPES` behavior fields, `Enemy.deactivate()`, `GameScene.killEnemy()`,
  `grantSupplyPod()`, `spawnPowerupDrop(x, y, force)`, `Fx`, `POWERUP_TYPES.desc`,
  `stageStats.civiliansHit` (currently not used by `Rating`).
- Five open product decisions in `../PHASES.md` §14 (defaults proposed).
