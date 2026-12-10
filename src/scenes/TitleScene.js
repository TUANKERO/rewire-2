import Phaser from 'phaser';
import { CHARACTERS } from '../data/characters.js';
import { hasSave, loadGame, newGame, state, endingsSeen } from '../state.js';
import { audio } from '../audio.js';

export default class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create() {
    this.started = false;
    audio.playMusic('title2', this);
    this.build();
    this.scale.on('resize', this.rebuild, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.rebuild, this));
  }

  rebuild() {
    this.children.removeAll(true);
    this.build();
  }

  build() {
    const { width: w, height: h } = this.scale;
    const s = Phaser.Math.Clamp(Math.min(w, h) / 400, 0.8, 1.8);

    // bintang berkelip
    for (let i = 0; i < 70; i++) {
      const star = this.add.rectangle(Math.random() * w, Math.random() * h, 2, 2, 0xffffff, Math.random() * 0.8 + 0.2);
      this.tweens.add({ targets: star, alpha: 0.1, duration: 800 + Math.random() * 1600, yoyo: true, repeat: -1 });
    }

    this.add
      .text(w / 2, h * 0.17, 'REWIRE 2', {
        fontFamily: 'monospace',
        fontStyle: 'bold',
        fontSize: `${Math.round(54 * s)}px`,
        color: '#9aa8ff',
        stroke: '#1b1624',
        strokeThickness: 8,
      })
      .setOrigin(0.5);
    this.add
      .text(w / 2, h * 0.17 + 42 * s, 'Perang Melintasi Waktu', {
        fontFamily: 'monospace',
        fontSize: `${Math.round(18 * s)}px`,
        color: '#e9ecf5',
      })
      .setOrigin(0.5);

    // barisan karakter berjalan
    const gap = 40 * s;
    const startX = w / 2 - ((CHARACTERS.length - 1) * gap) / 2;
    CHARACTERS.forEach((c, i) => {
      const spr = this.add.sprite(startX + i * gap, h * 0.5, c.id, 0).setScale(2 * s);
      spr.play(`${c.id}_walk_down`);
    });

    const btnY = h * 0.72;
    const makeBtn = (y, label, color, cb) => {
      const cb0 = cb;
      cb = () => {
        audio.sfx('click');
        cb0();
      };
      const bw = 220 * s;
      const bh = 40 * s;
      const bg = this.add.rectangle(w / 2, y, bw, bh, color).setStrokeStyle(3, 0x1b1624).setInteractive({ useHandCursor: true });
      this.add
        .text(w / 2, y, label, { fontFamily: 'monospace', fontStyle: 'bold', fontSize: `${Math.round(18 * s)}px`, color: '#151823' })
        .setOrigin(0.5);
      bg.on('pointerdown', cb);
      return bg;
    };

    if (hasSave()) {
      makeBtn(btnY - 10 * s, 'LANJUTKAN', 0x3fd47a, () => this.startGame(false));
      makeBtn(btnY + 36 * s, 'MAIN BARU', 0x9aa8ff, () => this.startGame(true));
    } else {
      makeBtn(btnY, 'MULAI', 0x3fd47a, () => this.startGame(true));
    }
    // tombol volume
    const vol = this.add
      .text(12, 12, '', { fontFamily: 'monospace', fontStyle: 'bold', fontSize: `${Math.round(13 * s)}px`, color: '#ffffff', backgroundColor: '#00000099', padding: { x: 8, y: 5 } })
      .setInteractive({ useHandCursor: true });
    const lbl = () => vol.setText(`♪ Musik ${Math.round(audio.settings.music * 100)}%  ·  Efek ${Math.round(audio.settings.sfx * 100)}%`);
    lbl();
    vol.on('pointerdown', () => {
      const v = audio.settings.music;
      const nv = v > 0.75 ? 0.5 : v > 0.25 ? 0 : 1;
      audio.setMusicVolume(nv);
      audio.setSfxVolume(nv === 0 ? 0.0 : Math.max(0.6, nv));
      audio.sfx('blip');
      lbl();
    });
    this.add.text(12, 12 + 30 * s, '(ketuk untuk ubah volume)', { fontFamily: 'monospace', fontSize: '10px', color: '#6b7390' });

    this.add
      .text(w / 2, h - 30, 'Keyboard: WASD jalan · E aksi · F serang · Q ganti karakter · R ramuan · M peta · J jurnal', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#6b7390',
      })
      .setOrigin(0.5, 1);
    this.add
      .text(w / 2, h - 10, 'made by FvLL', { fontFamily: 'monospace', fontStyle: 'bold', fontSize: `${Math.round(12 * s)}px`, color: '#ffd166' })
      .setOrigin(0.5, 1);
    if (hasSave()) {
      loadGame();
      if (state.flags.finished) {
        this.add
          .text(w / 2, h * 0.17 + 66 * s, '★ TAMAT ★', { fontFamily: 'monospace', fontStyle: 'bold', fontSize: `${Math.round(13 * s)}px`, color: '#ffd166' })
          .setOrigin(0.5);
      }
    }
    const seen = endingsSeen();
    if (seen.length) {
      this.add
        .text(w - 12, 12, `Ending: ${[1, 2, 3].map((n) => (seen.includes(n) ? '★' : '☆')).join(' ')} (${seen.length}/3)`, { fontFamily: 'monospace', fontStyle: 'bold', fontSize: `${Math.round(12 * s)}px`, color: '#ffd166', backgroundColor: '#00000099', padding: { x: 8, y: 5 } })
        .setOrigin(1, 0);
    }

    this.input.keyboard.once('keydown-ENTER', () => this.startGame(!hasSave()));
  }

  startGame(fresh) {
    if (this.started) return;
    this.started = true;
    if (fresh) {
      newGame();
      this.scene.start('Intro');
      return;
    }
    loadGame();
    this.scene.start('World');
    this.scene.launch('UI');
  }
}
