import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';

const ROW_START = 150;
const ROW_GAP = 62;
const BAR_X = 130;
const BAR_W = 200;
const BAR_H = 10;
const SELECT_W = 400;
const SELECT_H = 48;

export class OptionsScene extends Phaser.Scene {
  constructor() {
    super('OptionsScene');
  }

  create() {
    this.save = this.registry.get('save');
    this.audio = this.registry.get('audio');
    this.selected = 0;
    this.rows = [];

    this.bg = this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'bgTile').setOrigin(0, 0);

    this.add.text(GAME_WIDTH / 2, 55, 'OPTIONS', {
      fontSize: '32px', fontFamily: 'Bungee', color: '#ffff88',
    }).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 95, 'UP/DOWN select  •  LEFT/RIGHT adjust  •  ESC back', {
      fontSize: '11px', fontFamily: 'monospace', color: '#aaaaaa',
    }).setOrigin(0.5);

    this.buildSlider('MUSIC VOLUME', 'musicVolume', ROW_START);
    this.buildSlider('SFX VOLUME', 'sfxVolume', ROW_START + ROW_GAP);
    this.buildToggle('MUTE', 'muted', ROW_START + ROW_GAP * 2);
    this.buildToggle('REDUCED EFFECTS', 'reducedEffects', ROW_START + ROW_GAP * 3);
    this.buildChoice('DIFFICULTY', 'difficulty', ['easy', 'normal', 'hard'], ROW_START + ROW_GAP * 4);

    // Reset save
    const resetY = ROW_START + ROW_GAP * 5 + 6;
    const resetText = this.add.text(GAME_WIDTH / 2, resetY, 'RESET SAVE', {
      fontSize: '16px', fontFamily: 'Bungee', color: '#ff8888',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    resetText.on('pointerdown', () => {
      this.save.reset();
      this.audio.applySettings();
      this.refresh();
      this.flashMessage('Save reset');
    });
    resetText.on('pointerover', () => resetText.setColor('#ffcccc'));
    resetText.on('pointerout', () => resetText.setColor('#ff8888'));

    const back = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 45, 'Tap or press ESC to go back', {
      fontSize: '14px', fontFamily: 'monospace', color: '#ffff88',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    back.on('pointerdown', this.goBack, this);

    this.tweens.add({ targets: back, alpha: 0.4, duration: 700, yoyo: true, repeat: -1 });

    this.selector = this.add.graphics();
    this.refresh();

    this.input.keyboard.on('keydown-UP', this.prevRow, this);
    this.input.keyboard.on('keydown-DOWN', this.nextRow, this);
    this.input.keyboard.on('keydown-LEFT', this.decrease, this);
    this.input.keyboard.on('keydown-RIGHT', this.increase, this);
    this.input.keyboard.on('keydown-ENTER', this.activateRow, this);
    this.input.keyboard.on('keydown-ESC', this.goBack, this);

    this.events.once('shutdown', () => {
      this.input.keyboard.off('keydown-UP', this.prevRow, this);
      this.input.keyboard.off('keydown-DOWN', this.nextRow, this);
      this.input.keyboard.off('keydown-LEFT', this.decrease, this);
      this.input.keyboard.off('keydown-RIGHT', this.increase, this);
      this.input.keyboard.off('keydown-ENTER', this.activateRow, this);
      this.input.keyboard.off('keydown-ESC', this.goBack, this);
    });
  }

  // --- Row builders ---
  makeLabel(text, y) {
    return this.add.text(45, y - 20, text, {
      fontSize: '13px', fontFamily: 'Bungee', color: '#ffffff',
    }).setOrigin(0, 0.5);
  }

  makeValue(y) {
    return this.add.text(GAME_WIDTH - 45, y - 20, '', {
      fontSize: '13px', fontFamily: 'Audiowide', color: '#88ffaa',
    }).setOrigin(1, 0.5);
  }

  addRowZone(y, row, x = GAME_WIDTH / 2, w = SELECT_W, h = SELECT_H) {
    const zone = this.add.zone(x, y, w, h).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', (pointer) => {
      this.selected = this.rows.indexOf(row);
      row.setFromPointer(pointer.x, pointer.y);
      this.refresh();
    });
  }

  buildSlider(label, key, y) {
    this.makeLabel(label, y);
    const valueText = this.makeValue(y);
    const bar = this.add.graphics();

    const apply = (v) => {
      const value = Number(Math.max(0, Math.min(1, v)).toFixed(2));
      this.save.setSetting(key, value);
      this.audio.applySettings();
      this.audio.playSfx('sfxMenuMove', { volume: 0.3 });
      this.refresh();
    };

    const row = {
      y,
      adjust: (dir) => apply(this.save.getSetting(key) + dir * 0.1),
      setFromPointer: (x) => apply((x - BAR_X) / BAR_W),
      activate: () => apply(this.save.getSetting(key) + 0.1),
      render: () => {
        const v = this.save.getSetting(key);
        valueText.setText(`${Math.round(v * 100)}%`);
        bar.clear();
        bar.fillStyle(0x333333, 0.8);
        bar.fillRoundedRect(BAR_X, y, BAR_W, BAR_H, 4);
        bar.fillStyle(0x44ff88, 0.9);
        bar.fillRoundedRect(BAR_X, y, Math.max(2, BAR_W * v), BAR_H, 4);
      },
    };
    this.rows.push(row);
    this.addRowZone(y + 6, row);
  }

  buildToggle(label, key, y) {
    this.makeLabel(label, y);
    const valueText = this.makeValue(y);

    const apply = (v) => {
      this.save.setSetting(key, v);
      this.audio.applySettings();
      this.audio.playSfx('sfxMenuMove', { volume: 0.3 });
      this.refresh();
    };

    const row = {
      y,
      activate: () => apply(!this.save.getSetting(key)),
      adjust: () => row.activate(),
      setFromPointer: () => row.activate(),
      render: () => {
        const on = this.save.getSetting(key);
        valueText.setText(on ? 'ON' : 'OFF').setColor(on ? '#88ffaa' : '#888888');
      },
    };
    this.rows.push(row);
    this.addRowZone(y + 6, row);
  }

  buildChoice(label, key, choices, y) {
    this.makeLabel(label, y);
    const valueText = this.makeValue(y);

    const apply = (value) => {
      this.save.setSetting(key, value);
      this.audio.playSfx('sfxMenuMove', { volume: 0.3 });
      this.refresh();
    };
    const cycle = (dir) => {
      const i = choices.indexOf(this.save.getSetting(key));
      apply(choices[(i + dir + choices.length) % choices.length]);
    };

    const row = {
      y,
      activate: () => cycle(1),
      adjust: (dir) => cycle(dir),
      setFromPointer: () => cycle(1),
      render: () => valueText.setText(String(this.save.getSetting(key)).toUpperCase()),
    };
    this.rows.push(row);
    this.addRowZone(y + 6, row);
  }

  // --- Navigation ---
  prevRow() { this.selected = (this.selected - 1 + this.rows.length) % this.rows.length; this.refresh(); }
  nextRow() { this.selected = (this.selected + 1) % this.rows.length; this.refresh(); }
  decrease() { this.rows[this.selected].adjust(-1); }
  increase() { this.rows[this.selected].adjust(1); }
  activateRow() { this.rows[this.selected].activate(); }

  refresh() {
    this.rows.forEach((row) => row.render());
    this.selector.clear();
    this.selector.lineStyle(2, 0xffff88, 0.8);
    this.selector.strokeRoundedRect(
      (GAME_WIDTH - SELECT_W) / 2, this.rows[this.selected].y - 26, SELECT_W, SELECT_H, 8
    );
  }

  flashMessage(text) {
    const msg = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 90, text, {
      fontSize: '14px', fontFamily: 'Bungee', color: '#ffff88',
    }).setOrigin(0.5);
    this.tweens.add({
      targets: msg, alpha: 0, y: GAME_HEIGHT - 110, duration: 1200,
      onComplete: () => msg.destroy(),
    });
  }

  goBack() {
    this.scene.start('TitleScene');
  }

  update() {
    this.bg.tilePositionY -= 0.4;
  }
}
