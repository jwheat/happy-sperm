import { GAME_WIDTH, GAME_HEIGHT, STAGES, CHARACTERS } from '../config.js';
import { startRun } from '../utils/RunState.js';
import { UI, headerStyle, valueStyle, bodyStyle } from '../utils/UiStyle.js';
import { createPillButton, drawPanel, fadeInScene, transitionTo } from '../utils/UiControls.js';

const CX = GAME_WIDTH / 2;

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOverScene');
  }

  init(data) {
    this.win = data.win || false;
    this.finalScore = data.score || 0;
    this.finalStage = data.stage || 0;
    this.totalTime = data.totalTime || 0;
    this.characterId = data.character || 'happy';
    this.runStars = data.stars || 0;
  }

  create() {
    fadeInScene(this);
    // Scrolling backdrop + soft veil so the results stay readable
    this.bg = this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'bgTile')
      .setOrigin(0, 0);
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x0c0618, 0.45).setOrigin(0, 0);

    // Music
    const audio = this.registry.get('audio');
    if (audio) {
      audio.crossfadeTo(this.win ? 'victory' : 'gameOver', 500);
      audio.setMusicIntensity(0);
      if (this.win) audio.playSfx('sfxFanfare', { volume: 0.5 });
    }
    const save = this.registry.get('save');
    const totalStars = save ? save.getTotalStars() : 0;
    const scores = save ? save.getHighScores() : [];

    // --- Heading ---
    this.add.text(CX, 72, this.win ? 'FERTILIZED!' : 'GAME OVER',
      headerStyle(this.win ? 42 : 40, this.win ? UI.colors.gold : UI.colors.red)
    ).setOrigin(0.5);

    const subtitle = this.win
      ? 'You made it to the egg!'
      : `Died in: ${STAGES[this.finalStage]?.name || 'Unknown'}`;
    this.add.text(CX, 112, subtitle, bodyStyle(16, UI.colors.secondary)).setOrigin(0.5);

    // --- Hero art ---
    this.buildHeroArt();

    // --- Final score (hero number) ---
    this.add.text(CX, 304, 'FINAL SCORE', headerStyle(12, UI.colors.muted)).setOrigin(0.5);
    this.add.text(CX, 338, String(this.finalScore),
      valueStyle(40, this.win ? UI.colors.gold : UI.colors.white)
    ).setOrigin(0.5);

    // --- Stat chips ---
    this.buildChips(totalStars);

    // --- Top swimmers ---
    this.buildHighScores(scores);

    // --- Handlers + buttons ---
    this.handleEnter = () => {
      const ch = CHARACTERS[this.characterId] || CHARACTERS.happy;
      const stage = this.win ? 0 : this.finalStage;
      startRun(this, { stage, character: this.characterId, lives: ch.lives });
      transitionTo(this, 'GameScene', { stage, score: 0, lives: ch.lives, character: this.characterId });
    };
    this.handleSpace = () => {
      transitionTo(this, 'TitleScene');
    };
    this.input.keyboard.on('keydown-ENTER', this.handleEnter, this);
    this.input.keyboard.on('keydown-SPACE', this.handleSpace, this);

    createPillButton(this, {
      x: CX, y: 610, width: 200, height: 46,
      label: 'SWIM AGAIN', variant: 'primary', accent: UI.colors.gold,
      fontSize: 16, onPress: this.handleEnter, depth: 20,
    });
    createPillButton(this, {
      x: CX, y: 664, width: 132, height: 40,
      label: 'TITLE', icon: 'back', variant: 'secondary', accent: UI.colors.cyan,
      fontSize: 13, onPress: this.handleSpace, depth: 20,
    });

    this.events.once('shutdown', () => {
      this.input.keyboard.off('keydown-ENTER', this.handleEnter, this);
      this.input.keyboard.off('keydown-SPACE', this.handleSpace, this);
    });
  }

  buildHeroArt() {
    const artY = 222;
    if (this.win) {
      // Soft rim glow kept smaller than the egg so the art stays readable
      const glow = this.add.image(CX, artY, 'glow')
        .setBlendMode(Phaser.BlendModes.ADD).setTint(0xffffaa)
        .setScale(4.4).setAlpha(0.26);
      this.tweens.add({
        targets: glow, alpha: 0.18, scale: 4.9,
        duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
      });
      const egg = this.add.image(CX, artY, 'egg').setScale(1.55);
      this.tweens.add({
        targets: egg, scaleX: 1.62, scaleY: 1.62,
        duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
      });

      const sparkles = [
        { x: -64, y: -34, s: 0.16 }, { x: 62, y: -42, s: 0.12 },
        { x: 56, y: 42, s: 0.18 }, { x: -60, y: 46, s: 0.13 },
      ];
      sparkles.forEach((sp, i) => {
        const star = this.add.image(CX + sp.x, artY + sp.y, 'starFull')
          .setScale(sp.s).setAlpha(0.8);
        this.tweens.add({
          targets: star, alpha: 0.25, scale: sp.s * 0.8,
          duration: 900, delay: i * 240, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        });
      });
    } else {
      const glow = this.add.image(CX, artY, 'glow')
        .setBlendMode(Phaser.BlendModes.ADD).setTint(0xff5c70)
        .setScale(3.2).setAlpha(0.2);
      this.tweens.add({
        targets: glow, alpha: 0.1,
        duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
      });
      const fallen = this.add.image(CX, artY, `player_${this.characterId}`)
        .setScale(1.9).setAlpha(0.95).setAngle(-16);
      this.tweens.add({
        targets: fallen, y: artY - 7, angle: -10,
        duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
      });
    }
  }

  buildChips(totalStars) {
    const y = 380;
    const h = 44;
    const w = 154;
    const gap = 10;
    const startX = CX - (w * 2 + gap) / 2;
    const g = this.add.graphics();
    for (let i = 0; i < 2; i++) {
      drawPanel(g, {
        x: startX + i * (w + gap), y, w, h, radius: 10,
        fill: UI.hex.surface, fillAlpha: 0.82,
        stroke: 0xffffff, strokeAlpha: 0.12,
      });
    }
    const c1 = startX + w / 2;
    const c2 = startX + w + gap + w / 2;

    this.add.text(c1, y + 13, 'TIME', headerStyle(12, UI.colors.muted)).setOrigin(0.5);
    this.add.text(c1, y + 30, this.formatTime(this.totalTime), valueStyle(16, UI.colors.white)).setOrigin(0.5);

    this.add.text(c2, y + 13, 'CAREER STARS', headerStyle(12, UI.colors.muted)).setOrigin(0.5);
    this.add.text(c2, y + 30, `★ ${totalStars}/${STAGES.length * 3}`,
      valueStyle(16, UI.colors.gold)).setOrigin(0.5);
  }

  buildHighScores(scores) {
    const x = 56;
    const y = 432;
    const w = 368;
    const h = 146;
    const g = this.add.graphics();
    drawPanel(g, {
      x, y, w, h, radius: UI.radius.lg,
      fill: UI.hex.surface, fillAlpha: 0.78,
      stroke: 0xffffff, strokeAlpha: 0.12, highlight: true,
    });
    this.add.text(x + 18, y + 18, 'TOP SWIMMERS', headerStyle(12, UI.colors.cyan))
      .setOrigin(0, 0.5);
    g.lineStyle(1, 0xffffff, 0.10);
    g.lineBetween(x + 16, y + 32, x + w - 16, y + 32);

    if (!scores.length) {
      this.add.text(CX, y + 76, 'No records yet', bodyStyle(14, UI.colors.secondary)).setOrigin(0.5);
      this.add.text(CX, y + 98, 'Finish a run to set your first record.', bodyStyle(12, UI.colors.muted)).setOrigin(0.5);
      return;
    }

    const rowStart = y + 46;
    const pitch = 20;
    scores.slice(0, 5).forEach((entry, i) => {
      const ry = rowStart + i * pitch;
      const ch = CHARACTERS[entry.character] || CHARACTERS.happy;
      if (i === 0) {
        g.fillStyle(0xffffff, 0.05);
        g.fillRoundedRect(x + 10, ry - 9, w - 20, 18, 4);
      }
      this.add.text(x + 24, ry, `${i + 1}`,
        bodyStyle(12, i === 0 ? UI.colors.gold : UI.colors.muted)).setOrigin(0.5);
      this.add.text(x + 114, ry, String(entry.score).padStart(7, '0'),
        valueStyle(13, i === 0 ? UI.colors.gold : UI.colors.white)).setOrigin(1, 0.5);
      this.add.text(x + 130, ry, ch.name, bodyStyle(13, UI.colors.secondary)).setOrigin(0, 0.5);
      this.add.text(x + 272, ry, `★${entry.stars}`,
        valueStyle(12, UI.colors.gold)).setOrigin(1, 0.5);
      this.add.text(x + w - 18, ry, entry.date || '',
        bodyStyle(12, UI.colors.muted)).setOrigin(1, 0.5);
    });
  }

  formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${mins}:${String(secs).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
  }

  update() {
    this.bg.tilePositionY -= 0.3;
  }
}
