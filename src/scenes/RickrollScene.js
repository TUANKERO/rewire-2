import Phaser from 'phaser';
import { audio } from '../audio.js';

// Easter egg "Rickroll" versi REWIRE: tetap di dalam game (tidak membuka aplikasi lain).
// Lagu & penari di sini orisinal buatan REWIRE.
export default class RickrollScene extends Phaser.Scene {
  constructor() {
    super('Rickroll');
  }

  init(data) {
    this.data_ = data || {};
  }

  create() {
    const { width: W, height: H } = this.scale;
    const S = Phaser.Math.Clamp(Math.min(W, H) / 360, 1, 2.2);
    this.prevMusic = audio.musicKey;
    audio.playMusic('party');
    this.add.rectangle(0, 0, W, H, 0x0a0418, 0.96).setOrigin(0).setInteractive();
    // lantai disko
    const cols = [0xff5dc8, 0x6ad8f0, 0xffd166, 0x3fd47a, 0x9aa8ff];
    const tiles = [];
    const ts = 40 * S;
    for (let x = 0; x < W; x += ts) {
      for (let y = H * 0.62; y < H; y += ts / 2) {
        const t = this.add.rectangle(x, y, ts - 2, ts / 2 - 2, Phaser.Utils.Array.GetRandom(cols), 0.5).setOrigin(0);
        tiles.push(t);
      }
    }
    this.time.addEvent({ delay: 280, loop: true, callback: () => tiles.forEach((t) => t.setFillStyle(Phaser.Utils.Array.GetRandom(cols), 0.25 + Math.random() * 0.5)) });
    // lampu sorot
    for (let i = 0; i < 4; i++) {
      const beam = this.add.triangle(W * (0.15 + i * 0.23), 0, 0, 0, -60 * S, H * 0.7, 60 * S, H * 0.7, cols[i], 0.18).setOrigin(0.5, 0);
      this.tweens.add({ targets: beam, angle: i % 2 ? 25 : -25, duration: 900 + i * 150, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    const ball = this.add.circle(W / 2, 30 * S, 18 * S, 0xd8e4f0).setStrokeStyle(2, 0xffffff);
    this.tweens.add({ targets: ball, angle: 360, duration: 2000, repeat: -1 });
    // penari
    [-1, 0, 1].forEach((k) => {
      const d = this.add.sprite(W / 2 + k * 90 * S, H * 0.62, 'dancer', 0).setScale((k === 0 ? 4 : 3) * S).setOrigin(0.5, 1);
      d.play('dancer_dance');
      this.tweens.add({ targets: d, y: d.y - 8 * S, duration: 240, yoyo: true, repeat: -1, delay: k * 80 + 80 });
    });
    const t1 = this.add.text(W / 2, H * 0.12, 'KAMU KENA RICKROLL!', { fontFamily: 'monospace', fontStyle: 'bold', fontSize: `${Math.round(26 * S)}px`, color: '#ffd166', stroke: '#1b1624', strokeThickness: 8 }).setOrigin(0.5);
    this.tweens.add({ targets: t1, scale: 1.12, duration: 240, yoyo: true, repeat: -1 });
    this.time.addEvent({ delay: 240, loop: true, callback: () => t1.setColor(Phaser.Utils.Array.GetRandom(['#ffd166', '#ff5dc8', '#6ad8f0', '#3fd47a'])) });
    this.add
      .text(W / 2, H * 0.22, '(Versi Vorrath: lagu aslinya disensor demi hak cipta galaksi.\nYang ini lagu pesta buatan tim REWIRE. Tetap saja... kamu tertipu!)', { fontFamily: 'monospace', fontSize: `${Math.round(10 * S)}px`, color: '#e9ecf5', align: 'center' })
      .setOrigin(0.5, 0);
    audio.sfx('alarm', 0.4);
    const btn = this.add.text(W / 2, H - 20 * S, 'TUTUP ✕', { fontFamily: 'monospace', fontStyle: 'bold', fontSize: `${Math.round(14 * S)}px`, color: '#151823', backgroundColor: '#ff8a8a', padding: { x: 14, y: 6 } }).setOrigin(0.5, 1).setAlpha(0);
    this.time.delayedCall(1500, () => {
      btn.setAlpha(1).setInteractive({ useHandCursor: true });
      btn.on('pointerdown', () => this.close());
      this.input.keyboard.on('keydown-ESC', () => this.close());
      this.input.keyboard.on('keydown-ENTER', () => this.close());
    });
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    audio.playMusic(this.prevMusic);
    const cb = this.data_.onDone;
    this.scene.stop();
    cb?.();
  }
}
