import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { createBackButton, createPillButton, drawPanel, fadeInScene, transitionTo } from '../utils/UiControls.js';
import { UI, headerStyle, valueStyle, bodyStyle } from '../utils/UiStyle.js';

const CX = GAME_WIDTH / 2;
const ROW_X = 48;
const ROW_W = 384;
const BAR_X = ROW_X + 176;
const BAR_W = 128;
const BAR_H = 8;
const SECTION_COLOR = UI.colors.cyan;

export class OptionsScene extends Phaser.Scene {
  constructor() {
    super('OptionsScene');
  }

  create() {
    fadeInScene(this);
    this.save = this.registry.get('save');
    this.audio = this.registry.get('audio');
    this.selected = 0;
    this.rows = [];
    this.modal = null;

    this.bg = this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'bgTile').setOrigin(0, 0);

    // Header
    this.add.text(CX, 46, 'OPTIONS', headerStyle(26, UI.colors.gold)).setOrigin(0.5);
    this.add.text(CX, 82, 'UP/DOWN select  •  LEFT/RIGHT adjust  •  ESC back',
      bodyStyle(12, UI.colors.muted)).setOrigin(0.5);

    // Static panels
    const bgG = this.add.graphics();
    drawPanel(bgG, {
      x: ROW_X, y: 134, w: ROW_W, h: 168, radius: UI.radius.lg,
      fill: UI.hex.surface, fillAlpha: 0.72,
      stroke: 0xffffff, strokeAlpha: 0.12, highlight: true,
    });
    bgG.lineStyle(1, 0xffffff, 0.07);
    bgG.lineBetween(ROW_X + 16, 190, ROW_X + ROW_W - 16, 190);
    bgG.lineBetween(ROW_X + 16, 246, ROW_X + ROW_W - 16, 246);

    drawPanel(bgG, {
      x: ROW_X, y: 340, w: ROW_W, h: 120, radius: UI.radius.lg,
      fill: UI.hex.surface, fillAlpha: 0.72,
      stroke: 0xffffff, strokeAlpha: 0.12, highlight: true,
    });
    bgG.lineStyle(1, 0xffffff, 0.07);
    bgG.lineBetween(ROW_X + 16, 402, ROW_X + ROW_W - 16, 402);

    // Section headers
    this.add.text(ROW_X + 4, 120, 'AUDIO', headerStyle(12, SECTION_COLOR)).setOrigin(0, 0.5);
    this.add.text(ROW_X + 4, 324, 'GAMEPLAY', headerStyle(12, SECTION_COLOR)).setOrigin(0, 0.5);

    // Rows
    this.buildSlider('MUSIC VOLUME', 'musicVolume', 134, 56);
    this.buildSlider('SFX VOLUME', 'sfxVolume', 190, 56);
    this.buildToggle('MUTE', 'muted', 246, 56);
    this.buildToggle('REDUCED EFFECTS', 'reducedEffects', 340, 62, 'Disables scanlines, particles and shake');
    this.buildChoice('DIFFICULTY', 'difficulty', ['easy', 'normal', 'hard'], 402, 58);

    // Reset save (destructive, requires confirmation)
    this.resetHintY = 598;
    createPillButton(this, {
      x: CX, y: this.resetHintY, width: 176, height: 42,
      label: 'RESET SAVE', variant: 'secondary', accent: UI.colors.red,
      fontSize: 14, onPress: () => this.openResetConfirm(), depth: 20,
    });
    this.add.text(CX, 688, 'Changes are saved automatically', bodyStyle(12, UI.colors.muted))
      .setOrigin(0.5);

    createBackButton(this, () => this.goBack());

    this.selector = this.add.graphics().setDepth(6);
    this.refresh();

    // Keyboard
    this.input.keyboard.on('keydown-UP', this.prevRow, this);
    this.input.keyboard.on('keydown-DOWN', this.nextRow, this);
    this.input.keyboard.on('keydown-LEFT', this.decrease, this);
    this.input.keyboard.on('keydown-RIGHT', this.increase, this);
    this.input.keyboard.on('keydown-ENTER', this.activateRow, this);
    this.input.keyboard.on('keydown-ESC', this.onEsc, this);

    this.events.once('shutdown', () => {
      this.input.keyboard.off('keydown-UP', this.prevRow, this);
      this.input.keyboard.off('keydown-DOWN', this.nextRow, this);
      this.input.keyboard.off('keydown-LEFT', this.decrease, this);
      this.input.keyboard.off('keydown-RIGHT', this.increase, this);
      this.input.keyboard.off('keydown-ENTER', this.activateRow, this);
      this.input.keyboard.off('keydown-ESC', this.onEsc, this);
    });
  }

  // --- Row builders -----------------------------------------------------

  addRowZone(row, top, height, onDown) {
    const zone = this.add.zone(ROW_X + ROW_W / 2, top + height / 2, ROW_W, height)
      .setInteractive({ useHandCursor: true });
    const idx = this.rows.indexOf(row);
    zone.on('pointerdown', (pointer) => {
      if (this.modal) return;
      this.selected = idx;
      onDown(pointer);
      this.refresh();
    });
    return zone;
  }

  buildSlider(label, key, top, height) {
    const cy = top + height / 2;
    const labelText = this.add.text(ROW_X + 20, cy, label, headerStyle(13, UI.colors.white))
      .setOrigin(0, 0.5);
    const valueText = this.add.text(ROW_X + ROW_W - 20, cy, '', valueStyle(13, UI.colors.green))
      .setOrigin(1, 0.5);
    const barG = this.add.graphics();
    const barY = cy - BAR_H / 2;

    const apply = (v) => {
      const value = Number(Math.max(0, Math.min(1, v)).toFixed(2));
      this.save.setSetting(key, value);
      this.audio.applySettings();
      this.audio.playSfx('sfxMenuMove', { volume: 0.3 });
      this.refresh();
    };

    const row = {
      top, height,
      rect: { x: ROW_X - 4, y: top + 3, w: ROW_W + 8, h: height - 6 },
      adjust: (dir) => apply(this.save.getSetting(key) + dir * 0.1),
      activate: () => apply(this.save.getSetting(key) + 0.1),
      setFromPointer: (x) => apply((x - BAR_X) / BAR_W),
      render: () => {
        const v = this.save.getSetting(key);
        valueText.setText(`${Math.round(v * 100)}%`);
        barG.clear();
        barG.fillStyle(UI.hex.raised, 1);
        barG.fillRoundedRect(BAR_X, barY, BAR_W, BAR_H, 4);
        if (v > 0) {
          barG.fillStyle(UI.hex.green, 0.95);
          barG.fillRoundedRect(BAR_X, barY, Math.max(5, BAR_W * v), BAR_H, 4);
        }
        const kx = BAR_X + BAR_W * v;
        barG.fillStyle(0xffffff, 1);
        barG.fillCircle(kx, cy, 6);
        barG.lineStyle(2, UI.hex.green, 0.9);
        barG.strokeCircle(kx, cy, 6);
      },
    };
    this.rows.push(row);

    const zone = this.addRowZone(row, top, height, (pointer) => {
      if (pointer.x >= BAR_X - 12 && pointer.x <= BAR_X + BAR_W + 12) {
        row.setFromPointer(pointer.x);
      }
    });
    zone.on('pointermove', (pointer) => {
      if (pointer.isDown && !this.modal && pointer.x >= BAR_X - 12 && pointer.x <= BAR_X + BAR_W + 12) {
        row.setFromPointer(pointer.x);
      }
    });
    // Keep references alive on the row for cleanup/debug
    row.labelText = labelText;
    row.valueText = valueText;
  }

  buildToggle(label, key, top, height, helper = null) {
    const mainY = helper ? top + 22 : top + height / 2;
    const labelText = this.add.text(ROW_X + 20, mainY, label, headerStyle(13, UI.colors.white))
      .setOrigin(0, 0.5);
    const valueText = this.add.text(ROW_X + ROW_W - 20, mainY, '', valueStyle(13, UI.colors.green))
      .setOrigin(1, 0.5);
    if (helper) {
      this.add.text(ROW_X + 20, top + 42, helper, bodyStyle(12, UI.colors.muted))
        .setOrigin(0, 0.5);
    }

    const apply = (v) => {
      this.save.setSetting(key, v);
      this.audio.applySettings();
      this.audio.playSfx('sfxMenuMove', { volume: 0.3 });
      this.refresh();
    };

    const row = {
      top, height,
      rect: { x: ROW_X - 4, y: top + 3, w: ROW_W + 8, h: height - 6 },
      adjust: () => apply(!this.save.getSetting(key)),
      activate: () => apply(!this.save.getSetting(key)),
      setFromPointer: () => apply(!this.save.getSetting(key)),
      render: () => {
        const on = this.save.getSetting(key);
        valueText.setText(on ? 'ON' : 'OFF').setColor(on ? UI.colors.green : UI.colors.muted);
      },
    };
    this.rows.push(row);
    this.addRowZone(row, top, height, () => row.activate());
    row.labelText = labelText;
    row.valueText = valueText;
  }

  buildChoice(label, key, choices, top, height) {
    const cy = top + height / 2;
    const labelText = this.add.text(ROW_X + 20, cy, label, headerStyle(13, UI.colors.white))
      .setOrigin(0, 0.5);
    const valueText = this.add.text(ROW_X + ROW_W - 20, cy, '', valueStyle(13, UI.colors.green))
      .setOrigin(1, 0.5);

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
      top, height,
      rect: { x: ROW_X - 4, y: top + 3, w: ROW_W + 8, h: height - 6 },
      adjust: (dir) => cycle(dir),
      activate: () => cycle(1),
      setFromPointer: () => cycle(1),
      render: () => {
        valueText.setText(String(this.save.getSetting(key)).toUpperCase());
      },
    };
    this.rows.push(row);
    this.addRowZone(row, top, height, () => row.activate());
    row.labelText = labelText;
    row.valueText = valueText;
  }

  // --- Navigation -------------------------------------------------------

  prevRow() {
    if (this.modal) return;
    this.selected = (this.selected - 1 + this.rows.length) % this.rows.length;
    this.audio.playSfx('sfxMenuMove', { volume: 0.25 });
    this.refresh();
  }

  nextRow() {
    if (this.modal) return;
    this.selected = (this.selected + 1) % this.rows.length;
    this.audio.playSfx('sfxMenuMove', { volume: 0.25 });
    this.refresh();
  }

  decrease() { if (!this.modal) this.rows[this.selected].adjust(-1); }
  increase() { if (!this.modal) this.rows[this.selected].adjust(1); }
  activateRow() { if (!this.modal) this.rows[this.selected].activate(); }

  onEsc() {
    if (this.modal) this.closeResetConfirm();
    else this.goBack();
  }

  refresh() {
    this.rows.forEach((row) => row.render());
    this.selector.clear();
    if (this.modal) return;
    const rect = this.rows[this.selected].rect;
    drawPanel(this.selector, {
      x: rect.x, y: rect.y, w: rect.w, h: rect.h, radius: 12,
      fill: 0xffffff, fillAlpha: 0.04,
      stroke: UI.hex.focus, strokeAlpha: 0.9, strokeWidth: 2,
    });
  }

  // --- Reset save confirmation -----------------------------------------

  openResetConfirm() {
    if (this.modal) return;
    const depth = 40;
    const px = 80;
    const py = 250;
    const pw = 320;
    const ph = 190;

    const dim = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x07040f, 0.78)
      .setOrigin(0, 0).setDepth(depth).setInteractive();
    const panelG = this.add.graphics().setDepth(depth + 1);
    drawPanel(panelG, {
      x: px, y: py, w: pw, h: ph, radius: UI.radius.xl,
      fill: UI.hex.surface, fillAlpha: 0.98,
      stroke: UI.hex.red, strokeAlpha: 0.6, highlight: true,
    });
    const title = this.add.text(CX, py + 36, 'RESET SAVE?', headerStyle(18, UI.colors.white))
      .setOrigin(0.5).setDepth(depth + 2);
    const body = this.add.text(CX, py + 78,
      'This clears all progress, records\nand settings on this device.', {
        ...bodyStyle(13, UI.colors.secondary),
        align: 'center',
      }).setOrigin(0.5).setDepth(depth + 2);

    const cancel = createPillButton(this, {
      x: CX - 72, y: py + ph - 42, width: 126, height: 42,
      label: 'CANCEL', variant: 'secondary', accent: UI.colors.cyan,
      fontSize: 13, onPress: () => this.closeResetConfirm(), depth: depth + 3,
    });
    const confirm = createPillButton(this, {
      x: CX + 72, y: py + ph - 42, width: 126, height: 42,
      label: 'RESET', variant: 'primary', accent: UI.colors.red,
      fontSize: 13, onPress: () => this.confirmReset(), depth: depth + 3,
    });

    this.modal = { objects: [dim, panelG, title, body, cancel, confirm] };
    this.refresh();
  }

  closeResetConfirm() {
    if (!this.modal) return;
    this.modal.objects.forEach((obj) => obj.destroy(true));
    this.modal = null;
    this.refresh();
  }

  confirmReset() {
    this.save.reset();
    this.audio.applySettings();
    this.closeResetConfirm();
    this.refresh();
    this.flashMessage('Save reset');
  }

  flashMessage(text) {
    const msg = this.add.text(CX, 648, text, headerStyle(12, UI.colors.gold))
      .setOrigin(0.5).setDepth(30);
    this.tweens.add({
      targets: msg, alpha: 0, y: 638, duration: 1300,
      onComplete: () => msg.destroy(),
    });
  }

  goBack() {
    transitionTo(this, 'TitleScene');
  }

  update() {
    this.bg.tilePositionY -= 0.4;
  }
}
