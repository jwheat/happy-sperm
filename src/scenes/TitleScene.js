import { GAME_WIDTH, GAME_HEIGHT, CHARACTERS, CHARACTER_IDS, STAGES } from '../config.js';
import { startRun } from '../utils/RunState.js';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('TitleScene');
  }

  create() {
    this.selectedIndex = 0;
    this.charCenterX = GAME_WIDTH / 2;
    this.audio = this.registry.get('audio');

    // Scrolling background
    this.bg = this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'bgTile')
      .setOrigin(0, 0);

    // Title
    this.add.text(GAME_WIDTH / 2, 55, 'HAPPY SPERM', {
      fontSize: '48px',
      fontFamily: '"Rubik Wet Paint"',
      color: '#ffffff',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Subtitle
    this.add.text(GAME_WIDTH / 2, 100, 'Swim.  Fight.  Fertilize.', {
      fontSize: '18px',
      fontFamily: 'Bungee',
      color: '#ff88aa',
    }).setOrigin(0.5);

    // Career stars + best score
    const save = this.registry.get('save');
    const totalStars = save ? save.getTotalStars() : 0;
    const best = save ? save.getHighScores()[0] : null;
    this.add.text(GAME_WIDTH / 2, 120,
      `★ ${totalStars}/${STAGES.length * 3}     BEST ${best ? String(best.score).padStart(7, '0') : '-------'}`, {
        fontSize: '11px',
        fontFamily: 'Audiowide',
        color: '#ffdd88',
      }).setOrigin(0.5);

    // --- Build the character card ---
    this.buildCard();

    // Left / right arrows (outside the card so they don't slide)
    this.leftArrow = this.add.text(20, 380, '\u25C0', {
      fontSize: '36px',
      color: '#ffffff',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    this.leftArrow.on('pointerdown', () => this.cycleCharacter(-1));

    this.rightArrow = this.add.text(GAME_WIDTH - 20, 380, '\u25B6', {
      fontSize: '36px',
      color: '#ffffff',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    this.rightArrow.on('pointerdown', () => this.cycleCharacter(1));

    // --- Bottom buttons ---
    const btnY = GAME_HEIGHT - 45;
    const btnH = 36;
    const btnGap = 12;

    // "How To Play" button (yellow, left)
    const helpBtnW = 150;
    const helpBtnX = GAME_WIDTH / 2 - helpBtnW / 2 - btnGap / 2;
    const helpBg = this.add.graphics();
    helpBg.fillStyle(0xddcc00, 1);
    helpBg.fillRoundedRect(helpBtnX - helpBtnW / 2, btnY - btnH / 2, helpBtnW, btnH, 8);
    helpBg.lineStyle(1, 0xffff44, 0.6);
    helpBg.strokeRoundedRect(helpBtnX - helpBtnW / 2, btnY - btnH / 2, helpBtnW, btnH, 8);

    const helpText = this.add.text(helpBtnX, btnY, 'How To Play', {
      fontSize: '14px',
      fontFamily: 'Bungee',
      color: '#000000',
    }).setOrigin(0.5);

    const helpZone = this.add.zone(helpBtnX, btnY, helpBtnW, btnH)
      .setInteractive({ useHandCursor: true });
    helpZone.on('pointerdown', () => this.showInstructions());
    helpZone.on('pointerover', () => helpBg.setAlpha(0.8));
    helpZone.on('pointerout', () => helpBg.setAlpha(1));

    // "Play" button (green, right)
    const playBtnW = 130;
    const playBtnX = GAME_WIDTH / 2 + playBtnW / 2 + btnGap / 2;
    const playBg = this.add.graphics();
    playBg.fillStyle(0x22bb44, 1);
    playBg.fillRoundedRect(playBtnX - playBtnW / 2, btnY - btnH / 2, playBtnW, btnH, 8);
    playBg.lineStyle(1, 0x44ff66, 0.6);
    playBg.strokeRoundedRect(playBtnX - playBtnW / 2, btnY - btnH / 2, playBtnW, btnH, 8);

    const playText = this.add.text(playBtnX + 6, btnY, 'Play', {
      fontSize: '16px',
      fontFamily: 'Bungee',
      color: '#ffffff',
    }).setOrigin(0.5);

    // Play arrow icon (triangle to the left of "Play")
    const arrowX = playBtnX - 32;
    const arrowG = this.add.graphics();
    arrowG.fillStyle(0xffffff, 1);
    arrowG.fillTriangle(arrowX, btnY - 7, arrowX, btnY + 7, arrowX + 12, btnY);

    const playZone = this.add.zone(playBtnX, btnY, playBtnW, btnH)
      .setInteractive({ useHandCursor: true });
    playZone.on('pointerdown', () => this.startGame());
    playZone.on('pointerover', () => playBg.setAlpha(0.8));
    playZone.on('pointerout', () => playBg.setAlpha(1));

    // Subtle pulse on Play button
    this.tweens.add({
      targets: [playBg, playText, arrowG],
      alpha: 0.7,
      duration: 800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Settings gear (top-right) opens a small Options / Stages menu.
    // O and S stay as direct keyboard shortcuts for those scenes.
    this.menu = null;
    this.gear = this.add.image(GAME_WIDTH - 30, 30, 'gear')
      .setInteractive({ useHandCursor: true });
    this.gear.on('pointerdown', () => this.toggleMenu());
    this.gear.on('pointerover', () => this.gear.setAlpha(0.7));
    this.gear.on('pointerout', () => this.gear.setAlpha(1));
    this.gearRect = new Phaser.Geom.Rectangle(this.gear.x - 16, this.gear.y - 16, 32, 32);

    // Start title music
    if (this.audio) this.audio.playMusic('title');

    // Input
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
      if (pointer.y >= 130 && pointer.y <= 620) {
        this.swipeStartX = pointer.x;
      }
    });
    this.input.on('pointerup', (pointer) => {
      if (this.swipeStartX !== null && pointer.y >= 130 && pointer.y <= 620) {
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

  buildCard() {
    // Card dimensions
    const cardW = 340;
    const cardH = 480;

    // Container positioned at center — all children use local coords relative to (0,0) = card center
    this.card = this.add.container(this.charCenterX, 375);

    // Card background
    this.cardBg = this.add.graphics();
    this.card.add(this.cardBg);

    // Card border (drawn per-character in updateCard)
    this.cardBorder = this.add.graphics();
    this.card.add(this.cardBorder);

    // Inner highlight line at top of card
    this.cardHighlight = this.add.graphics();
    this.card.add(this.cardHighlight);

    this.charName = this.add.text(0, -cardH / 2 + 24, '', {
      fontSize: '40px',
      fontFamily: 'Oswald',
      color: '#ffff88',
      // stroke: '#000000',
      // strokeThickness: 4,
      // shadow: {
      //   offsetX: -10,
      //   offsetY: -10,
      //   color: '#ffffff',
      //   blur: 0,
      //   fill: true,
      // },
    }).setOrigin(0.5);
    this.card.add(this.charName.setDepth(2));

    // Character icon (to the left of the name)
    this.charIcon = this.add.sprite(0, -cardH / 2 + 30, 'characterIcons', 0)
      .setScale(0.2).setOrigin(1, 0.5);
    this.card.add(this.charIcon);

    // Character sprite (from spritesheet)
    this.charSprite = this.add.sprite(0, -cardH / 2 + 142, 'characterSheet', 0).setScale(.75);
    this.card.add(this.charSprite);

    // Keep the header icon above the floating portrait's black frame (containers
    // render in list order, so setDepth() on children has no effect here).
    this.card.bringToTop(this.charIcon);

    // Float the sprite (local y within container)
    this.tweens.add({
      targets: this.charSprite,
      y: -cardH / 2 + 152,
      duration: 1500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Divider line (drawn in updateCard)

    // Card content sits below the floating sprite, which ends at about
    // -cardH / 2 + 236 (142 + the float, plus half of the 223px frame at 0.75 scale).
    // Special ability
    this.charSpecial = this.add.text(0, -cardH / 2 + 252, '', {
      fontSize: '15px',
      fontFamily: 'Bungee',
      color: '#88ffaa',
    }).setOrigin(0.5);
    this.card.add(this.charSpecial);

    // Description
    this.charDesc = this.add.text(0, -cardH / 2 + 276, '', {
      fontSize: '12px',
      fontFamily: 'monospace',
      color: '#cccccc',
      wordWrap: { width: cardW - 40 },
      align: 'center',
    }).setOrigin(0.5);
    this.card.add(this.charDesc);

    // Stat bars area
    const statsLocalY = -cardH / 2 + 302;
    this.statsLocalY = statsLocalY;
    const statLabels = ['Speed', 'Acceleration', 'Health', 'Fire Power', 'Special'];
    const statKeys = ['speed', 'accel', 'health', 'firepower', 'special'];
    this.statKeys = statKeys;

    statLabels.forEach((label, i) => {
      const t = this.add.text(-cardW / 2 + 25, statsLocalY + i * 24, label, {
        fontSize: '11px',
        fontFamily: 'monospace',
        color: '#bbbbbb',
      }).setOrigin(0, 0.5);
      this.card.add(t);
    });

    this.statBarGraphics = this.add.graphics();
    this.card.add(this.statBarGraphics);

    // Quote attribution
    this.charQuoteAttribution = this.add.text(-cardW / 2 + 25, statsLocalY + 5 * 24 + 8, 'Sir Swimsworth says:', {
      fontSize: '11px',
      fontFamily: 'monospace',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0, 0.5);
    this.card.add(this.charQuoteAttribution);

    // Quote
    this.charQuote = this.add.text(0, statsLocalY + 5 * 24 + 30, '', {
      fontSize: '13px',
      fontFamily: 'monospace',
      fontStyle: 'italic',
      color: '#dff307',
      wordWrap: { width: cardW - 40 },
      align: 'center',
    }).setOrigin(0.5);
    this.card.add(this.charQuote);

    this.cardW = cardW;
    this.cardH = cardH;
  }

  drawCardBackground(ch) {
    const w = this.cardW;
    const h = this.cardH;
    const ribbonColor = ch.colors.ribbon;
    const ribbonCSS = `#${ribbonColor.toString(16).padStart(6, '0')}`;

    // Card background — dark with slight transparency
    this.cardBg.clear();
    this.cardBg.fillStyle(0x0a0a1e, 0.85);
    this.cardBg.fillRoundedRect(-w / 2, -h / 2, w, h, 12);

    // Everything above the divider (the card's top half) is solid black so the
    // bouncing character's black sprite frame blends into a full black backdrop
    this.cardBg.fillStyle(0x000000, 1);
    this.cardBg.fillRoundedRect(-w / 2, -h / 2, w, h / 2, { tl: 12, tr: 12, bl: 0, br: 0 });

    // Card border in character color
    this.cardBorder.clear();
    this.cardBorder.lineStyle(3, ribbonColor, 0.8);
    this.cardBorder.strokeRoundedRect(-w / 2, -h / 2, w, h, 12);

    // Top inner highlight
    this.cardHighlight.clear();
    this.cardHighlight.lineStyle(1, 0xffffff, 0.15);
    this.cardHighlight.strokeRoundedRect(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4, 10);

    // Divider line under sprite
    this.cardBorder.lineStyle(1, ribbonColor, 0.4);
    this.cardBorder.lineBetween(-w / 2 + 20, -h / 2 + 240, w / 2 - 20, -h / 2 + 240);

    // Update name styling
    this.charName.setColor(ribbonCSS);
    // this.charName.setShadow(0, 0, ribbonCSS, 8, false, true);
  }

  prevChar() {
    this.cycleCharacter(-1);
  }

  nextChar() {
    this.cycleCharacter(1);
  }

  cycleCharacter(dir) {
    this.selectedIndex = (this.selectedIndex + dir + CHARACTER_IDS.length) % CHARACTER_IDS.length;
    this.updateCard(dir);
  }

  updateCard(dir = 0) {
    dir = -dir;
    const id = CHARACTER_IDS[this.selectedIndex];
    const ch = CHARACTERS[id];

    // Update sprite from spritesheet
    this.charSprite.setTexture('characterSheet', ch.sheetFrame);

    // Update icon
    this.charIcon.setTexture('characterIcons', ch.iconFrame);
    // Position icon to the left of the name text
    this.charName.setText(ch.name);
    const nameHalfW = this.charName.width / 2;
    this.charIcon.x = -nameHalfW - 4;

    // Update text
    this.charSpecial.setText(ch.special);
    this.charDesc.setText(ch.description);
    this.charQuote.setText(ch.quote || '');

    // Draw card visuals in character color
    this.drawCardBackground(ch);

    // Draw stat bars
    this.drawStatBars(ch);

    // Slide the whole card from the arrow direction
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

  drawStatBars(ch) {
    const g = this.statBarGraphics;
    g.clear();

    const barX = 20;
    const barW = 18;
    const barH = 14;
    const gap = 4;
    const statColors = [0x44ffff, 0xffff44, 0xff4444, 0xff8844, 0x88ff88];

    this.statKeys.forEach((key, i) => {
      const val = ch.stats[key];
      const y = this.statsLocalY + i * 24 - barH / 2;

      for (let p = 0; p < 5; p++) {
        if (p < val) {
          g.fillStyle(statColors[i], 0.9);
        } else {
          g.fillStyle(0x333333, 0.5);
        }
        g.fillRoundedRect(barX + p * (barW + gap), y, barW, barH, 2);
      }
    });
  }

  startGame() {
    const id = CHARACTER_IDS[this.selectedIndex];
    const ch = CHARACTERS[id];
    startRun(this, { stage: 0, character: id, lives: ch.lives });
    this.audio.playSfx('sfxMenuSelect', { volume: 0.45 });
    this.scene.start('GameScene', {
      stage: 0,
      score: 0,
      lives: ch.lives,
      character: id,
    });
  }

  showInstructions() {
    this.scene.start('InstructionsScene');
  }

  showOptions() {
    this.scene.start('OptionsScene');
  }

  showStageSelect() {
    this.scene.start('StageSelectScene');
  }

  // --- Settings menu (gear button) ---

  toggleMenu() {
    if (this.menu) this.closeMenu();
    else this.openMenu();
  }

  openMenu() {
    if (this.menu) return;
    this.gear.setTexture('closeIcon'); // gear becomes a cancel button while open

    // Right-aligned under the gear, clear of the subtitle and career-stars line.
    const x = GAME_WIDTH - 110;
    const y = 52;
    const w = 94;
    const h = 92;
    this.menuRect = new Phaser.Geom.Rectangle(x, y, w, h);

    const panel = this.add.graphics();
    panel.fillStyle(0x0a0a1e, 0.96);
    panel.fillRoundedRect(x, y, w, h, 8);
    panel.lineStyle(1, 0x88ffcc, 0.7);
    panel.strokeRoundedRect(x, y, w, h, 8);
    panel.lineStyle(1, 0x88ffcc, 0.25);
    panel.lineBetween(x + 10, y + h / 2, x + w - 10, y + h / 2);

    // Wide invisible zones give each row a comfortable tap target on mobile.
    const row = (label, cy, target) => {
      const zone = this.add.zone(x + w / 2, cy, w - 12, h / 2 - 4)
        .setInteractive({ useHandCursor: true });
      const text = this.add.text(x + w / 2, cy, label, {
        fontSize: '12px', fontFamily: 'Bungee', color: '#88ffcc',
      }).setOrigin(0.5);
      zone.on('pointerdown', () => this.scene.start(target));
      zone.on('pointerover', () => text.setColor('#ffffff'));
      zone.on('pointerout', () => text.setColor('#88ffcc'));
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
