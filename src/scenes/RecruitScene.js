import Phaser from 'phaser';
import CinemaScene from './CinemaScene.js';
import { audio } from '../audio.js';
import { textureFor } from '../data/gear.js';
import { getChar } from '../data/characters.js';

// Cutscene reuni: teman yang terpencar bertemu kembali (dengan musik & efek suara)
export default class RecruitScene extends CinemaScene {
  constructor() {
    super('Recruit');
  }

  init(data) {
    this.data_ = data;
  }

  create() {
    this.cameras.main.setBackgroundColor('#05060c');
    this.initCinema();
    this.prevMusic = audio.musicKey;
    audio.playMusic('friend', this);
    this.run();
  }

  async nameCard(id) {
    const { W, H, S } = this;
    const ch = getChar(id);
    const color = ch.color;
    const bar = this.add2(this.add.rectangle(-W, H * 0.3, W * 0.9, 70 * S, 0x000000, 0.8).setOrigin(0, 0.5).setStrokeStyle(3, Phaser.Display.Color.HexStringToColor(color).color));
    const t1 = this.add2(this.add.text(-W, H * 0.3 - 14 * S, ch.name, { fontFamily: 'monospace', fontStyle: 'bold', fontSize: `${Math.round(28 * S)}px`, color }).setOrigin(0, 0.5));
    const t2 = this.add2(this.add.text(-W, H * 0.3 + 18 * S, `${ch.role}  ·  KEMBALI KE TIM!`, { fontFamily: 'monospace', fontSize: `${Math.round(12 * S)}px`, color: '#ffffff' }).setOrigin(0, 0.5));
    audio.sfx('success');
    this.tweens.add({ targets: bar, x: 0, duration: 500, ease: 'Cubic.easeOut' });
    this.tweens.add({ targets: [t1, t2], x: 30 * S, duration: 500, delay: 120, ease: 'Cubic.easeOut' });
    const spr = this.person(id, W * 0.8, H * 0.3 + 40 * S, 4 * S, 0).setDepth(5);
    spr.play(`${id}_walk_down`);
    await this.wait(2600);
  }

  walkIn(id, fromX, toX, y, scale = 3) {
    const tex = textureFor(id);
    const spr = this.person(tex, fromX, y, scale * this.S, 8);
    spr.play(`${tex}_walk_${toX < fromX ? 'left' : 'right'}`);
    this.tweens.add({ targets: spr, x: toX, duration: 1500, onComplete: () => spr.active && (spr.anims.stop(), spr.setFrame(toX < fromX ? 4 : 8)) });
    return spr;
  }

  hug(a, b) {
    this.tweens.add({ targets: a, x: (a.x + b.x) / 2 - 12 * this.S, duration: 400 });
    this.tweens.add({ targets: b, x: (a.x + b.x) / 2 + 12 * this.S, duration: 400 });
    this.time.delayedCall(420, () => this.heartPop((a.x + b.x) / 2, a.y - 100 * this.S));
  }

  async run() {
    const fn = this[`scene_${this.data_.id}`];
    if (fn) await fn.call(this);
    this.finish();
  }

  room(wall, floor) {
    const { W, H, S } = this;
    const ground = H - 90 * S;
    this.clearStage();
    this.add2(this.add.rectangle(0, 0, W, H, wall).setOrigin(0));
    this.add2(this.add.rectangle(0, ground, W, H, floor).setOrigin(0));
    return ground;
  }

  async scene_bayu() {
    const { W, S } = this;
    const ground = this.room(0x2a2030, 0xa83a4a);
    const mayor = this.person('walikota', W * 0.75, ground + 14 * S, 3 * S, 4);
    const bayu = this.person('bayu', W * 0.6, ground + 14 * S, 3 * S, 8);
    this.cameras.main.fadeIn(500);
    await this.say('Balai Kota. Seorang pemuda berbatik sedang berdebat dengan Walikota.', 1600);
    this.tweens.add({ targets: bayu, y: bayu.y - 6 * S, duration: 140, yoyo: true, repeat: 2 });
    await this.say('Bayu: "Pak, tolong percaya! Tahun depan alien akan datang!"', 1600);
    const giri = this.walkIn('giri', -40, W * 0.3, ground + 14 * S);
    this.walkIn('hana', -80, W * 0.2, ground + 14 * S);
    await this.wait(1300);
    bayu.setFrame(4);
    await this.say('Bayu: "GIRI?! HANA?!" Bayu langsung memeluk mereka.', 1600);
    this.hug(giri, bayu);
    await this.wait(700);
    void mayor;
    await this.nameCard('bayu');
  }

  async scene_nadiya() {
    const { W, S } = this;
    const ground = this.room(0x2a1f3a, 0xe8e4dc);
    for (let x = 30; x < W; x += 70 * S) {
      const cab = this.add2(this.add.rectangle(x, ground, 40 * S, 80 * S, 0x2a1f3a).setOrigin(0, 1).setStrokeStyle(2, 0xff5dc8));
      const scr = this.add2(this.add.rectangle(x + 6 * S, ground - 70 * S, 28 * S, 22 * S, 0x3fd47a).setOrigin(0));
      this.tweens.add({ targets: scr, alpha: 0.4, duration: 300 + Math.random() * 400, yoyo: true, repeat: -1 });
      void cab;
    }
    const board = this.add2(this.add.text(W * 0.5, 40 * this.S, 'SKOR TERTINGGI: NADIYA ★ 999999', { fontFamily: 'monospace', fontStyle: 'bold', fontSize: `${Math.round(13 * this.S)}px`, color: '#3fd47a', backgroundColor: '#000000' }).setOrigin(0.5));
    this.tweens.add({ targets: board, alpha: 0.3, duration: 200, yoyo: true, repeat: -1 });
    const nad = this.person('nadiya', W * 0.62, ground + 14 * S, 3 * S, 12);
    this.cameras.main.fadeIn(500);
    await this.say('Game Center. Semua papan skor menampilkan satu nama yang sama.', 1600);
    const giri = this.walkIn('giri', -40, W * 0.35, ground + 14 * S);
    await this.wait(1300);
    nad.setFrame(4);
    await this.say('Nadiya: "Sistem keamanannya terhapus... GIRI! Kamu datang tepat waktu!"', 1800);
    this.hug(giri, nad);
    await this.wait(700);
    await this.nameCard('nadiya');
  }

  async scene_fiony() {
    const { W, S } = this;
    const ground = this.room(0x3a3f4c, 0x6a7280);
    const gen = this.add2(this.add.image(W * 0.62, ground + 4 * S, 'generator_on').setScale(3 * S).setOrigin(0.5, 1));
    for (let i = 0; i < 8; i++) {
      const sp = this.add2(this.add.rectangle(W * 0.6 + Math.random() * 60 * S, ground - 60 * S, 3, 3, 0xffd23f));
      this.tweens.add({ targets: sp, y: sp.y - 30 * S, alpha: 0, duration: 400, delay: i * 120, repeat: -1 });
    }
    const fi = this.person('fiony', W * 0.48, ground + 14 * S, 3 * S, 8);
    this.cameras.main.fadeIn(500);
    await this.say('Reaktor Fusi. Kabel terakhir tersambung... lampu darurat padam satu per satu.', 1800);
    audio.sfx('zap');
    this.cameras.main.flash(300, 255, 240, 160);
    const giri = this.walkIn('giri', -40, W * 0.25, ground + 14 * S);
    await this.wait(1300);
    fi.setFrame(4);
    await this.say('Fiony: "Reaktornya stabil! Dan kalian semua selamat! Hari ini hari terbaik!"', 1800);
    this.hug(giri, fi);
    await this.wait(700);
    void gen;
    await this.nameCard('fiony');
  }

  async scene_natanael() {
    const { W, H, S } = this;
    const ground = H - 90 * S;
    this.clearStage();
    this.sky('#6aa0d8', '#d8ecff');
    this.add2(this.add.rectangle(0, ground - 30 * S, W, 50 * S, 0x3a6f8f).setOrigin(0));
    this.add2(this.add.rectangle(0, ground, W, H, 0x8d8f96).setOrigin(0));
    const nat = this.person('natanael', W * 0.6, ground + 14 * S, 3 * S, 0);
    const box = this.add2(this.add.rectangle(W * 0.6, ground - 112 * S, 120 * S, 50 * S, 0x3a6ab0).setStrokeStyle(3, 0x24306a));
    this.cameras.main.fadeIn(500);
    await this.say('Pelabuhan Baru. Natanael menahan kontainer raksasa dengan kedua tangannya!', 1800);
    for (let i = 0; i < 4 && !this.skipped; i++) {
      audio.sfx('lift', 0.7);
      this.tweens.add({ targets: box, y: box.y - 10 * S, duration: 180 });
      this.cameras.main.shake(150, 0.004);
      await this.wait(380);
    }
    this.tweens.add({ targets: box, x: W + 140 * S, angle: 20, duration: 700, ease: 'Cubic.easeIn' });
    audio.sfx('rumble');
    await this.say('Dongkrak buatan Giri mengangkat kontainer itu. Para buruh selamat!', 1600);
    const giri = this.walkIn('giri', -40, W * 0.35, ground + 14 * S);
    await this.wait(1300);
    nat.setFrame(4);
    await this.say('Natanael: "Hahaha! Giri! Aku tahu kamu pasti datang dengan alat aneh!"', 1800);
    this.hug(giri, nat);
    await this.wait(700);
    await this.nameCard('natanael');
  }

  async scene_erine() {
    const { W, S } = this;
    const ground = this.room(0xd8e4f0, 0xe8e4dc);
    for (let i = 0; i < 3; i++) {
      this.add2(this.add.rectangle(W * (0.15 + i * 0.22), ground - 6 * S, 70 * S, 26 * S, 0x5a8ad0).setOrigin(0.5, 1).setStrokeStyle(2, 0x2a3a5a));
      this.add2(this.add.rectangle(W * (0.15 + i * 0.22) - 22 * S, ground - 20 * S, 18 * S, 12 * S, 0xffffff));
    }
    const er = this.person('erine', W * 0.62, ground + 14 * S, 3 * S, 4);
    const ratna = this.person('ratna', W * 0.78, ground + 14 * S, 3 * S, 4);
    this.cameras.main.fadeIn(500);
    await this.say('Rumah Sakit. Erine meneteskan penawar ke pasien terakhir.', 1600);
    for (let i = 0; i < 12; i++) {
      const p = this.add2(this.add.circle(W * 0.3 + Math.random() * W * 0.3, ground - 30 * S, 3 * S, 0x3fd47a));
      this.tweens.add({ targets: p, y: p.y - 50 * S, alpha: 0, duration: 1200, delay: i * 80 });
    }
    audio.sfx('heart');
    await this.say('Demam Ungu mereda. Para pasien bangun dan tersenyum.', 1600);
    const giri = this.walkIn('giri', -40, W * 0.35, ground + 14 * S);
    await this.wait(1300);
    await this.say('Erine: "Giri! Hana! Kita lengkap bertujuh lagi! Sekarang... ayo selamatkan dunia, ya?"', 2000);
    this.hug(giri, er);
    await this.wait(700);
    void ratna;
    await this.nameCard('erine');
  }

  finish() {
    if (!this.alive || this.finished) return;
    this.finished = true;
    this.cameras.main.fadeOut(500);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      audio.playMusic(this.prevMusic);
      const cb = this.data_.onDone;
      this.scene.stop();
      cb?.();
    });
  }
}
