import {
  GAME_WIDTH, GAME_HEIGHT, ENEMY_TYPES, POWERUP_TYPES, STAGES, BOSSES, CHARACTERS,
} from '../config.js';
import { UI, headerStyle, valueStyle, bodyStyle, cssColor } from '../utils/UiStyle.js';
import { createBackButton, drawPanel, fadeInScene, transitionTo } from '../utils/UiControls.js';

const CX = GAME_WIDTH / 2;
const COL_LEFT = 16;
const COL_RIGHT = 246;
const COL_W = 218;

export class InstructionsScene extends Phaser.Scene {
  constructor() {
    super('InstructionsScene');
  }

  create() {
    fadeInScene(this);
    this.audio = this.registry.get('audio');
    this.activeTab = 0;
    this.tabs = [];

    // Backdrop
    this.bg = this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'bgTile').setOrigin(0, 0);
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x0c0618, 0.5).setOrigin(0, 0);

    // Header
    this.add.text(CX, 40, 'HOW TO PLAY', headerStyle(24, UI.colors.gold)).setOrigin(0.5);

    this.buildTabs();
    this.buildFooter();

    // Content containers (one per tab)
    this.tabContent = [this.buildEnemiesTab(), this.buildPowerupsTab()];
    this.selectTab(0, false);

    createBackButton(this, () => this.goBack());

    this.onLeft = () => this.selectTab(1);
    this.onRight = () => this.selectTab(0);
    this.input.keyboard.on('keydown-LEFT', this.onLeft, this);
    this.input.keyboard.on('keydown-RIGHT', this.onRight, this);
    this.input.keyboard.on('keydown-ESC', this.goBack, this);

    this.events.once('shutdown', () => {
      this.input.keyboard.off('keydown-LEFT', this.onLeft, this);
      this.input.keyboard.off('keydown-RIGHT', this.onRight, this);
      this.input.keyboard.off('keydown-ESC', this.goBack, this);
    });
  }

  // --- Tabs -------------------------------------------------------------

  buildTabs() {
    const defs = [
      { label: 'ENEMIES & CONTROLS', x: 142, w: 188 },
      { label: 'POWER-UPS', x: 338, w: 188 },
    ];
    const y = 94;
    const h = 36;

    defs.forEach((def, i) => {
      const bg = this.add.graphics();
      const text = this.add.text(def.x, y, def.label, headerStyle(12, UI.colors.secondary))
        .setOrigin(0.5);
      const zone = this.add.zone(def.x, y, def.w, Math.max(h, 44))
        .setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => this.selectTab(i));
      zone.on('pointerover', () => {
        if (this.activeTab !== i) text.setColor(UI.colors.white);
      });
      zone.on('pointerout', () => {
        if (this.activeTab !== i) text.setColor(UI.colors.secondary);
      });
      this.tabs.push({ def, y, h, bg, text });
    });
    this.drawTabs();
  }

  drawTabs() {
    this.tabs.forEach((tab, i) => {
      const active = i === this.activeTab;
      const { x, w } = tab.def;
      const { y, h } = tab;
      const g = tab.bg;
      g.clear();
      if (active) {
        g.fillStyle(UI.hex.gold, 1);
        g.fillRoundedRect(x - w / 2, y - h / 2, w, h, 10);
        g.fillStyle(0xffffff, 0.18);
        g.fillRoundedRect(x - w / 2 + 3, y - h / 2 + 2, w - 6, 12, 8);
        tab.text.setColor(UI.colors.bgDeep);
      } else {
        drawPanel(g, {
          x: x - w / 2, y: y - h / 2, w, h, radius: 10,
          fill: UI.hex.bgDeep, fillAlpha: 0.82,
          stroke: 0xffffff, strokeAlpha: 0.14,
        });
        tab.text.setColor(UI.colors.secondary);
      }
    });
  }

  selectTab(i, sound = true) {
    if (i === this.activeTab && sound) return;
    this.activeTab = i;
    this.drawTabs();
    this.tabContent.forEach((c, idx) => c.setVisible(idx === i));
    if (sound && this.audio) this.audio.playSfx('sfxMenuMove', { volume: 0.3 });
  }

  // --- Footer (shared) --------------------------------------------------

  buildFooter() {
    const g = this.add.graphics();
    g.lineStyle(1, 0xffffff, 0.08);
    g.lineBetween(24, 626, GAME_WIDTH - 24, 626);

    this.add.text(CX, 648, `SURVIVE ALL ${STAGES.length} STAGES AND REACH THE EGG!`,
      headerStyle(12, UI.colors.pink)).setOrigin(0.5);
    this.add.text(CX, 669,
      `Beat ${Object.keys(BOSSES).length} bosses  •  Earn up to ${STAGES.length * 3} stars  •  LEFT/RIGHT switch tabs`,
      bodyStyle(12, UI.colors.secondary)).setOrigin(0.5);
    this.add.text(CX, 690,
      `SHIFT specials: ${Object.values(CHARACTERS).map((c) => c.special).join(' • ')}`,
      bodyStyle(12, UI.colors.muted)).setOrigin(0.5);
  }

  // --- Tab 0: Controls + Enemies ---------------------------------------

  buildEnemiesTab() {
    const items = [];
    const add = (obj) => { items.push(obj); return obj; };

    // Controls card
    const cardX = 16;
    const cardY = 122;
    const cardW = 448;
    const cardH = 110;
    const cardG = add(this.add.graphics());
    drawPanel(cardG, {
      x: cardX, y: cardY, w: cardW, h: cardH, radius: 12,
      fill: UI.hex.surface, fillAlpha: 0.76,
      stroke: 0xffffff, strokeAlpha: 0.12, highlight: true,
    });
    add(this.add.text(32, 139, 'CONTROLS', headerStyle(12, UI.colors.cyan)).setOrigin(0, 0.5));
    const controls = [
      'Arrows / WASD move  •  SPACE shoots  •  SHIFT uses your special',
      'Move higher on screen to scroll faster and score more',
      'Title shortcuts: H How to Play  •  O Options  •  S Stages  •  gear menu',
      'Touch: drag to steer, tap FIRE  •  ESC backs out of menus',
    ];
    controls.forEach((line, i) => {
      add(this.add.text(32, 162 + i * 18, line, bodyStyle(12, UI.colors.secondary)).setOrigin(0, 0.5));
    });

    // Enemies section
    add(this.add.text(CX, 250, `ENEMIES (${Object.keys(ENEMY_TYPES).length})`,
      headerStyle(13, UI.colors.red)).setOrigin(0.5));

    const entries = Object.values(ENEMY_TYPES);
    const rowTop0 = 268;
    const pitch = 62;
    entries.forEach((e, i) => {
      const colX = (i % 2 === 0) ? COL_LEFT : COL_RIGHT;
      const rowTop = rowTop0 + Math.floor(i / 2) * pitch;
      const nameY = rowTop + 9;
      const descY = rowTop + 27;

      add(this.add.image(colX + 16, rowTop + 17, e.key).setScale(0.62).setOrigin(0.5));
      add(this.add.text(colX + 34, nameY, e.name, bodyStyle(14, UI.colors.white)).setOrigin(0, 0.5));

      if (e.friendly) {
        add(this.add.text(colX + COL_W - 2, nameY, e.supply ? 'POD' : 'CIVILIAN',
          headerStyle(12, e.supply ? UI.colors.gold : UI.colors.green)).setOrigin(1, 0.5));
      } else {
        add(this.add.text(colX + COL_W - 2, nameY, `${e.score} pts`,
          valueStyle(12, UI.colors.gold)).setOrigin(1, 0.5));
      }

      add(this.add.text(colX + 34, descY, e.desc, bodyStyle(12, UI.colors.secondary)).setOrigin(0, 0.5));
      add(this.add.text(colX + COL_W - 2, descY, `HP ${e.hp}`, bodyStyle(12, UI.colors.muted)).setOrigin(1, 0.5));
    });

    return this.add.container(0, 0, items).setDepth(1);
  }

  // --- Tab 1: Power-ups -------------------------------------------------

  buildPowerupsTab() {
    const items = [];
    const add = (obj) => { items.push(obj); return obj; };

    add(this.add.text(CX, 140, `POWER-UPS (${Object.keys(POWERUP_TYPES).length})`,
      headerStyle(13, UI.colors.green)).setOrigin(0.5));

    const entries = Object.values(POWERUP_TYPES);
    const rowTop0 = 162;
    const pitch = 62;
    entries.forEach((p, i) => {
      const colX = (i % 2 === 0) ? COL_LEFT : COL_RIGHT;
      const rowTop = rowTop0 + Math.floor(i / 2) * pitch;

      add(this.add.image(colX + 16, rowTop + 17, p.icon).setScale(0.85).setOrigin(0.5));
      add(this.add.text(colX + 34, rowTop + 9, p.label,
        bodyStyle(14, cssColor(p.color))).setOrigin(0, 0.5));
      add(this.add.text(colX + 34, rowTop + 27, p.desc,
        bodyStyle(12, UI.colors.secondary)).setOrigin(0, 0.5));
    });

    return this.add.container(0, 0, items).setDepth(1);
  }

  goBack() {
    transitionTo(this, 'TitleScene');
  }

  update() {
    this.bg.tilePositionY -= 0.3;
  }
}
