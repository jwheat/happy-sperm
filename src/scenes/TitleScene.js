import { GAME_WIDTH, GAME_HEIGHT, CHARACTERS, CHARACTER_IDS, STAGES } from '../config.js';
import { startRun } from '../utils/RunState.js';
import { UI, headerStyle, valueStyle, bodyStyle, cssColor } from '../utils/UiStyle.js';
import { createPillButton, drawPanel, fadeInScene, transitionTo } from '../utils/UiControls.js';
import { createTitleLogo } from '../ui/TitleLogo.js';

const CX = GAME_WIDTH / 2;
const CARD_W = 340;
const CARD_H = 460;
const CARD_CY = 405;

// Per-character portrait tuning (measured from the 320×223 sheet frames):
//  * dx centres each character's visible artwork horizontally in the card.
//  * top / bottom are the visible artwork's bounding rows inside the sheet
//    frame; portraits are cropped to those rows (plus padding) and edge-faded
//    so they float inside the black band with a uniform gap under the name.
const PORTRAIT_PAD = 10;     // source px kept around the artwork
const PORTRAIT_FADE = 6;     // source px alpha fade at the cropped edges
const PORTRAIT_SCALE = 0.78; // displayed scale of the 320px sheet frames
const PORTRAIT_TOP = -178;   // card-local y of the cropped frame top (band starts -180)
const CHARACTER_LAYOUT = {
  happy:    { dx: -22, top: 17, bottom: 214 },
  zip:      { dx: -12, top: 35, bottom: 214 },
  tank:     { dx: -14, top: 30, bottom: 206 },
  brainiac: { dx: -4,  top: 13, bottom: 192 },
  lucky:    { dx: -6,  top: 7,  bottom: 186 },
};
const ICON_GAP = 8;

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('TitleScene');
  }

  create() {
    fadeInScene(this);
    this.selectedIndex = 0;
    this.charCenterX = CX;
    this.audio = this.registry.get('audio');

    // Scrolling background
    this.bg = this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'bgTile')
      .setOrigin(0, 0);

    // Logo + tagline
    createTitleLogo(this, { x: CX, y: 52 });

    this.add.text(CX, 109, 'SWIM.  FIGHT.  FERTILIZE.', headerStyle(15, UI.colors.pink))
      .setOrigin(0.5);

    // Career stars + best score as stat chips
    const save = this.registry.get('save');
    const totalStars = save ? save.getTotalStars() : 0;
    const best = save ? save.getHighScores()[0] : null;
    this.buildCareerChips(totalStars, best);

    // --- Character card ---
    this.buildCard();

    // Left / right arrows (outside the card so they don't slide)
    this.buildArrow(24, CARD_CY, '◀', -1);
    this.buildArrow(GAME_WIDTH - 24, CARD_CY, '▶', 1);

    // --- Bottom buttons: one primary (Play), one secondary (How To Play) ---
    createPillButton(this, {
      x: CX - 84, y: 676, width: 156, height: 46,
      label: 'HOW TO PLAY', variant: 'secondary', accent: UI.colors.cyan,
      fontSize: 14, onPress: () => this.showInstructions(), depth: 5,
    });
    createPillButton(this, {
      x: CX + 84, y: 676, width: 156, height: 46,
      label: 'PLAY', variant: 'primary', accent: UI.colors.gold,
      fontSize: 18, onPress: () => this.startGame(), depth: 5,
    });

    // Settings gear (top-right) opens a small Options / Stages menu
    this.menu = null;
    this.gear = this.add.image(GAME_WIDTH - 38, 32, 'gear');
    this.gearRect = new Phaser.Geom.Rectangle(this.gear.x - 22, this.gear.y - 22, 44, 44);
    this.add.zone(this.gear.x, this.gear.y, 44, 44)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.toggleMenu())
      .on('pointerover', () => this.gear.setAlpha(0.75))
      .on('pointerout', () => this.gear.setAlpha(1));

    // Music
    if (this.audio) this.audio.playMusic('title');

    // Keyboard
    this.input.keyboard.on('keydown-ENTER', this.startGame, this);
    this.input.keyboard.on('keydown-SPACE', this.startGame, this);
    this.input.keyboard.on('keydown-H', this.showInstructions, this);
    this.input.keyboard.on('keydown-O', this.showOptions, this);
    this.input.keyboard.on('keydown-S', this.showStageSelect, this);
    this.input.keyboard.on('keydown-LEFT', this.prevChar, this);
    this.input.keyboard.on('keydown-RIGHT', this.nextChar, this);
    this.input.keyboard.on('keydown-A', this.prevChar, this);
    this.input.keyboard.on('keydown-D', this.nextChar, this);
    this.input.keyboard.on('keydown-ESC', this.closeMenu, this);

    // Swipe detection for mobile character cycling
    this.swipeStartX = null;
    this.input.on('pointerdown', (pointer) => {
      // A click outside the open settings menu just dismisses it.
      if (this.menu) {
        const inMenu = Phaser.Geom.Rectangle.Contains(this.menuRect, pointer.x, pointer.y);
        const inGear = Phaser.Geom.Rectangle.Contains(this.gearRect, pointer.x, pointer.y);
        if (!inMenu && !inGear) this.closeMenu();
        return;
      }
      if (pointer.y >= 160 && pointer.y <= 640) {
        this.swipeStartX = pointer.x;
      }
    });
    this.input.on('pointerup', (pointer) => {
      if (this.swipeStartX !== null && pointer.y >= 160 && pointer.y <= 640) {
        const dx = pointer.x - this.swipeStartX;
        if (Math.abs(dx) > 40) {
          this.cycleCharacter(dx < 0 ? 1 : -1);
        }
        this.swipeStartX = null;
      }
    });

    // Clean up on shutdown
    this.events.once('shutdown', () => {
      this.input.keyboard.off('keydown-ENTER', this.startGame, this);
      this.input.keyboard.off('keydown-SPACE', this.startGame, this);
      this.input.keyboard.off('keydown-H', this.showInstructions, this);
      this.input.keyboard.off('keydown-O', this.showOptions, this);
      this.input.keyboard.off('keydown-S', this.showStageSelect, this);
      this.input.keyboard.off('keydown-LEFT', this.prevChar, this);
      this.input.keyboard.off('keydown-RIGHT', this.nextChar, this);
      this.input.keyboard.off('keydown-A', this.prevChar, this);
      this.input.keyboard.off('keydown-D', this.nextChar, this);
      this.input.keyboard.off('keydown-ESC', this.closeMenu, this);
      this.input.off('pointerdown');
      this.input.off('pointerup');
    });

    // Show initial character
    this.updateCard();
  }

  buildCareerChips(totalStars, best) {
    const g = this.add.graphics();
    const chipH = 24;
    const y = 143;
    const starW = 96;
    const bestW = 136;
    const gap = 8;
    const startX = CX - (starW + gap + bestW) / 2;

    drawPanel(g, {
      x: startX, y: y - chipH / 2, w: starW, h: chipH, radius: 12,
      fill: UI.hex.bgDeep, fillAlpha: 0.6,
      stroke: 0xffffff, strokeAlpha: 0.14,
    });
    drawPanel(g, {
      x: startX + starW + gap, y: y - chipH / 2, w: bestW, h: chipH, radius: 12,
      fill: UI.hex.bgDeep, fillAlpha: 0.6,
      stroke: 0xffffff, strokeAlpha: 0.14,
    });

    this.add.text(startX + starW / 2, y, `★ ${totalStars}/${STAGES.length * 3}`,
      valueStyle(12, UI.colors.gold)).setOrigin(0.5);
    const bestLabel = best ? `BEST ${String(best.score).padStart(7, '0')}` : 'BEST --';
    this.add.text(startX + starW + gap + bestW / 2, y, bestLabel,
      valueStyle(12, UI.colors.secondary)).setOrigin(0.5);
  }

  buildArrow(x, y, glyph, dir) {
    const arrow = this.add.text(x, y, glyph, {
      fontSize: '28px', fontFamily: UI.fonts.body, color: UI.colors.white,
    }).setOrigin(0.5).setAlpha(0.85);
    const zone = this.add.zone(x, y, 44, 60).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => this.cycleCharacter(dir));
    zone.on('pointerover', () => arrow.setAlpha(1).setColor(UI.colors.gold));
    zone.on('pointerout', () => arrow.setAlpha(0.85).setColor(UI.colors.white));
  }

  buildCard() {
    const w = CARD_W;
    const h = CARD_H;

    // Container positioned at the card centre; children use local coordinates.
    this.card = this.add.container(this.charCenterX, CARD_CY);

    this.cardBg = this.add.graphics();
    this.card.add(this.cardBg);

    this.cardBorder = this.add.graphics();
    this.card.add(this.cardBorder);

    this.cardHighlight = this.add.graphics();
    this.card.add(this.cardHighlight);

    // Portrait (inside the black band, behind the header text)
    this.charSprite = this.add.sprite(0, PORTRAIT_TOP, 'characterSheet', 0)
      .setOrigin(0.5, 0).setScale(PORTRAIT_SCALE);
    this.card.add(this.charSprite);
    this.charFloatTween = null;

    // Character name + icon: always layered on top of the character graphic
    this.charName = this.add.text(0, -h / 2 + 28, '', {
      fontSize: '30px',
      fontFamily: UI.fonts.display,
      color: UI.colors.gold,
    }).setOrigin(0.5);
    this.card.add(this.charName);

    this.charIcon = this.add.sprite(0, -h / 2 + 28, 'characterIcons', 0)
      .setScale(0.2).setOrigin(1, 0.5);
    this.card.add(this.charIcon);
    this.card.bringToTop(this.charName);
    this.card.bringToTop(this.charIcon);

    // Special ability
    this.charSpecial = this.add.text(0, 24, '', {
      fontSize: '14px',
      fontFamily: UI.fonts.display,
      color: UI.colors.green,
    }).setOrigin(0.5);
    this.card.add(this.charSpecial);

    // Description
    this.charDesc = this.add.text(0, 44, '', {
      fontSize: '13px',
      fontFamily: UI.fonts.body,
      color: UI.colors.secondary,
      wordWrap: { width: w - 44 },
      align: 'center',
    }).setOrigin(0.5);
    this.card.add(this.charDesc);

    // Stat bars
    const statsLocalY = 70;
    this.statsLocalY = statsLocalY;
    const statLabels = ['Speed', 'Acceleration', 'Health', 'Fire Power', 'Special'];
    const statKeys = ['speed', 'accel', 'health', 'firepower', 'special'];
    this.statKeys = statKeys;

    statLabels.forEach((label, i) => {
      const t = this.add.text(-142, statsLocalY + i * 22, label, {
        fontSize: '12px',
        fontFamily: UI.fonts.body,
        color: UI.colors.secondary,
      }).setOrigin(0, 0.5);
      this.card.add(t);
    });

    this.statBarGraphics = this.add.graphics();
    this.card.add(this.statBarGraphics);

    // Character mantra (quote) — attribution removed; larger and highlighted
    // in the character's colour at the bottom of the card.
    this.quoteBg = this.add.graphics();
    this.card.add(this.quoteBg);

    this.charQuote = this.add.text(0, 196, '', {
      fontSize: '17px',
      fontFamily: UI.fonts.body,
      fontStyle: 'bold italic',
      color: UI.colors.focus,
      wordWrap: { width: 296 },
      align: 'center',
    }).setOrigin(0.5);
    this.card.add(this.charQuote);

    this.cardW = w;
    this.cardH = h;
  }

  drawCardBackground(ch) {
    const w = this.cardW;
    const h = this.cardH;
    const ribbonColor = ch.colors.ribbon;
    const ribbonCSS = cssColor(ribbonColor);
    const top = -h / 2;

    // Card body
    this.cardBg.clear();
    this.cardBg.fillStyle(0x120a24, 0.96);
    this.cardBg.fillRoundedRect(-w / 2, top, w, h, 16);

    // Black header + portrait window (everything above the divider). This
    // blends the icon tile and the edge-faded portraits into one dark block.
    this.cardBg.fillStyle(0x000000, 1);
    this.cardBg.fillRoundedRect(-w / 2, top, w, 236, { tl: 16, tr: 16, bl: 0, br: 0 });

    // Border in the character's colour
    this.cardBorder.clear();
    this.cardBorder.lineStyle(2, ribbonColor, 0.9);
    this.cardBorder.strokeRoundedRect(-w / 2, top, w, h, 16);

    // Divider under the portrait
    this.cardBorder.lineStyle(1, ribbonColor, 0.35);
    this.cardBorder.lineBetween(-w / 2 + 20, top + 236, w / 2 - 20, top + 236);

    // Inner top highlight
    this.cardHighlight.clear();
    this.cardHighlight.lineStyle(1, 0xffffff, 0.12);
    this.cardHighlight.strokeRoundedRect(-w / 2 + 2.5, top + 2.5, w - 5, h - 5, 14);

    // Name in character colour
    this.charName.setColor(ribbonCSS);
  }

  prevChar() { this.cycleCharacter(-1); }
  nextChar() { this.cycleCharacter(1); }

  cycleCharacter(dir) {
    this.selectedIndex = (this.selectedIndex + dir + CHARACTER_IDS.length) % CHARACTER_IDS.length;
    this.updateCard(dir);
  }

  /**
   * Build (once) a cropped, edge-faded portrait texture for a character from
   * its 320×223 sheet frame. Vertical cropping normalises the empty space
   * above the artwork; the alpha fade lets the frame's dark backing melt into
   * the black portrait band instead of showing a rectangle above the divider.
   */
  ensurePortraitTexture(id, layout) {
    const key = `portrait_${id}`;
    if (this.textures.exists(key)) return key;

    const row = CHARACTER_IDS.indexOf(id);
    const src = this.textures.get('characterSheet').getSourceImage();
    const cropTop = Math.max(0, layout.top - PORTRAIT_PAD);
    const cropBottom = Math.min(223, layout.bottom + 1 + PORTRAIT_PAD);
    const h = Math.max(1, cropBottom - cropTop);

    const tex = this.textures.createCanvas(key, 320, h);
    const ctx = tex.getContext();
    ctx.drawImage(src, 0, row * 223 + cropTop, 320, h, 0, 0, 320, h);

    // Multiply alpha by horizontal and vertical edge fades so the rectangular
    // frame backing blends invisibly into the black band.
    ctx.globalCompositeOperation = 'destination-in';
    const fx = PORTRAIT_FADE / 320;
    let g = ctx.createLinearGradient(0, 0, 320, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(fx, 'rgba(0,0,0,1)');
    g.addColorStop(1 - fx, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 320, h);

    const fy = Math.min(0.45, PORTRAIT_FADE / h);
    g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(fy, 'rgba(0,0,0,1)');
    g.addColorStop(1 - fy, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 320, h);
    ctx.globalCompositeOperation = 'source-over';
    tex.refresh();
    return key;
  }

  updateCard(dir = 0) {
    dir = -dir;
    const id = CHARACTER_IDS[this.selectedIndex];
    const ch = CHARACTERS[id];

    const layout = CHARACTER_LAYOUT[id] || { dx: 0, top: 0, bottom: 222 };

    // Portrait: cropped/faded texture, tuned horizontal offset, deterministic
    // top position inside the black band, and a gentle bob within the band.
    this.charSprite.setTexture(this.ensurePortraitTexture(id, layout));
    this.charSprite.setX(layout.dx);
    this.charSprite.setY(PORTRAIT_TOP);
    if (this.charFloatTween) this.charFloatTween.stop();
    this.charFloatTween = this.tweens.add({
      targets: this.charSprite,
      y: PORTRAIT_TOP + 4,
      duration: 1500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.charIcon.setTexture('characterIcons', ch.iconFrame);

    // Centre the [icon + name] header group as a whole in the card.
    // The icon keeps its full 290×261 frame footprint (opaque dark backing).
    this.charName.setText(ch.name);
    const nameW = this.charName.width;
    const iconW = 290 * this.charIcon.scaleX; // full frame width (opaque dark tile)
    const shift = (iconW + ICON_GAP) / 2;
    this.charName.x = shift;
    this.charIcon.x = shift - nameW / 2 - ICON_GAP;

    this.charSpecial.setText(ch.special);
    this.charDesc.setText(ch.description);
    this.charQuote.setText(ch.quote || '');

    this.drawCardBackground(ch);
    this.drawStatBars(ch);
    this.drawMantra(ch);

    if (dir !== 0) {
      if (this.cardSlideTween) this.cardSlideTween.stop();
      const slideOffset = 300;
      this.card.x = this.charCenterX - dir * slideOffset;
      this.card.setAlpha(0.2);
      this.cardSlideTween = this.tweens.add({
        targets: this.card,
        x: this.charCenterX,
        alpha: 1,
        duration: 400,
        ease: 'Back.easeOut',
      });
      this.audio.playSfx('sfxMenuMove', { volume: 0.4 });
    }
  }

  /** Highlight pill + accent colour for the character's mantra (quote). */
  drawMantra(ch) {
    const ribbon = ch.colors.ribbon;
    this.charQuote.setColor(cssColor(ribbon));
    const w = Math.min(this.charQuote.width, 296) + 36;
    const h = this.charQuote.height + 16;
    const cy = 196;
    this.quoteBg.clear();
    drawPanel(this.quoteBg, {
      x: -w / 2, y: cy - h / 2, w, h, radius: 14,
      fill: ribbon, fillAlpha: 0.16,
      stroke: ribbon, strokeAlpha: 0.5, strokeWidth: 1,
      highlight: true,
    });
  }

  drawStatBars(ch) {
    const g = this.statBarGraphics;
    g.clear();

    const accent = ch.colors.ribbon;
    const barX = 26;
    const barW = 20;
    const barH = 12;
    const gap = 4;

    this.statKeys.forEach((key, i) => {
      const val = ch.stats[key];
      const y = this.statsLocalY + i * 22 - barH / 2;
      for (let p = 0; p < 5; p++) {
        if (p < val) g.fillStyle(accent, 0.95);
        else g.fillStyle(0xffffff, 0.1);
        g.fillRoundedRect(barX + p * (barW + gap), y, barW, barH, 3);
      }
    });
  }

  startGame() {
    const id = CHARACTER_IDS[this.selectedIndex];
    const ch = CHARACTERS[id];
    startRun(this, { stage: 0, character: id, lives: ch.lives });
    this.audio.playSfx('sfxMenuSelect', { volume: 0.45 });
    transitionTo(this, 'GameScene', {
      stage: 0,
      score: 0,
      lives: ch.lives,
      character: id,
    });
  }

  showInstructions() { transitionTo(this, 'InstructionsScene'); }
  showOptions() { transitionTo(this, 'OptionsScene'); }
  showStageSelect() { transitionTo(this, 'StageSelectScene'); }

  // --- Settings menu (gear button) ---

  toggleMenu() {
    if (this.menu) this.closeMenu();
    else this.openMenu();
  }

  openMenu() {
    if (this.menu) return;
    this.gear.setTexture('closeIcon');

    const w = 112;
    const h = 96;
    const x = GAME_WIDTH - 14 - w;
    const y = 60;
    this.menuRect = new Phaser.Geom.Rectangle(x, y, w, h);

    const panel = this.add.graphics();
    drawPanel(panel, {
      x, y, w, h, radius: UI.radius.lg,
      fill: UI.hex.bgDeep, fillAlpha: 0.96,
      stroke: UI.hex.cyan, strokeAlpha: 0.7,
      highlight: true,
    });
    panel.lineStyle(1, UI.hex.cyan, 0.25);
    panel.lineBetween(x + 12, y + h / 2, x + w - 12, y + h / 2);

    const row = (label, cy, target) => {
      const zone = this.add.zone(x + w / 2, cy, w, h / 2)
        .setInteractive({ useHandCursor: true });
      const text = this.add.text(x + w / 2, cy, label, headerStyle(13, UI.colors.cyan))
        .setOrigin(0.5);
      zone.on('pointerdown', () => transitionTo(this, target));
      zone.on('pointerover', () => text.setColor(UI.colors.white));
      zone.on('pointerout', () => text.setColor(UI.colors.cyan));
      return [zone, text];
    };

    this.menu = this.add.container(0, 0, [
      panel,
      ...row('OPTIONS', y + h / 4, 'OptionsScene'),
      ...row('STAGES', y + (h * 3) / 4, 'StageSelectScene'),
    ]).setDepth(50);
  }

  closeMenu() {
    if (!this.menu) return;
    this.menu.destroy(true);
    this.menu = null;
    this.gear.setTexture('gear');
  }

  update() {
    this.bg.tilePositionY -= 0.5;
  }
}
