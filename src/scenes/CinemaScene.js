import Phaser from 'phaser';
import { audio } from '../audio.js';

// Kerangka dasar cutscene: teks bergaya mengetik, jeda, ketuk untuk lanjut, tombol LEWATI,
// plus fungsi menggambar kota, bintang, dan pesawat alien dengan bentuk sederhana.
export default class CinemaScene extends Phaser.Scene {
  initCinema() {
    const { width: w, height: h } = this.scale;
    this.W = w;
    this.H = h;
    this.S = Phaser.Math.Clamp(Math.min(w, h) / 360, 1, 2.2);
    this.alive = true;
    this.skipped = false;
    this.finished = false; // scene dipakai ulang: wajib di-reset setiap kali dibuka
    this.typing = false;
    this.waitTimer = null;
    this.waitRes = null;
    this.speedUp = null;
    this.stage = this.add.container(0, 0);
    this.events.once('shutdown', () => (this.alive = false));

    // kotak teks di bawah
    this.capBg = this.add.rectangle(w / 2, h - 8, w - 16, 64 * this.S, 0x000000, 0.6).setOrigin(0.5, 1).setDepth(1000).setVisible(false);
    this.cap = this.add
      .text(w / 2, h - 8 - 32 * this.S, '', {
        fontFamily: 'monospace',
        fontSize: `${Math.round(15 * this.S)}px`,
        color: '#ffffff',
        align: 'center',
        wordWrap: { width: w - 60 },
        lineSpacing: 4,
      })
      .setOrigin(0.5)
      .setDepth(1001);

    const skip = this.add
      .text(w - 12, 12, 'LEWATI ▶▶', {
        fontFamily: 'monospace',
        fontStyle: 'bold',
        fontSize: `${Math.round(13 * this.S)}px`,
        color: '#ffd166',
        backgroundColor: '#00000099',
        padding: { x: 8, y: 4 },
      })
      .setOrigin(1, 0)
      .setDepth(1002)
      .setInteractive({ useHandCursor: true });
    skip.on('pointerdown', (p, x, y, e) => {
      e?.stopPropagation();
      this.skip();
    });
    this.input.on('pointerdown', (p, over) => {
      if (over.includes(skip)) return;
      this.tap();
    });
    this.input.keyboard.on('keydown-SPACE', () => this.tap());
    this.input.keyboard.on('keydown-ENTER', () => this.tap());
    this.input.keyboard.on('keydown-E', () => this.tap());
    this.input.keyboard.on('keydown-ESC', () => this.skip());

    // tombol volume musik (100% -> 50% -> bisu)
    const vol = this.add
      .text(12, 12, '', { fontFamily: 'monospace', fontStyle: 'bold', fontSize: `${Math.round(13 * this.S)}px`, color: '#ffffff', backgroundColor: '#00000099', padding: { x: 8, y: 4 } })
      .setDepth(1002)
      .setInteractive({ useHandCursor: true });
    const label = () => vol.setText(audio.settings.music <= 0 ? '♪ BISU' : `♪ ${Math.round(audio.settings.music * 100)}%`);
    label();
    vol.on('pointerdown', (p, x, y, e) => {
      e?.stopPropagation();
      const v = audio.settings.music;
      audio.setMusicVolume(v > 0.75 ? 0.5 : v > 0 ? 0 : 1);
      label();
    });
    this.volBtn = vol;
    this.skipBtn = skip;
  }

  // tampilkan pilihan jawaban, kembalikan nomor pilihan
  choose(question, options) {
    if (!this.alive) return Promise.resolve(0);
    const { W, H, S } = this;
    this.hideCaption();
    const box = this.add.container(0, 0).setDepth(1100);
    const bh = 34 * S;
    const top = H - 16 - options.length * (bh + 6) - 46 * S;
    box.add(this.add.rectangle(W / 2, top - 8, W - 20, H - top + 4, 0x000000, 0.78).setOrigin(0.5, 0));
    box.add(this.add.text(W / 2, top, question, { fontFamily: 'monospace', fontSize: `${Math.round(13 * S)}px`, color: '#ffd166', align: 'center', wordWrap: { width: W - 50 } }).setOrigin(0.5, 0));
    return new Promise((res) => {
      const pick = (i) => {
        if (box.done) return;
        box.done = true;
        audio.sfx('click');
        this.input.keyboard.off('keydown', keyH);
        box.destroy();
        res(i);
      };
      const keyH = (e) => {
        const d = parseInt(e.key, 10);
        if (d >= 1 && d <= options.length) pick(d - 1);
      };
      this.input.keyboard.on('keydown', keyH);
      options.forEach((o, i) => {
        const y = top + 40 * S + i * (bh + 6) + bh / 2;
        const bg = this.add.rectangle(W / 2, y, W - 60, bh, 0x2a2f50).setStrokeStyle(2, 0x9aa8ff).setInteractive({ useHandCursor: true });
        const t = this.add.text(W / 2, y, `${i + 1}. ${o}`, { fontFamily: 'monospace', fontSize: `${Math.round(12 * S)}px`, color: '#ffffff', wordWrap: { width: W - 90 } }).setOrigin(0.5);
        bg.on('pointerdown', (p, x, yy, e) => {
          e?.stopPropagation();
          pick(i);
        });
        box.add([bg, t]);
      });
    });
  }

  // jalankan minigame di atas cutscene
  minigame(cfg) {
    if (this.skipped || !this.alive) return Promise.resolve({ success: false });
    return new Promise((res) => {
      this.input.enabled = false;
      this.scene.launch('MiniGame', {
        ...cfg,
        keepMusic: true,
        onDone: (r) => {
          this.input.enabled = true;
          res(r);
        },
      });
      this.scene.bringToTop('MiniGame');
    });
  }

  heartPop(x, y) {
    audio.sfx('heart');
    const hrt = this.add.image(x, y, 'items', 40).setScale(3 * this.S).setDepth(900);
    this.tweens.add({ targets: hrt, y: y - 60 * this.S, alpha: 0, duration: 1400, onComplete: () => hrt.destroy() });
  }

  tap() {
    if (this.typing) {
      this.typeEvent?.remove();
      this.cap.setText(this.fullCap);
      this.typing = false;
      this.typeDone?.();
      return;
    }
    if (this.waitTimer) {
      this.waitTimer.remove();
      this.waitTimer = null;
      const r = this.waitRes;
      this.waitRes = null;
      r?.();
    }
  }

  skip() {
    if (this.skipped) return;
    this.skipped = true;
    this.typeEvent?.remove();
    this.typing = false;
    this.typeDone?.();
    this.tap();
  }

  wait(ms) {
    if (this.skipped || !this.alive) return Promise.resolve();
    return new Promise((res) => {
      this.waitRes = res;
      this.waitTimer = this.time.delayedCall(ms, () => {
        this.waitTimer = null;
        this.waitRes = null;
        res();
      });
    });
  }

  // tampilkan teks dengan efek mengetik, lalu jeda
  async say(text, hold = 2200) {
    if (this.skipped || !this.alive) return;
    this.capBg.setVisible(true);
    this.fullCap = text;
    this.typing = true;
    let i = 0;
    await new Promise((res) => {
      this.typeDone = res;
      this.typeEvent = this.time.addEvent({
        delay: 32,
        repeat: text.length - 1,
        callback: () => {
          i += 1;
          this.cap.setText(text.slice(0, i));
          if (i >= text.length) {
            this.typing = false;
            res();
          }
        },
      });
    });
    this.typeDone = null;
    await this.wait(hold);
  }

  hideCaption() {
    this.cap.setText('');
    this.capBg.setVisible(false);
  }

  clearStage() {
    this.tweens.killAll();
    this.stage.removeAll(true);
    this.cameras.main.resetFX();
  }

  add2(obj) {
    this.stage.add(obj);
    return obj;
  }

  // ---------------------------------------------------------------- gambar-gambar
  sky(top, bottomColor) {
    const bands = 24;
    const a = Phaser.Display.Color.HexStringToColor(top);
    const b = Phaser.Display.Color.HexStringToColor(bottomColor);
    const g = this.add.graphics();
    for (let i = 0; i < bands; i++) {
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(a, b, bands - 1, i);
      g.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1);
      g.fillRect(0, (this.H / bands) * i, this.W, this.H / bands + 1);
    }
    return this.add2(g);
  }

  stars(n = 80, maxY = 0.7) {
    for (let i = 0; i < n; i++) {
      const st = this.add2(this.add.rectangle(Math.random() * this.W, Math.random() * this.H * maxY, 2, 2, 0xffffff, Math.random() * 0.7 + 0.3));
      this.tweens.add({ targets: st, alpha: 0.1, duration: 700 + Math.random() * 1500, yoyo: true, repeat: -1 });
    }
  }

  // siluet kota. mode: 'bright' | 'ruined'
  city(groundY, mode = 'bright', seed = 3) {
    const rnd = new Phaser.Math.RandomDataGenerator([String(seed)]);
    const g = this.add.graphics();
    const windows = [];
    let x = -10;
    const S = this.S;
    while (x < this.W + 10) {
      const bw = rnd.between(34, 70) * S * 0.7;
      let bh = rnd.between(60, 190) * S * 0.7;
      if (mode === 'ruined') bh *= rnd.realInRange(0.35, 0.8);
      const col = mode === 'bright' ? rnd.pick([0x2a3260, 0x323a70, 0x262c55]) : rnd.pick([0x2a2628, 0x332e30, 0x3a3436]);
      g.fillStyle(col, 1).fillRect(x, groundY - bh, bw, bh);
      if (mode === 'ruined') {
        // atap patah
        g.fillStyle(0x000000, 0);
        const cut = rnd.between(4, 14) * S;
        g.fillStyle(col, 1).fillTriangle(x, groundY - bh, x + bw * 0.4, groundY - bh - cut, x + bw * 0.7, groundY - bh);
      } else if (rnd.frac() < 0.4) {
        g.fillStyle(0x8a94d0, 1).fillRect(x + bw / 2 - 1, groundY - bh - 14 * S, 2, 14 * S);
        const tip = this.add2(this.add.circle(x + bw / 2, groundY - bh - 14 * S, 2.5, 0xff5d5d));
        this.tweens.add({ targets: tip, alpha: 0.2, duration: 500, yoyo: true, repeat: -1 });
      }
      for (let wy = groundY - bh + 8; wy < groundY - 8; wy += 12 * S * 0.8) {
        for (let wx = x + 5; wx < x + bw - 6; wx += 10 * S * 0.8) {
          if (rnd.frac() < (mode === 'bright' ? 0.65 : 0.12)) {
            const lit = mode === 'bright' ? rnd.pick([0xffe28a, 0xfff2c0, 0x8ad8ff]) : 0x5a5030;
            windows.push(this.add.rectangle(wx, wy, 4 * S * 0.8, 5 * S * 0.8, lit).setOrigin(0));
          }
        }
      }
      x += bw + rnd.between(2, 10);
    }
    this.add2(g);
    windows.forEach((wn) => this.add2(wn));
    const ground = this.add2(this.add.rectangle(0, groundY, this.W, this.H - groundY, mode === 'bright' ? 0x1d2240 : 0x2a2420).setOrigin(0));
    return { g, windows, ground };
  }

  ufo(x, y, scale = 1) {
    const c = this.add.container(x, y);
    const S = this.S * scale;
    c.add(this.add.ellipse(0, 0, 90 * S, 22 * S, 0x4a4560));
    c.add(this.add.ellipse(0, -4 * S, 70 * S, 12 * S, 0x6a6290));
    c.add(this.add.ellipse(0, -10 * S, 32 * S, 22 * S, 0xa890e0, 0.9));
    for (let i = -3; i <= 3; i++) {
      const l = this.add.circle(i * 11 * S, 3 * S, 2.5 * S, 0xb060e0);
      this.tweens.add({ targets: l, alpha: 0.2, duration: 300, delay: (i + 3) * 80, yoyo: true, repeat: -1 });
      c.add(l);
    }
    return this.add2(c);
  }

  beam(x, topY, bottomY, width) {
    const g = this.add.graphics();
    g.fillStyle(0xd8b0ff, 0.35);
    g.fillTriangle(x - 6, topY, x + 6, topY, x + width / 2, bottomY);
    g.fillTriangle(x - 6, topY, x - width / 2, bottomY, x + width / 2, bottomY);
    g.setAlpha(0);
    this.tweens.add({ targets: g, alpha: 1, duration: 400 });
    this.tweens.add({ targets: g, alpha: 0.6, duration: 300, yoyo: true, repeat: -1, delay: 400 });
    return this.add2(g);
  }

  person(id, x, y, scale, frame = 0) {
    return this.add2(this.add.sprite(x, y, id, frame).setScale(scale).setOrigin(0.5, 1));
  }
}
