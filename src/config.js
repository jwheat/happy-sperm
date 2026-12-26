// Display
export const GAME_WIDTH = 480;
export const GAME_HEIGHT = 720;

// Scrolling
export const SCROLL_SPEED = 120;           // pixels/sec base scroll speed
export const SCROLL_SPEED_INCREMENT = 10;  // increase per level
export const SCROLL_SPEED_BOOST_MULT = 3.5; // multiplier when speed boost active
export const SCROLL_POSITION_BONUS = 2.8;  // max multiplier bonus for being at top of screen

// Player
export const PLAYER_SPEED = 250;
export const PLAYER_LIVES = 3;
export const PLAYER_FIRE_RATE = 300;       // ms between shots
export const PLAYER_INVULN_TIME = 2000;    // ms invulnerability after hit
export const PLAYER_BULLET_SPEED = 450;

// Enemies
//
// Fully data-driven (Phase 3). `anim` is the Phaser animation key; `movement`,
// `attack`, `onDeath`, `armor`, `telegraph`, `weight` and `minStage` are consumed
// by Enemy.js / SpawnDirector.js. `friendly` / `hostile` / `supply` drive the
// Spy Hunter-style civilian and weapons-van behavior in GameScene.
export const ENEMY_TYPES = {
  WHITE_BLOOD_CELL: {
    key: 'whiteBloodCell', name: 'White Blood Cell', desc: 'Tough, slow drifter',
    hp: 2, speed: 80, score: 100, size: 20, color: 0xeedd99,
    anim: 'wbcPulse', movement: 'drift', attack: null, fireRate: 0,
    onDeath: null, armor: 0, telegraph: 0, weight: 1, minStage: 0,
    hostile: true, friendly: false, supply: false,
  },
  ANTIBODY: {
    key: 'antibody', name: 'Antibody', desc: 'Fast zigzag pattern',
    hp: 1, speed: 150, score: 150, size: 16, color: 0xff6666,
    anim: 'antibodyWobble', movement: 'zigzag', attack: null, fireRate: 0,
    onDeath: null, armor: 0, telegraph: 0, weight: 1, minStage: 0,
    hostile: true, friendly: false, supply: false,
  },
  RIVAL_SPERM: {
    key: 'rivalSperm', name: 'Rival Sperm', desc: 'Chases you down',
    hp: 1, speed: 100, score: 200, size: 18, color: 0xff8888,
    anim: 'rivalSpermSwim', movement: 'chase', attack: null, fireRate: 0,
    onDeath: null, armor: 0, telegraph: 0, weight: 1, minStage: 1,
    hostile: true, friendly: false, supply: false,
  },
  MUCUS_BLOB: {
    key: 'mucusBlob', name: 'Mucus Blob', desc: 'Tanky, bursts on death',
    hp: 3, speed: 40, score: 75, size: 32, color: 0x88cc66,
    anim: 'mucusBlobPulse', movement: 'drift', attack: 'aimed', fireRate: 2000,
    onDeath: 'burst', burstCount: 6, armor: 0, telegraph: 0, weight: 1, minStage: 2,
    hostile: true, friendly: false, supply: false,
  },
  CILIA_TURRET: {
    key: 'ciliaTurret', name: 'Cilia Turret', desc: 'Anchored, fires spreads',
    hp: 3, speed: 0, score: 300, size: 26, color: 0x44ddff,
    anim: 'ciliaTurretPulse', movement: 'stationary', attack: 'spread', fireRate: 2200,
    spreadCount: 3, spreadAngle: 0.45,
    onDeath: null, armor: 2, telegraph: 400, weight: 1, minStage: 3,
    hostile: true, friendly: false, supply: false,
  },
  MACROPHAGE: {
    key: 'macrophage', name: 'Macrophage', desc: 'Armored, splits when killed',
    hp: 5, speed: 35, score: 350, size: 36, color: 0x88cc44,
    anim: 'macrophagePulse', movement: 'drift', attack: null, fireRate: 0,
    onDeath: 'split', splitInto: 'virusSwarm', splitCount: 3,
    armor: 1, telegraph: 0, weight: 1, minStage: 4,
    hostile: true, friendly: false, supply: false,
  },
  VIRUS_SWARM: {
    key: 'virusSwarm', name: 'Virus', desc: 'Fast swarm attacker',
    hp: 1, speed: 130, score: 75, size: 16, color: 0xaa66ff,
    anim: 'virusPulse', movement: 'formation', attack: null, fireRate: 0,
    onDeath: 'guaranteedDrop', armor: 0, telegraph: 0, weight: 1, minStage: 4,
    hostile: true, friendly: false, supply: false,
  },
  SPERMICIDE_DRONE: {
    key: 'spermicideDrone', name: 'Spermicide Drone', desc: 'Leaves hazard trails',
    hp: 2, speed: 90, score: 250, size: 22, color: 0xff8844,
    anim: 'spermicideDronePulse', movement: 'sine', attack: 'burst', fireRate: 2600,
    burstCount: 4,
    onDeath: null, armor: 0, telegraph: 300, weight: 1, minStage: 5,
    hostile: true, friendly: false, supply: false,
    trail: 'SLOW', trailInterval: 1400,
  },
  FRIENDLY_CELL: {
    key: 'friendlyCell', name: 'Friendly Cell', desc: 'Civilian! Do not shoot',
    hp: 1, speed: 60, score: 0, size: 20, color: 0x88ffaa,
    anim: 'friendlyCellPulse', movement: 'drift', attack: null, fireRate: 0,
    onDeath: 'none', armor: 0, telegraph: 0, weight: 1, minStage: 2,
    hostile: false, friendly: true, supply: false,
  },
  SUPPLY_POD: {
    key: 'supplyPod', name: 'Weapon Pod', desc: 'Shoot for a special weapon',
    hp: 1, speed: 55, score: 150, size: 26, color: 0xffdd44,
    anim: 'supplyPodPulse', movement: 'escort', attack: null, fireRate: 0,
    onDeath: 'none', armor: 0, telegraph: 0, weight: 1, minStage: 3,
    hostile: false, friendly: true, supply: true,
  },
};

// Score penalty for shooting a civilian (Spy Hunter-style non-combatant)
export const CIVILIAN_PENALTY = 200;

// Spawn rates (ms between spawns)
export const BASE_SPAWN_INTERVAL = 1200;
export const MIN_SPAWN_INTERVAL = 400;
export const SPAWN_INTERVAL_DECREASE = 50; // per level

// Collectibles / powerups (Phase 4)
//
// `icon` is the texture key, `effect` the logical behavior key (also the Player
// powerup key), `category` drives HUD/Instructions/drops, and `dropWeight`
// controls how often it appears as an enemy drop. Timed effects carry
// `duration`; instant effects are resolved in GameScene.applyPowerup().
export const POWERUP_TYPES = {
  ENERGY: {
    key: 'energy', effect: 'score', score: 25, category: 'instant', label: 'Energy',
    desc: '+25 points', color: 0xffff44, icon: 'energy', dropWeight: 0,
  },
  SPEED_BOOST: {
    key: 'speedBoost', effect: 'speedBoost', duration: 5000, category: 'timed',
    label: 'Speed Boost', desc: '5s faster movement & scroll',
    color: 0x44ffff, icon: 'speedBoost', dropWeight: 3,
  },
  RAPID_FIRE: {
    key: 'rapidFire', effect: 'rapidFire', duration: 5000, fireRate: 120, category: 'timed',
    label: 'Rapid Fire', desc: '5s machine gun',
    color: 0xff4444, icon: 'rapidFire', dropWeight: 3,
  },
  SHIELD: {
    key: 'shield', effect: 'shield', duration: 8000, category: 'timed',
    label: 'Shield', desc: '8s absorbs one hit',
    color: 0x4488ff, icon: 'shieldPickup', dropWeight: 3,
  },
  TRIPLE_SHOT: {
    key: 'tripleShot', effect: 'tripleShot', duration: 6000, category: 'timed',
    label: 'Triple Shot', desc: '6s three-way fire',
    color: 0xff44ff, icon: 'tripleShot', dropWeight: 3,
  },
  EXTRA_LIFE: {
    key: 'extraLife', effect: 'extraLife', category: 'instant',
    label: '1-Up', desc: '+1 life',
    color: 0x44ff88, icon: 'extraLife', dropWeight: 1,
  },
  SHOCKWAVE: {
    key: 'shockwave', effect: 'screenClear', category: 'instant',
    label: 'Shockwave', desc: 'Clears the screen',
    color: 0xffffff, icon: 'shockwave', dropWeight: 1,
  },
  SCORE_MULTIPLIER: {
    key: 'scoreMultiplier', effect: 'scoreMult', value: 2, duration: 8000, category: 'timed',
    label: '×2 Score', desc: '8s double score',
    color: 0xffdd44, icon: 'scoreMultiplier', dropWeight: 2,
  },
  ENERGY_MAGNET: {
    key: 'energyMagnet', effect: 'magnet', radius: 160, duration: 8000, category: 'timed',
    label: 'Magnet', desc: '8s pulls energy in',
    color: 0x44ffff, icon: 'energyMagnet', dropWeight: 2,
  },
  PIERCING_LASER: {
    key: 'piercingLaser', effect: 'pierce', pierceCount: 3, duration: 7000, category: 'timed',
    label: 'Laser', desc: '7s piercing shots',
    color: 0xff4444, icon: 'piercingLaser', dropWeight: 2,
  },
  HOMING_SHOT: {
    key: 'homingShot', effect: 'homing', duration: 7000, category: 'timed',
    label: 'Homing', desc: '7s seeking shots',
    color: 0xff88ff, icon: 'homingShot', dropWeight: 2,
  },
  REFLECT_SHIELD: {
    key: 'reflectShield', effect: 'reflect', duration: 7000, category: 'timed',
    label: 'Reflect', desc: '7s bounces bullets back',
    color: 0x88bbff, icon: 'reflectShield', dropWeight: 2,
  },
  BULLET_TIME: {
    key: 'bulletTime', effect: 'bulletTime', worldMult: 0.5, duration: 5000, category: 'timed',
    label: 'Bullet Time', desc: '5s slows the world',
    color: 0xaaaaff, icon: 'bulletTime', dropWeight: 2,
  },
};

export const POWERUP_DROP_CHANCE = 0.25;
export const ENERGY_SPAWN_INTERVAL = 3000;

// Music cues (Spy Hunter-style drop-in themes)
//
// Gameplay is silent by default: no looping stage track. Collecting one of
// these powerups starts its own finite theme (fade in, 30 seconds, fade out,
// stop). `STAGES[].cuePowerup` designates the pickup that is guaranteed to
// appear on that stage, so every stage gets its own musical moment while the
// other themed pickups can still start their song if collected first.
export const MUSIC_CUES = {
  extraLife: { track: 'themeOneUp', label: '1-UP THEME' },
  speedBoost: { track: 'themeTurbo', label: 'TURBO THEME' },
  scoreMult: { track: 'themeDouble', label: 'DOUBLE THEME' },
};
export const MUSIC_CUE_DURATION = 30000;       // ms — play for 30s then stop
export const MUSIC_CUE_FADE_MS = 1200;         // ms — fade out at the end
export const MUSIC_CUE_PICKUP_INTERVAL = 9000; // ms — retry the guaranteed pickup
export const MUSIC_CUE_FIRST_PICKUP_MS = 1500; // ms — first pickup of a stage

// Legacy pacing constants, kept as references for new stage tuning.
// Per-stage values now live in `STAGES[].spawnRules`.
export const DEBRIS_SPAWN_INTERVAL = 8000;   // ms between cloud spawns
export const DEBRIS_MIN_SPAWN_INTERVAL = 5000;
export const DEBRIS_SPAWN_DECREASE = 500;    // per stage

// Levels / stages
//
// Data-driven stage schema. `scrollSpeed`, `spawnRules.interval` and
// `spawnRules.debrisInterval` replace the old stage-index arithmetic, so adding
// stages no longer produces runaway difficulty. `enemyPool` and `hazards`
// replace the hardcoded stage-index gating in GameScene.spawnEnemy() /
// spawnDebrisCloud(). `parTime` / `starCriteria` are consumed by the rating
// system (Phase 1); `theme` / `backgroundTile` / `cuePowerup` / `boss` are
// consumed by theming, audio and the finale in later phases. `cuePowerup`
// names the powerup whose theme song plays on this stage (see MUSIC_CUES).
// `musicTrack` names an existing TRACKS entry previewed on the stage-select
// screen: the menu tune follows the highlighted level so every theme has its
// own music. Gameplay stays silent/finite (Decision #6) — this is menu only.
export const STAGES = [
  {
    name: 'The Uterus', color: 0xff6688, bgColor: 0x330011, length: 180,
    parTime: 90, theme: 'uterus', backgroundTile: 'bgTile_uterus', cuePowerup: 'speedBoost', boss: null,
    musicTrack: 'gameUterus',
    scrollSpeed: 120,
    spawnRules: {
      interval: 1200, debrisInterval: 8000, energyInterval: 3000,
      enemyPool: ['whiteBloodCell', 'antibody'],
      waveChance: 0.10, waveSize: [2, 2], breather: 500, formation: 'line',
    },
    hazards: [],
    starCriteria: { kills2: 25, kills3: 50, parTime: 90 },
  },
  {
    name: 'The Narrows', color: 0xff8866, bgColor: 0x331100, length: 180,
    parTime: 90, theme: 'narrows', backgroundTile: 'bgTile_narrows', cuePowerup: 'extraLife', boss: null,
    musicTrack: 'themeOneUp',
    scrollSpeed: 130,
    spawnRules: {
      interval: 1150, debrisInterval: 7500, energyInterval: 3000,
      enemyPool: ['whiteBloodCell', 'antibody', 'rivalSperm'],
      waveChance: 0.12, waveSize: [2, 2], breather: 500, formation: 'line',
    },
    hazards: ['SLOW'],
    starCriteria: { kills2: 25, kills3: 50, parTime: 90 },
  },
  {
    name: 'Cervical Canal', color: 0xcc66ff, bgColor: 0x220033, length: 200,
    parTime: 100, theme: 'cervical', backgroundTile: 'bgTile_cervical', cuePowerup: 'scoreMult', boss: null,
    musicTrack: 'gameCanal',
    scrollSpeed: 140,
    spawnRules: {
      interval: 1100, debrisInterval: 7000, energyInterval: 3000,
      enemyPool: [
        { key: 'whiteBloodCell', weight: 3 }, { key: 'antibody', weight: 3 },
        { key: 'rivalSperm', weight: 2 }, { key: 'mucusBlob', weight: 1 },
      ],
      waveChance: 0.15, waveSize: [2, 3], breather: 600, formation: 'vee',
      specialChance: 0.08, specialPool: ['friendlyCell'],
    },
    hazards: ['SLOW'],
    starCriteria: { kills2: 28, kills3: 56, parTime: 100 },
  },
  {
    name: 'Antibody Alley', color: 0xff4444, bgColor: 0x330000, length: 210,
    parTime: 105, theme: 'antibody', backgroundTile: 'bgTile_antibody', cuePowerup: 'speedBoost', boss: null,
    musicTrack: 'themeTurbo',
    scrollSpeed: 150,
    spawnRules: {
      interval: 1050, debrisInterval: 6500, energyInterval: 3000,
      enemyPool: [
        { key: 'whiteBloodCell', weight: 2 }, { key: 'antibody', weight: 5 },
        { key: 'rivalSperm', weight: 2 }, { key: 'mucusBlob', weight: 1 },
        { key: 'ciliaTurret', weight: 1 },
      ],
      waveChance: 0.18, waveSize: [2, 3], breather: 600, formation: 'column',
      specialChance: 0.10, specialPool: ['friendlyCell', 'supplyPod'],
    },
    hazards: ['SLOW', 'TURBULENT'],
    starCriteria: { kills2: 30, kills3: 60, parTime: 105 },
  },
  {
    name: 'Cilia Rapids', color: 0x44ddff, bgColor: 0x001f33, length: 220,
    parTime: 110, theme: 'cilia', backgroundTile: 'bgTile_cilia', cuePowerup: 'extraLife', boss: 'ciliaWarden',
    musicTrack: 'boss',
    scrollSpeed: 158,
    spawnRules: {
      interval: 1000, debrisInterval: 6200, energyInterval: 3000,
      enemyPool: [
        { key: 'whiteBloodCell', weight: 2 }, { key: 'antibody', weight: 3 },
        { key: 'rivalSperm', weight: 4 }, { key: 'mucusBlob', weight: 1 },
        { key: 'ciliaTurret', weight: 2 }, { key: 'macrophage', weight: 1 },
        { key: 'virusSwarm', weight: 2 },
      ],
      waveChance: 0.20, waveSize: [3, 3], breather: 650, formation: 'vee',
      specialChance: 0.10, specialPool: ['friendlyCell', 'supplyPod'],
    },
    hazards: ['SLOW', 'TURBULENT'],
    starCriteria: { kills2: 32, kills3: 64, parTime: 110 },
  },
  {
    name: 'Fallopian Tube', color: 0xffaa88, bgColor: 0x332200, length: 270,
    parTime: 135, theme: 'fallopian', backgroundTile: 'bgTile_fallopian', cuePowerup: 'scoreMult', boss: null,
    musicTrack: 'themeDouble',
    scrollSpeed: 166,
    spawnRules: {
      interval: 950, debrisInterval: 6000, energyInterval: 3000,
      enemyPool: [
        { key: 'whiteBloodCell', weight: 2 }, { key: 'antibody', weight: 3 },
        { key: 'rivalSperm', weight: 3 }, { key: 'mucusBlob', weight: 2 },
        { key: 'ciliaTurret', weight: 1 }, { key: 'macrophage', weight: 1 },
        { key: 'virusSwarm', weight: 2 }, { key: 'spermicideDrone', weight: 1 },
      ],
      waveChance: 0.22, waveSize: [3, 4], breather: 700, formation: 'line',
      specialChance: 0.12, specialPool: ['friendlyCell', 'supplyPod'],
    },
    hazards: ['SLOW', 'TURBULENT'],
    starCriteria: { kills2: 38, kills3: 76, parTime: 135 },
  },
  {
    name: 'The Gauntlet', color: 0x88cc44, bgColor: 0x112200, length: 200,
    parTime: 100, theme: 'gauntlet', backgroundTile: 'bgTile_gauntlet', cuePowerup: 'speedBoost', boss: null,
    musicTrack: 'gameGauntlet',
    scrollSpeed: 174,
    spawnRules: {
      interval: 900, debrisInterval: 5800, energyInterval: 3000,
      enemyPool: [
        { key: 'whiteBloodCell', weight: 2 }, { key: 'antibody', weight: 3 },
        { key: 'rivalSperm', weight: 3 }, { key: 'mucusBlob', weight: 3 },
        { key: 'ciliaTurret', weight: 2 }, { key: 'macrophage', weight: 2 },
        { key: 'virusSwarm', weight: 3 }, { key: 'spermicideDrone', weight: 2 },
      ],
      waveChance: 0.25, waveSize: [3, 4], breather: 700, formation: 'vee',
      specialChance: 0.12, specialPool: ['friendlyCell', 'supplyPod'],
    },
    hazards: ['TURBULENT'],
    starCriteria: { kills2: 28, kills3: 56, parTime: 100 },
  },
  {
    name: 'Ovarian Approach', color: 0xddaa44, bgColor: 0x2a1c00, length: 180,
    parTime: 90, theme: 'ovary', backgroundTile: 'bgTile_ovary', cuePowerup: 'scoreMult', boss: null,
    musicTrack: 'bonus',
    scrollSpeed: 182,
    spawnRules: {
      interval: 850, debrisInterval: 5600, energyInterval: 3000,
      enemyPool: [
        { key: 'whiteBloodCell', weight: 2 }, { key: 'antibody', weight: 3 },
        { key: 'rivalSperm', weight: 3 }, { key: 'mucusBlob', weight: 4 },
        { key: 'ciliaTurret', weight: 2 }, { key: 'macrophage', weight: 2 },
        { key: 'virusSwarm', weight: 3 }, { key: 'spermicideDrone', weight: 2 },
      ],
      waveChance: 0.28, waveSize: [3, 4], breather: 750, formation: 'column',
      specialChance: 0.12, specialPool: ['friendlyCell', 'supplyPod'],
    },
    hazards: ['SLOW', 'TURBULENT'],
    starCriteria: { kills2: 25, kills3: 50, parTime: 90 },
  },
  {
    name: 'The Egg', color: 0xffffcc, bgColor: 0x333300, length: 120,
    parTime: 60, theme: 'egg', backgroundTile: 'bgTile_egg', cuePowerup: 'extraLife', boss: 'ovumGuardian',
    musicTrack: 'victory',
    scrollSpeed: 190,
    spawnRules: {
      interval: 800, debrisInterval: 5400, energyInterval: 3000,
      enemyPool: [
        { key: 'whiteBloodCell', weight: 2 }, { key: 'antibody', weight: 3 },
        { key: 'rivalSperm', weight: 3 }, { key: 'mucusBlob', weight: 4 },
        { key: 'ciliaTurret', weight: 2 }, { key: 'macrophage', weight: 2 },
        { key: 'virusSwarm', weight: 3 }, { key: 'spermicideDrone', weight: 2 },
      ],
      waveChance: 0.30, waveSize: [3, 4], breather: 800, formation: 'line',
      specialChance: 0.12, specialPool: ['friendlyCell', 'supplyPod'],
    },
    hazards: ['SLOW', 'TURBULENT'],
    starCriteria: { kills2: 18, kills3: 36, parTime: 60 },
  },
];

// Bosses (Phase 5)
//
// `patterns` cycle in order; phase increases as HP drops and speeds up attacks.
// `mini`: defeating it resumes normal stage completion instead of the finale.
// `musicTrack` is the finite theme played when the boss arrives (a music cue).
export const BOSSES = {
  ciliaWarden: {
    key: 'ciliaWarden', name: 'CILIA WARDEN', hp: 30, phases: 2, score: 2000,
    size: 100, radius: 42, baseY: 150, attackInterval: 2200, telegraph: 450,
    patterns: ['aimed', 'radial', 'wall'],
    weakPointCount: 2, weakPointHp: 3, weakPointDamage: 6, weakPointScore: 300,
    addType: 'virusSwarm', mini: true, musicTrack: 'boss',
  },
  ovumGuardian: {
    key: 'ovumGuardian', name: 'OVUM GUARDIAN', hp: 60, phases: 3, score: 6000,
    size: 140, radius: 58, baseY: 160, attackInterval: 1900, telegraph: 500,
    patterns: ['radial', 'sweep', 'adds', 'wall', 'aimed'],
    weakPointCount: 3, weakPointHp: 3, weakPointDamage: 8, weakPointScore: 500,
    addType: 'virusSwarm', mini: false, musicTrack: 'boss',
  },
};

// Scoring
// Energy's value lives in POWERUP_TYPES.ENERGY.score (single source of truth).
export const SCORE_STAGE_CLEAR = 1000;
export const SCORE_STAR_BONUS = 250; // per star earned, added at stage clear

// Star rating (Phase 1)
//
// Points-based: 1★ for clearing, then `star2Points` / `star3Points` thresholds.
// Criteria weights sum to 100; stages may override any value via `starCriteria`.
export const RATING = {
  star2Points: 45,
  star3Points: 75,
  weights: { kills: 40, time: 20, noHit: 15, accuracy: 10, energy: 8, powerups: 7 },
  energyTarget: 10,
  powerupTarget: 3,
  noHitGrace: 3,       // hits before the no-hit criterion reaches 0
  extraLifeAtStars: 3, // reward: +1 life for a 3★ clear
  maxLives: 5,
};

// Bullet pool
export const BULLET_POOL_SIZE = 30;
export const ENEMY_BULLET_SPEED = 200;
export const ENEMY_BULLET_POOL_SIZE = 20;

// Bonus Round
export const BONUS_WAVE_COUNT = 4;
export const BONUS_WAVE_SPACING = 200;
export const BONUS_GATE_MIN_WIDTH = 120;
export const BONUS_GATE_MAX_WIDTH = 180;
export const BONUS_WALL_HEIGHT = 20;
export const BONUS_TURRET_HP = 2;
export const BONUS_TURRET_FIRE_RATE = 1400;
// Base awards — every bonus-round score is scaled by BONUS_SCORE_MULTIPLIER.
export const BONUS_TURRET_HIT_SCORE = 50;   // disabling a turret (×2 = 100)
export const BONUS_TURRET_SCORE = 250;      // destroying a turret (×2 = 500)
export const BONUS_COMPLETE_SCORE = 250;    // clearing all waves (×2 = 500)
export const BONUS_SCORE_MULTIPLIER = 2;    // also shown as the "x2" HUD label
export const BONUS_SCROLL_SPEED = 100;

// Debris clouds (environmental hazards)
export const DEBRIS_CLOUD_TYPES = {
  SLOW: {
    key: 'slowCloud',
    scrollMult: 0.4,       // scroll speed multiplier while inside
    moveMult: 0.4,         // player movement multiplier while inside
    minStage: 1,           // first appears in stage 1
  },
  TURBULENT: {
    key: 'turbulentCloud',
    scrollMult: 1.0,       // no scroll change
    moveMult: 1.8,         // oversensitive controls
    drag: 0.92,            // momentum/inertia factor (lower = more sliding)
    minStage: 2,           // first appears in stage 2
  },
};
// Characters
export const CHARACTERS = {
  happy: {
    name: 'HAPPY',
    description: 'Balanced — well rounded for any situation',
    quote: '"A solid choice. The classics endure."',
    special: 'All-Rounder',
    specialDesc: 'No weaknesses, solid in every stat',
    stats: { speed: 3, accel: 3, health: 3, firepower: 3, special: 3 },
    speed: PLAYER_SPEED,
    fireRate: PLAYER_FIRE_RATE,
    bulletSpeed: PLAYER_BULLET_SPEED,
    lives: PLAYER_LIVES,
    colors: { head:    0xffffff,
              nucleus: 0xccddff,
              ribbon:  0x3399ff,
              tail:    0xddeeff },
    sheetFrame: 0,
    iconFrame: 0,
    specialConfig: {},
  },
  zip: {
    name: 'ZIP',
    description: 'Built for speed — fragile but blindingly fast',
    quote: '"Hold on to something."',
    special: 'Hyper Swim',
    specialDesc: 'Press SHIFT for an extreme speed burst',
    stats: { speed: 5, accel: 5, health: 2, firepower: 2, special: 4 },
    speed: PLAYER_SPEED * 1.4,
    fireRate: PLAYER_FIRE_RATE * 1.3,
    bulletSpeed: PLAYER_BULLET_SPEED * 0.85,
    lives: 2,
    colors: { head:    0xffe6f5,
              nucleus: 0xffb3dd,
              ribbon:  0xff44aa,
              tail:    0xff99dd },
    sheetFrame: 4,
    iconFrame: 1,
    specialConfig: { duration: 1000, cooldown: 8000, speedMult: 3.0 },
  },
  tank: {
    name: 'TANK',
    description: 'Slow and tough — smashes through anything',
    quote: '"Property damage is expected."',
    special: 'Wall Breaker',
    specialDesc: 'Smash through obstacles and enemies',
    stats: { speed: 1, accel: 1, health: 5, firepower: 4, special: 4 },
    speed: PLAYER_SPEED * 0.7,
    fireRate: PLAYER_FIRE_RATE * 0.8,
    bulletSpeed: PLAYER_BULLET_SPEED * 1.1,
    lives: 5,
    colors: { head:    0xf2e6cc,
              nucleus: 0xccaa66,
              ribbon:  0xcc9900,
              tail:    0xe6d2aa },
    sheetFrame: 8,
    iconFrame: 2,
    specialConfig: { ramDuration: 2000, ramCooldown: 10000 },
  },
  brainiac: {
    name: 'BRAINIAC',
    description: 'Smart swimmer — maximizes every pickup',
    quote: '"Prepare for a lecture and a victory."',
    special: 'Analyze',
    specialDesc: 'Powerups last 50% longer, +25% score bonus',
    stats: { speed: 2, accel: 3, health: 2, firepower: 3, special: 5 },
    speed: PLAYER_SPEED * 0.9,
    fireRate: PLAYER_FIRE_RATE,
    bulletSpeed: PLAYER_BULLET_SPEED,
    lives: 2,
    colors: { head:    0xfff4dd,
              nucleus: 0xffdd88,
              ribbon:  0xff9933,
              tail:    0xffcc88 },
    sheetFrame: 12,
    iconFrame: 3,
    specialConfig: { durationMult: 1.5, scoreMult: 1.25 },
  },
  lucky: {
    name: 'LUCKY',
    description: 'Fortune favors the bold — more drops and buffs',
    quote: '"This should be interesting."',
    special: 'Lucky Break',
    specialDesc: 'Double powerup drop chance & buff frequency',
    stats: { speed: 3, accel: 3, health: 3, firepower: 2, special: 5 },
    speed: PLAYER_SPEED,
    fireRate: PLAYER_FIRE_RATE * 1.1,
    bulletSpeed: PLAYER_BULLET_SPEED * 0.9,
    lives: PLAYER_LIVES,
    colors: { head:    0xf5fff5,
              nucleus: 0xccffcc,
              ribbon:  0x44cc44,
              tail:    0xccffdd },
    sheetFrame: 16,
    iconFrame: 4,
    specialConfig: { dropMult: 2.0, energyIntervalMult: 0.6 },
  },
};

export const CHARACTER_IDS = Object.keys(CHARACTERS);

// Wall / tube boundaries
export const TUBE_WALL_THICKNESS = 8;
export const TUBE_MIN_WIDTH = 200;
export const TUBE_MAX_WIDTH = 440;
export const TUBE_SEGMENT_HEIGHT = 120;
