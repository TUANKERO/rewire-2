import Phaser from 'phaser';
import CinemaScene from './CinemaScene.js';
import { audio } from '../audio.js';
import { textureFor } from '../data/gear.js';
import { CHARACTERS, VILLAGERS } from '../data/characters.js';
import { state, endingsSeen } from '../state.js';

const IDS = ['giri', 'hana', 'nadiya', 'natanael', 'fiony', 'erine', 'bayu'];

// Tiga ending REWIRE 2 (sesuai pilihan pemain) + kredit "made by FvLL"
export default class EndingScene extends CinemaScene {
  constructor() {
    super('Ending');
  }

  init(data) {
    this.ending = data?.ending || state.flags.ending || 1;
  }

  create() {
    this.cameras.main.setBackgroundColor('#05060c');
    this.initCinema();
    this.run();
  }

  async run() {
    if (this.ending === 1) {
      await this.endingTogether();
      await this.teaser3();
    }
    else if (this.ending === 2) await this.endingSacrifice();
    else await this.endingDark();
    await this.credits();
    this.finish();
  }

  hero(id, x, y, scale, frame = 0) {
    return this.person(textureFor(id), x, y, scale, frame);
  }

  async titleCard(num, name, color, sub) {
    const { W, H, S } = this;
    this.hideCaption();
    this.clearStage();
    this.add2(this.add.rectangle(0, 0, W, H, 0x05060c).setOrigin(0));
    this.stars(60, 1);
    const t1 = this.add2(this.add.text(W / 2, H * 0.36, `ENDING ${num}`, { fontFamily: 'monospace', fontStyle: 'bold', fontSize: `${Math.round(18 * S)}px`, color: '#c9cee0' }).setOrigin(0.5).setAlpha(0));
    const t2 = this.add2(this.add.text(W / 2, H * 0.46, name, { fontFamily: 'monospace', fontStyle: 'bold', fontSize: `${Math.round(36 * S)}px`, color, stroke: '#1b1624', strokeThickness: 7 }).setOrigin(0.5).setAlpha(0));
    const t3 = this.add2(this.add.text(W / 2, H * 0.58, sub, { fontFamily: 'monospace', fontSize: `${Math.round(13 * S)}px`, color: '#ffffff', align: 'center', wordWrap: { width: W - 60 } }).setOrigin(0.5).setAlpha(0));
    this.tweens.add({ targets: t1, alpha: 1, duration: 800 });
    this.tweens.add({ targets: t2, alpha: 1, duration: 900, delay: 500 });
    this.tweens.add({ targets: t3, alpha: 1, duration: 900, delay: 1200 });
    audio.sfx('success');
    await this.wait(4200);
  }

  // ================================================================ ENDING 1: semua selamat
  async endingTogether() {
    const { W, H, S } = this;
    audio.playMusic('hope');
    this.clearStage();
    this.add2(this.add.rectangle(0, 0, W, H, 0x02030a).setOrigin(0));
    this.stars(120, 1);
    const earth = this.add2(this.add.circle(W * 0.2, H * 1.05, H * 0.55, 0x2a5aa0));
    this.add2(this.add.ellipse(W * 0.16, H * 0.78, 90 * S, 30 * S, 0x3f8a35));
    const dome = this.add2(this.add.circle(W * 0.2, H * 1.05, H * 0.6, 0x6ad8f0, 0.08).setStrokeStyle(3, 0x6ad8f0, 0.6));
    const ms = this.add2(this.add.image(W * 0.6, H * 0.35, 'mothership').setScale(1.4 * S));
    this.cameras.main.fadeIn(800);
    await this.say('Ketujuh sahabat berdiri di jantung kapal induk. Di Bumi, jutaan orang menyalakan Perisai serentak.', 2400);
    const beam = this.add2(this.add.rectangle(W * 0.2, H * 0.6, 8 * S, H * 0.5, 0x6ad8f0, 0.6).setAngle(-50));
    this.tweens.add({ targets: beam, alpha: 0.2, duration: 200, yoyo: true, repeat: -1 });
    await this.say('Sinyal Perisai Bumi mendorong kapal induk... menjauh... semakin jauh...', 2000);
    const sun = this.add2(this.add.circle(W + 60 * S, H * 0.2, 80 * S, 0xffd166));
    this.tweens.add({ targets: ms, x: W + 120 * S, y: H * 0.18, scale: 0.4 * S, duration: 3500, ease: 'Cubic.easeIn' });
    const pods = [];
    for (let i = 0; i < 7; i++) {
      const p = this.add2(this.add.image(W * 0.6, H * 0.35, 'ship_player').setScale(1.1 * S).setFlipX(true));
      pods.push(p);
      this.tweens.add({ targets: p, x: W * 0.25 + i * 8 * S, y: H * 0.7 - i * 6 * S, duration: 2400, delay: 600 + i * 120 });
    }
    await this.say('Tujuh kapsul penyelamat meluncur pulang. Kapal induk Vorrath tenggelam ke dalam Matahari.', 2400);
    audio.sfx('explosion');
    this.cameras.main.flash(800, 255, 230, 160);
    void sun;
    void earth;
    void dome;
    // pesta di kota
    audio.playMusic('ending');
    this.clearStage();
    const ground = H - 96 * S;
    this.sky('#0a1240', '#3a2a7a');
    this.stars(60, 0.5);
    this.city(ground, 'bright', 31);
    for (let i = 0; i < 14; i++) {
      const fx = Phaser.Math.Between(40, W - 40);
      this.time.delayedCall(i * 450, () => {
        if (!this.alive) return;
        const col = Phaser.Utils.Array.GetRandom([0xff5d7a, 0xffd166, 0x6ad8f0, 0x9aa8ff, 0x3fd47a]);
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          const p = this.add2(this.add.circle(fx, H * 0.25, 2.5 * S, col));
          this.tweens.add({ targets: p, x: fx + Math.cos(a) * 50 * S, y: H * 0.25 + Math.sin(a) * 50 * S, alpha: 0, duration: 900 });
        }
        audio.sfx('pickup', 0.3);
      });
    }
    const crowd = ['walikota', 'ratna', 'ilmuwan1', 'ilmuwan2', 'opaucok', 'dimas', 'putri'].filter((id) => VILLAGERS[id]);
    crowd.forEach((id, i) => {
      const p = this.person(id, 30 * S + i * 40 * S, ground + 18 * S, 2 * S, 0);
      this.tweens.add({ targets: p, y: p.y - 6 * S, duration: 300, yoyo: true, repeat: -1, delay: i * 90 });
    });
    const team = IDS.map((id, i) => this.hero(id, W * 0.5 + (i - 3) * 32 * S, ground + 20 * S, 2.6 * S, 0));
    team.forEach((t, i) => this.tweens.add({ targets: t, y: t.y - 10 * S, duration: 260, yoyo: true, repeat: -1, delay: i * 70 }));
    await this.say('Bumi selamat. Semua selamat. Untuk pertama kalinya, sejarah benar-benar berubah.', 2400);
    // Giri & Hana
    this.clearStage();
    this.sky('#05081c', '#1d2550');
    this.stars(140, 0.8);
    const g2 = H - 90 * S;
    this.add2(this.add.rectangle(0, g2, W, H, 0x3a3530).setOrigin(0));
    const giri = this.hero('giri', W * 0.44, g2 + 18 * S, 3.2 * S, 8);
    const hana = this.hero('hana', W * 0.56, g2 + 18 * S, 3.2 * S, 4);
    void giri;
    void hana;
    const hearts = state.date.hearts;
    if (hearts >= 12) {
      await this.say('Di atap Observatorium, Hana menunjuk satu bintang baru. "Aku menamainya GIRI-HANA. Rasi kita."', 2400);
      this.heartPop(W / 2, g2 - 40 * S);
      await this.say('Giri mengeluarkan cincin kecil dari kabel tembaga buatannya sendiri. "Melintasi waktu pun... maukah kamu tetap bersamaku?"', 2600);
      this.heartPop(W / 2 - 20 * S, g2 - 60 * S);
      await this.say('Hana tertawa sambil menangis. "Peluangnya 100%, bodoh."', 2200);
    } else if (hearts >= 6) {
      await this.say('Di atap Observatorium, Giri dan Hana menghitung bintang seperti biasa.', 2000);
      this.heartPop(W / 2, g2 - 40 * S);
      await this.say('Hana: "Kita punya seluruh masa depan sekarang. Ayo jalani pelan-pelan... bersama."', 2200);
    } else {
      await this.say('Di atap Observatorium, Giri dan Hana menatap langit yang aman.', 2000);
      await this.say('Hana: "Terima kasih, Giri. Untuk semuanya." Mungkin suatu hari, mereka akan jadi lebih dari sekadar sahabat.', 2400);
    }
    // masa depan berubah
    this.clearStage();
    const g3 = H - 90 * S;
    this.sky('#5a9ae8', '#d8f0ff');
    this.city(g3, 'bright', 47);
    this.add2(this.add.rectangle(0, g3, W, H, 0x5b7f3a).setOrigin(0));
    const yr = this.add2(this.add.text(W / 2, H * 0.28, '2147', { fontFamily: 'monospace', fontStyle: 'bold', fontSize: `${Math.round(44 * S)}px`, color: '#ffd166', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5));
    void yr;
    await this.say('Tahun 2147. Desa Senyap tidak pernah ada. Di tempatnya berdiri kota yang terang, penuh orang pintar dan bahagia.', 2600);
    await this.titleCard(1, 'FAJAR BARU', '#3fd47a', 'Bumi selamat dan ketujuh sahabat pulang bersama.');
  }

  // ================================================================ BERSAMBUNG KE REWIRE 3 (hanya good ending)
  async teaser3() {
    if (!this.alive) return;
    this.skipped = false;
    const { W, H, S } = this;
    const ground = H - 96 * S;
    audio.playMusic('hope');
    this.clearStage();
    this.sky('#0a1240', '#3a2a7a');
    this.stars(80, 0.6);
    this.city(ground, 'bright', 77);
    const team = IDS.map((id, i) => this.hero(id, W * 0.5 + (i - 3) * 32 * S, ground + 20 * S, 2.6 * S, 0));
    this.cameras.main.fadeIn(800);
    await this.say('Beberapa minggu kemudian. Ketujuh sahabat berkumpul di atap Markas REWIRE.', 2200);
    audio.sfx('portal');
    const portal = this.add2(this.add.ellipse(W / 2, H * 0.28, 20 * S, 10 * S, 0x9a6aff, 0.8).setStrokeStyle(4, 0xfff2a8));
    this.tweens.add({ targets: portal, width: 220 * S, height: 110 * S, duration: 1600, ease: 'Back.easeOut' });
    this.tweens.add({ targets: portal, angle: 360, duration: 3000, repeat: -1 });
    for (let i = 0; i < 24; i++) {
      const r = this.add2(this.add.text(W / 2 + Phaser.Math.Between(-100, 100) * S, H * 0.28 + Phaser.Math.Between(-50, 50) * S, Phaser.Utils.Array.GetRandom(['✦', '✧', '◇', 'ᚱ', 'ᛉ']), { fontFamily: 'monospace', fontSize: `${Math.round(12 * S)}px`, color: '#fff2a8' }));
      this.tweens.add({ targets: r, alpha: 0, angle: 180, duration: 1500, delay: i * 80, repeat: -1 });
    }
    await this.say('Tiba-tiba, lingkaran sihir raksasa muncul di langit. Bukan teknologi. Bukan alien.', 2400);
    await this.say('Suara perempuan menggema: "Wahai tujuh pahlawan pengubah takdir... dunia kami membutuhkan kalian."', 2600);
    team.forEach((t, i) => this.tweens.add({ targets: t, y: H * 0.3, alpha: 0, angle: (i - 3) * 20, scale: 0.5 * S, duration: 1800, delay: 300 + i * 150, ease: 'Sine.easeIn' }));
    this.cameras.main.shake(1500, 0.01);
    await this.say('Giri: "Tunggu, apa?! HANA, PEGANG TANGANKU!"', 2000);
    this.cameras.main.flash(900, 255, 255, 255);
    // dunia fantasi
    this.clearStage();
    const g2 = H - 90 * S;
    this.sky('#ff9a6a', '#ffd8a8');
    this.add2(this.add.circle(W * 0.78, H * 0.18, 26 * S, 0xfff2e0));
    this.add2(this.add.circle(W * 0.86, H * 0.12, 14 * S, 0xd8c8ff));
    for (let i = 0; i < 6; i++) this.add2(this.add.triangle(W * (i / 5), g2, -110 * S, 0, 0, -(90 + (i % 3) * 40) * S, 110 * S, 0, 0x5a7a9a).setOrigin(0, 0));
    // kastil
    const cxs = W * 0.3;
    this.add2(this.add.rectangle(cxs, g2, 150 * S, 90 * S, 0x6a6a8a).setOrigin(0.5, 1));
    [-60, -20, 20, 60].forEach((dx, i) => {
      const h = (i === 1 || i === 2 ? 150 : 120) * S;
      this.add2(this.add.rectangle(cxs + dx * S, g2, 26 * S, h, 0x7a7a9a).setOrigin(0.5, 1));
      this.add2(this.add.triangle(cxs + dx * S, g2 - h, -16 * S, 0, 0, -30 * S, 16 * S, 0, 0x8a3a5a).setOrigin(0, 0));
      this.add2(this.add.rectangle(cxs + dx * S + 8 * S, g2 - h - 30 * S, 10 * S, 6 * S, 0xffd166).setOrigin(0, 0.5));
    });
    this.add2(this.add.rectangle(0, g2, W, H, 0x4a7a3a).setOrigin(0));
    // naga
    const dragon = this.add.container(W + 120 * S, H * 0.3);
    this.add2(dragon);
    const body = this.add.ellipse(0, 0, 70 * S, 22 * S, 0x2a1a3a);
    const neck = this.add.triangle(-30 * S, -4 * S, 0, 0, -36 * S, -18 * S, -30 * S, 6 * S, 0x2a1a3a);
    const wingA = this.add.triangle(0, -6 * S, -20 * S, 0, 10 * S, -50 * S, 30 * S, 0, 0x3a2a4a);
    const tail = this.add.triangle(34 * S, 0, 0, -6 * S, 50 * S, 8 * S, 0, 6 * S, 0x2a1a3a);
    const eye = this.add.circle(-62 * S, -20 * S, 2 * S, 0xff5d3a);
    dragon.add([wingA, body, neck, tail, eye]);
    this.tweens.add({ targets: wingA, scaleY: -0.6, duration: 300, yoyo: true, repeat: -1 });
    this.tweens.add({ targets: dragon, x: -160 * S, duration: 6000 });
    audio.sfx('roar', 0.6);
    const fallen = IDS.map((id, i) => this.hero(id, W * 0.58 + (i - 3) * 30 * S, g2 + 18 * S, 2.4 * S, i % 2 ? 4 : 8));
    fallen.forEach((f, i) => this.tweens.add({ targets: f, y: f.y - 6 * S, duration: 200, yoyo: true, delay: i * 90 }));
    await this.say('Mereka terbangun di padang rumput asing. Dua bulan di langit. Kastil di kejauhan. Dan seekor NAGA terbang di atas kepala.', 2800);
    await this.say('Nadiya: "...Tidak ada sinyal. Tidak ada internet. Ini bukan Bumi."', 2200);
    await this.say('Hana: "Ini... dunia lain. Kita terlempar ke ISEKAI."', 2200);
    await this.say('Giri: "Oke. Tujuh orang, nol peta, satu naga. Seperti biasa, kan?"', 2200);
    this.hideCaption();
    this.clearStage();
    this.add2(this.add.rectangle(0, 0, W, H, 0x05060c).setOrigin(0));
    this.stars(60, 1);
    const t1 = this.add2(this.add.text(W / 2, H * 0.36, 'BERSAMBUNG...', { fontFamily: 'monospace', fontStyle: 'bold', fontSize: `${Math.round(18 * S)}px`, color: '#c9cee0' }).setOrigin(0.5).setAlpha(0));
    const t2 = this.add2(this.add.text(W / 2, H * 0.48, 'REWIRE 3', { fontFamily: 'monospace', fontStyle: 'bold', fontSize: `${Math.round(44 * S)}px`, color: '#d8b0ff', stroke: '#1b1624', strokeThickness: 8 }).setOrigin(0.5).setAlpha(0));
    const t3 = this.add2(this.add.text(W / 2, H * 0.6, 'Petualangan di Dunia Lain', { fontFamily: 'monospace', fontSize: `${Math.round(15 * S)}px`, color: '#ffffff' }).setOrigin(0.5).setAlpha(0));
    this.tweens.add({ targets: t1, alpha: 1, duration: 800 });
    this.tweens.add({ targets: t2, alpha: 1, duration: 900, delay: 700 });
    this.tweens.add({ targets: t3, alpha: 1, duration: 900, delay: 1400 });
    audio.sfx('success');
    await this.wait(4500);
  }

  // ================================================================ ENDING 2: pengorbanan Bayu
  async endingSacrifice() {
    const { W, H, S } = this;
    audio.playMusic('sad');
    this.clearStage();
    const ground = H - 100 * S;
    this.add2(this.add.rectangle(0, 0, W, H, 0x1a0a20).setOrigin(0));
    this.add2(this.add.rectangle(0, ground, W, H, 0x2a1a40).setOrigin(0));
    const core = this.add2(this.add.circle(W * 0.72, H * 0.35, 40 * S, 0xff3b5d, 0.6));
    this.tweens.add({ targets: core, scale: 1.3, duration: 260, yoyo: true, repeat: -1 });
    const bayu = this.hero('bayu', W * 0.6, ground + 16 * S, 3 * S, 8);
    const others = IDS.filter((x) => x !== 'bayu').map((id, i) => this.hero(id, W * 0.12 + i * 26 * S, ground + 16 * S, 2.4 * S, 8));
    this.cameras.main.fadeIn(700);
    await this.say('Bayu berjalan sendirian menuju ruang kendali.', 1800);
    await this.say('Giri: "BAYU! Jangan! Kita cari cara lain!"', 1800);
    await this.say('Bayu: "Aku sejarawan, Giri. Aku tahu kapan sebuah halaman harus ditulis. Ini halamanku."', 2400);
    await this.say('Bayu: "Bilang ke anak-anak di Desa Pelangi... sejarah itu ditulis oleh orang yang berani."', 2400);
    this.walkTo(bayu, 'bayu', W * 0.72, 1600);
    others.forEach((o) => this.walkTo(o, o.texture.key.split('_')[0], o.x - W, 2200));
    await this.wait(1200);
    // ledakan di langit
    this.clearStage();
    this.add2(this.add.rectangle(0, 0, W, H, 0x02030a).setOrigin(0));
    this.stars(120, 1);
    this.add2(this.add.circle(W * 0.25, H * 1.05, H * 0.55, 0x2a5aa0));
    const ms = this.add2(this.add.image(W * 0.6, H * 0.35, 'mothership').setScale(1.4 * S));
    for (let i = 0; i < 6; i++) {
      const p = this.add2(this.add.image(W * 0.6, H * 0.35, 'ship_player').setScale(1.1 * S).setFlipX(true));
      this.tweens.add({ targets: p, x: W * 0.28 + i * 8 * S, y: H * 0.72 - i * 6 * S, duration: 2200, delay: i * 120 });
    }
    this.tweens.add({ targets: ms, x: W + 100 * S, y: H * 0.1, scale: 0.6 * S, duration: 3500, delay: 800, ease: 'Cubic.easeIn' });
    await this.say('Enam kapsul pulang ke Bumi. Kapal induk berbelok... menjauh dari Bumi...', 2400);
    audio.sfx('explosion');
    this.cameras.main.flash(1200, 255, 255, 255);
    await this.say('...dan meledak di kejauhan, seperti bintang yang terlahir.', 2200);
    // monumen
    this.clearStage();
    const g2 = H - 90 * S;
    this.sky('#e8906a', '#ffd8a8');
    this.city(g2, 'bright', 13);
    this.add2(this.add.rectangle(0, g2, W, H, 0x8c8678).setOrigin(0));
    this.add2(this.add.rectangle(W / 2, g2 + 4 * S, 70 * S, 26 * S, 0x9aa3ad).setOrigin(0.5, 1).setStrokeStyle(2, 0x5a6270));
    this.add2(this.add.sprite(W / 2, g2 - 20 * S, 'bayu', 0).setScale(3.2 * S).setOrigin(0.5, 1).setTint(0xc0b8a8));
    this.add2(this.add.text(W / 2, g2 - 8 * S, 'BAYU · SANG DIPLOMAT', { fontFamily: 'monospace', fontStyle: 'bold', fontSize: `${Math.round(9 * S)}px`, color: '#1b1624' }).setOrigin(0.5));
    IDS.filter((x) => x !== 'bayu').forEach((id, i) => this.hero(id, W * 0.18 + i * (i < 3 ? 30 : 30) * S + (i >= 3 ? W * 0.42 : 0), g2 + 20 * S, 2.4 * S, 12));
    await this.say('Setahun kemudian, sebuah patung berdiri di depan Balai Kota.', 2000);
    await this.say('Hana menggenggam tangan Giri. "Dia menulis halaman terakhirnya dengan indah."', 2200);
    await this.say('Di buku sejarah tahun 2147, nama Bayu ditulis di halaman pertama.', 2200);
    await this.titleCard(2, 'SANG DIPLOMAT', '#ffd166', 'Bumi selamat berkat pengorbanan Bayu.');
  }

  walkTo(spr, id, x, dur) {
    const tex = spr.texture.key;
    if (this.anims.exists(`${tex}_walk_right`)) spr.play(`${tex}_walk_${x < spr.x ? 'left' : 'right'}`);
    this.tweens.add({ targets: spr, x, duration: dur, onComplete: () => spr.active && spr.anims.stop() });
    void id;
  }

  // ================================================================ ENDING 3: Bumi jatuh
  async endingDark() {
    const { W, H, S } = this;
    audio.playMusic('dark');
    this.clearStage();
    const ground = H - 100 * S;
    this.add2(this.add.rectangle(0, 0, W, H, 0x1a0a20).setOrigin(0));
    this.add2(this.add.rectangle(0, ground, W, H, 0x2a1a40).setOrigin(0));
    const king = this.add2(this.add.sprite(W * 0.72, ground + 10 * S, 'boss', 0).setScale(1.1 * S).setOrigin(0.5, 1));
    king.play('boss_idle');
    const team = IDS.map((id, i) => this.hero(id, W * 0.12 + i * 28 * S, ground + 16 * S, 2.4 * S, 8));
    this.cameras.main.fadeIn(700);
    await this.say('Raja Vorrath tertawa. "Bodoh. Vorrath tidak pernah menepati janji pada mangsa."', 2400);
    audio.sfx('portal');
    team.forEach((t, i) => {
      const b = this.add2(this.add.rectangle(t.x, 0, 22 * S, ground + 16 * S, 0xd8b0ff, 0.35).setOrigin(0.5, 0));
      void b;
      this.tweens.add({ targets: t, y: H * 0.15, alpha: 0, duration: 2200, delay: 400 + i * 200, ease: 'Sine.easeIn' });
    });
    await this.say('Sinar ungu mengurung ketujuh sahabat satu per satu.', 2200);
    // kota padam
    this.clearStage();
    const g2 = H - 90 * S;
    this.sky('#0a0e2a', '#2a2050');
    this.stars(40, 0.4);
    const c = this.city(g2, 'bright', 21);
    const ships = [this.ufo(W * 0.2, -60 * S, 0.8), this.ufo(W * 0.5, -80 * S, 1.2), this.ufo(W * 0.8, -60 * S, 0.8)];
    ships.forEach((sh, i) => this.tweens.add({ targets: sh, y: H * (0.14 + i * 0.03), duration: 2000, delay: i * 300, ease: 'Sine.easeOut' }));
    await this.say('Tanpa Perisai, ribuan kapal Vorrath turun ke Bumi.', 2000);
    c.windows.forEach((wn) => this.tweens.add({ targets: wn, alpha: 0, duration: 300, delay: Math.random() * 2500 }));
    const dark = this.add2(this.add.rectangle(0, 0, W, H, 0x000000, 0).setOrigin(0));
    this.tweens.add({ targets: dark, fillAlpha: 0.6, duration: 3000 });
    await this.say('Satu per satu, lampu kota padam. Semua orang pintar dibawa pergi.', 2400);
    await this.say('Kali ini, tidak ada yang tersisa untuk menemukan buku catatan di reruntuhan.', 2400);
    await this.titleCard(3, 'MALAM ABADI', '#ff5d7a', 'Bumi jatuh ke tangan Vorrath.\n(Masih ada pilihan lain... coba lagi?)');
  }

  // ================================================================ kredit
  async credits() {
    if (!this.alive) return;
    audio.playMusic(this.ending === 3 ? 'sad' : 'ending');
    this.skipped = false;
    const { W, H, S } = this;
    this.clearStage();
    this.add2(this.add.rectangle(0, 0, W, H, 0x05060c).setOrigin(0));
    this.stars(70, 1);
    const roll = this.add.container(0, H + 20);
    this.add2(roll);
    let y = 0;
    const line = (text, size, color, gap = 14) => {
      const t = this.add.text(W / 2, y, text, { fontFamily: 'monospace', fontStyle: 'bold', fontSize: `${Math.round(size * S)}px`, color, align: 'center', wordWrap: { width: W - 40 } }).setOrigin(0.5, 0);
      roll.add(t);
      y += t.height + gap * S;
    };
    line('REWIRE 2', 40, '#9aa8ff', 4);
    line('Perang Melintasi Waktu', 16, '#e9ecf5', 40);
    line('MADE BY', 12, '#ffd166', 6);
    line('FvLL', 34, '#ffffff', 44);
    line('PEMERAN', 12, '#ffd166', 16);
    CHARACTERS.forEach((ch) => {
      const spr = this.add.sprite(W / 2 - 100 * S, y + 16 * S, ch.id, 0).setScale(1.6 * S);
      spr.play(`${ch.id}_walk_down`);
      if (this.ending === 3) spr.setTint(0x6a6a7a);
      roll.add(spr);
      roll.add(this.add.text(W / 2 - 70 * S, y + 4 * S, ch.name, { fontFamily: 'monospace', fontStyle: 'bold', fontSize: `${Math.round(14 * S)}px`, color: ch.color }));
      roll.add(this.add.text(W / 2 - 70 * S, y + 22 * S, ch.role, { fontFamily: 'monospace', fontSize: `${Math.round(10 * S)}px`, color: '#c9cee0' }));
      y += 50 * S;
    });
    y += 20 * S;
    line('WARGA NUSANTARA 2089', 12, '#ffd166', 8);
    const names = Object.values(VILLAGERS).map((v) => v.name);
    for (let i = 0; i < names.length; i += 4) line(names.slice(i, i + 4).join(' · '), 9, '#c9cee0', 3);
    y += 20 * S;
    line('PENJAHAT', 12, '#ffd166', 6);
    line('Raja Vorrath Zhar-Kael', 14, '#ff7ad8', 30);
    line('CERITA, DESAIN & PEMROGRAMAN', 12, '#ffd166', 6);
    line('FvLL', 18, '#ffffff', 30);
    line('Dibuat dengan Phaser 3', 10, '#6b7390', 30);
    const seen = endingsSeen();
    line(`Ending ditemukan: ${seen.length}/3  ${[1, 2, 3].map((n) => (seen.includes(n) ? '★' : '☆')).join(' ')}`, 12, '#ffd166', 30);
    if (this.ending === 1) line('Bersambung ke REWIRE 3: Petualangan di Dunia Lain', 12, '#d8b0ff', 20);
    line('Terima kasih sudah bermain!', 16, '#3fd47a', 12);
    line('made by FvLL', 14, '#ffffff', 0);
    const total = y + H * 0.6;
    await new Promise((res) => {
      const tw = this.tweens.add({ targets: roll, y: H * 0.4 - y, duration: total * 13, ease: 'Linear', onComplete: res });
      this.speedUp = () => tw.setTimeScale(5);
    });
    await this.wait(2500);
  }

  tap() {
    if (this.speedUp) {
      this.speedUp();
      return;
    }
    super.tap();
  }

  finish() {
    if (!this.alive || this.finished) return;
    this.finished = true;
    this.cameras.main.fadeOut(900);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Title'));
  }
}
