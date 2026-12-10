import Phaser from 'phaser';
import CinemaScene from './CinemaScene.js';
import { audio } from '../audio.js';

// Cutscene pembuka REWIRE 2: kilas balik -> lorong waktu -> tahun 2089 -> tim terpencar -> Vorrath bergerak
export default class IntroScene extends CinemaScene {
  constructor() {
    super('Intro');
  }

  create() {
    this.cameras.main.setBackgroundColor('#05060c');
    this.initCinema();
    audio.playMusic('title', this);
    this.run();
  }

  async run() {
    const { W, H, S } = this;
    const ground = H - 80 * S - 16;
    const ids = ['giri', 'nadiya', 'natanael', 'fiony', 'hana', 'erine', 'bayu'];

    // 1. Kilas balik REWIRE 1
    this.clearStage();
    this.sky('#1a1420', '#4a3a3a');
    this.stars(40, 0.4);
    this.city(ground, 'ruined', 9);
    const label = this.add2(this.add.text(W / 2, 40 * S, 'SEBELUMNYA DI REWIRE...', { fontFamily: 'monospace', fontStyle: 'bold', fontSize: `${Math.round(13 * S)}px`, color: '#ffd166', backgroundColor: '#000000aa', padding: { x: 8, y: 3 } }).setOrigin(0.5));
    void label;
    const machine = this.add2(this.add.image(W / 2, ground + 6 * S, 'mesin_waktu').setOrigin(0.5, 1).setScale(2.6 * S));
    const team = ids.map((id, i) => this.person(id, W / 2 + (i - 3) * 34 * S, ground + 20 * S, 2.3 * S, 12));
    this.cameras.main.fadeIn(800);
    await this.say('Tahun 2147. Bumi hancur setelah alien Vorrath menculik semua orang pintar.', 2000);
    await this.say('Tujuh sahabat membangun MESIN WAKTU untuk kembali ke masa lalu dan memperingatkan Bumi.', 2200);

    // 2. Lorong waktu
    audio.sfx('portal');
    audio.playMusic('hope', this);
    this.cameras.main.flash(500, 255, 255, 255);
    this.clearStage();
    this.add2(this.add.rectangle(0, 0, W, H, 0x0a0420).setOrigin(0));
    for (let i = 0; i < 40; i++) {
      const c = Phaser.Utils.Array.GetRandom([0x9aa8ff, 0xff9cc2, 0x6ad8f0, 0xffd166]);
      const st = this.add2(this.add.rectangle(W / 2, H / 2, 4 * S, 2 * S, c));
      const a = Math.random() * Math.PI * 2;
      this.tweens.add({ targets: st, x: W / 2 + Math.cos(a) * W, y: H / 2 + Math.sin(a) * H, scaleX: 20, duration: 900 + Math.random() * 700, delay: Math.random() * 1000, repeat: -1 });
    }
    const m2 = this.add2(this.add.image(W / 2, H / 2, 'mesin_waktu').setScale(2.4 * S));
    this.tweens.add({ targets: m2, angle: 360, duration: 3000, repeat: -1 });
    await this.say('Mereka melompat melintasi waktu menuju tahun 2089... setahun sebelum invasi.', 2000);
    audio.sfx('alarm', 0.6);
    this.cameras.main.shake(1200, 0.015);
    const err = this.add2(this.add.text(W / 2, H * 0.2, 'ERROR: KOORDINAT BERGESER!', { fontFamily: 'monospace', fontStyle: 'bold', fontSize: `${Math.round(16 * S)}px`, color: '#ff5d5d', stroke: '#000', strokeThickness: 5 }).setOrigin(0.5));
    this.tweens.add({ targets: err, alpha: 0.2, duration: 150, yoyo: true, repeat: -1 });
    await this.say('Tapi kristal inti mesin retak di tengah perjalanan!', 1600);

    // 3. Mendarat di 2089
    audio.sfx('explosion', 0.7);
    this.cameras.main.flash(600, 255, 255, 255);
    this.clearStage();
    audio.playMusic('city', this);
    this.sky('#5a9ae8', '#d8f0ff');
    this.city(ground, 'bright', 4);
    for (let i = 0; i < 5; i++) {
      const car = this.add2(this.add.rectangle(-30, H * (0.15 + Math.random() * 0.25), 14 * S, 4 * S, 0x2a3260));
      this.tweens.add({ targets: car, x: W + 40, duration: 3200 + Math.random() * 2000, delay: i * 600, repeat: -1 });
    }
    this.add2(this.add.rectangle(0, ground, W, H, 0x5b7f3a).setOrigin(0));
    const year = this.add2(this.add.text(W / 2, H * 0.28, '2089', { fontFamily: 'monospace', fontStyle: 'bold', fontSize: `${Math.round(48 * S)}px`, color: '#ffd166', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5).setAlpha(0));
    this.tweens.add({ targets: year, alpha: 1, duration: 800, yoyo: true, hold: 1500 });
    this.add2(this.add.image(W * 0.5, ground + 10 * S, 'mesin_waktu').setOrigin(0.5, 1).setScale(2.4 * S).setTint(0x8a8a9a));
    const smoke = [];
    for (let i = 0; i < 5; i++) {
      const sm = this.add2(this.add.circle(W * 0.5 + (i - 2) * 10 * S, ground - 50 * S, 8 * S, 0xb0b0b8, 0.7));
      this.tweens.add({ targets: sm, y: sm.y - 60 * S, scale: 2.5, alpha: 0, duration: 2000, delay: i * 300, repeat: -1 });
      smoke.push(sm);
    }
    await this.say('Mereka mendarat di Taman Kota Nusantara. Langitnya biru. Lampu kota menyala. Semua utuh!', 2200);
    const giri = this.person('giri', W * 0.36, ground + 18 * S, 3 * S, 8);
    const hana = this.person('hana', W * 0.64, ground + 18 * S, 3 * S, 4);
    this.tweens.add({ targets: [giri, hana], y: giri.y - 8 * S, duration: 200, yoyo: true });
    await this.say('Tapi hanya Giri dan Hana yang mendarat bersama. Lima teman lainnya terlempar ke penjuru kota!', 2400);
    for (let i = 0; i < 5; i++) {
      const sp = this.add2(this.add.circle(W * 0.5, ground - 40 * S, 5 * S, 0x9aa8ff));
      this.tweens.add({ targets: sp, x: Phaser.Math.Between(0, W), y: Phaser.Math.Between(0, H * 0.4), alpha: 0, duration: 1200, delay: i * 150 });
    }
    await this.wait(900);

    // 4. Vorrath menyadari
    audio.playMusic('dark', this);
    this.clearStage();
    this.add2(this.add.rectangle(0, 0, W, H, 0x050210).setOrigin(0));
    this.stars(100, 1);
    const ms = this.add2(this.add.image(W * 0.5, H * 0.4, 'mothership').setScale(1.8 * S).setAlpha(0));
    this.tweens.add({ targets: ms, alpha: 1, duration: 1200 });
    const ring = this.add2(this.add.circle(W * 0.2, H * 0.7, 10, 0xb060e0, 0).setStrokeStyle(3, 0xb060e0));
    this.tweens.add({ targets: ring, radius: 120 * S, alpha: 0, duration: 1600, repeat: -1 });
    await this.say('Jauh di luar angkasa, kapal induk Vorrath mendeteksi riak waktu dari Bumi.', 2000);
    const king = this.add2(this.add.sprite(W * 0.5, H * 0.42, 'boss', 0).setScale(1.3 * S).setAlpha(0));
    king.play('boss_idle');
    this.tweens.add({ targets: king, alpha: 1, duration: 800 });
    audio.sfx('roar');
    await this.say('Raja Vorrath Zhar-Kael: "Manusia mencoba mengubah takdir? Menarik..."', 2200);
    await this.say('"PERCEPAT INVASI. Ambil otak terbaik mereka... sebelum mereka sempat bersiap."', 2200);

    // 5. Judul
    this.hideCaption();
    audio.playMusic('title2', this);
    this.clearStage();
    this.add2(this.add.rectangle(0, 0, W, H, 0x05060c).setOrigin(0));
    this.stars(80, 1);
    const title = this.add2(this.add.text(W / 2, H * 0.4, 'REWIRE 2', { fontFamily: 'monospace', fontStyle: 'bold', fontSize: `${Math.round(56 * S)}px`, color: '#9aa8ff', stroke: '#1b1624', strokeThickness: 8 }).setOrigin(0.5).setScale(0.6).setAlpha(0));
    const sub = this.add2(this.add.text(W / 2, H * 0.4 + 46 * S, 'Perang Melintasi Waktu', { fontFamily: 'monospace', fontSize: `${Math.round(18 * S)}px`, color: '#e9ecf5' }).setOrigin(0.5).setAlpha(0));
    audio.sfx('success');
    this.tweens.add({ targets: title, alpha: 1, scale: 1, duration: 900, ease: 'Back.easeOut' });
    this.tweens.add({ targets: sub, alpha: 1, duration: 900, delay: 500 });
    void machine;
    void team;
    void smoke;
    await this.wait(2600);
    this.finish();
  }

  finish() {
    if (!this.alive || this.finished) return;
    this.finished = true;
    this.cameras.main.fadeOut(600);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('World');
      this.scene.launch('UI');
    });
  }
}
