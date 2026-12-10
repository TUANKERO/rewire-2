import Phaser from 'phaser';
import CinemaScene from './CinemaScene.js';
import { audio } from '../audio.js';
import { textureFor } from '../data/gear.js';
import { state, earthSupport, GOOD_ENDING_SUPPORT } from '../state.js';

// Cutscene alur cerita REWIRE 2: perisai · kidnap · rescue · shield · final (pilihan ending)
export default class StoryScene extends CinemaScene {
  constructor() {
    super('Story');
  }

  init(data) {
    this.data_ = data;
  }

  create() {
    this.cameras.main.setBackgroundColor('#05060c');
    this.initCinema();
    this.prevMusic = audio.musicKey;
    this.result = 0;
    this.run();
  }

  async run() {
    const fn = this[`story_${this.data_.id}`];
    if (fn) await fn.call(this);
    this.finish();
  }

  hero(id, x, y, scale, frame = 0) {
    return this.person(textureFor(id), x, y, scale, frame);
  }

  walk(spr, id, toX, dur = 1400) {
    const tex = textureFor(id);
    spr.play(`${tex}_walk_${toX < spr.x ? 'left' : 'right'}`);
    this.tweens.add({ targets: spr, x: toX, duration: dur, onComplete: () => spr.active && (spr.anims.stop(), spr.setFrame(0)) });
  }

  team(ids, y, scale, x0, gap) {
    return ids.map((id, i) => this.hero(id, x0 + i * gap, y, scale, 0));
  }

  hologram(x, y, scale) {
    const h = this.add2(this.add.sprite(x, y, 'boss', 0).setScale(scale).setTint(0xb060e0).setAlpha(0.75));
    h.play('boss_idle');
    this.tweens.add({ targets: h, alpha: 0.45, duration: 120, yoyo: true, repeat: -1, repeatDelay: 900 });
    return h;
  }

  // ---------------------------------------------------------------- Walikota percaya
  async story_perisai() {
    const { W, H, S } = this;
    const ground = H - 90 * S;
    audio.playMusic('dark');
    this.clearStage();
    this.add2(this.add.rectangle(0, 0, W, H, 0x2a2030).setOrigin(0));
    this.add2(this.add.rectangle(0, ground, W, H, 0xa83a4a).setOrigin(0));
    for (let x = 30; x < W; x += 120 * S) this.add2(this.add.rectangle(x, ground - 150 * S, 60 * S, 110 * S, 0x6b4a2b).setOrigin(0));
    const mayor = this.person('walikota', W * 0.7, ground + 14 * S, 3 * S, 4);
    const team = this.team(['giri', 'hana', 'bayu', 'nadiya'], ground + 14 * S, 3 * S, W * 0.16, 34 * S);
    team.forEach((t) => t.setFrame(8));
    this.cameras.main.fadeIn(600);
    await this.say('Balai Kota. Nadiya memutar Rekaman Vorrath di layar besar.', 1600);
    const holo = this.hologram(W * 0.46, H * 0.34, 1.4 * S);
    audio.sfx('roar', 0.5);
    await this.say('"...Target: Bumi. Ambil semua otak terbaik. Invasi DIPERCEPAT. Mesin waktu mereka meninggalkan jejak..."', 2600);
    holo.destroy();
    this.tweens.add({ targets: mayor, y: mayor.y - 6, duration: 150, yoyo: true });
    await this.say('Walikota Arjuna terdiam lama. Lalu ia berdiri.', 1600);
    audio.playMusic('hope');
    const globe = this.add2(this.add.circle(W * 0.46, H * 0.34, 50 * S, 0x2a5aa0));
    this.add2(this.add.ellipse(W * 0.44, H * 0.32, 40 * S, 20 * S, 0x3f8a35));
    const dome = this.add2(this.add.circle(W * 0.46, H * 0.34, 50 * S, 0x6ad8f0, 0).setStrokeStyle(3, 0x6ad8f0));
    this.tweens.add({ targets: dome, radius: 70 * S, duration: 1600, yoyo: true, repeat: -1 });
    void globe;
    await this.say('"Kalau begitu, kita bangun PERISAI BUMI. Kubah energi yang melindungi seluruh planet."', 2400);
    await this.say('"Tujuh modul. Tujuh keahlian. Kalian bertujuh... kalian harapan kami."', 2200);
  }

  // ---------------------------------------------------------------- penculikan ilmuwan
  async story_kidnap() {
    const { W, H, S } = this;
    const ground = H - 90 * S;
    audio.playMusic('dark');
    this.clearStage();
    this.sky('#05081c', '#2a1a40');
    this.stars(70, 0.5);
    this.city(ground, 'bright', 11);
    this.add2(this.add.rectangle(W * 0.5, ground, 200 * S, 90 * S, 0x5a6270).setOrigin(0.5, 1));
    this.add2(this.add.text(W * 0.5, ground - 80 * S, 'LAB RISET', { fontFamily: 'monospace', fontStyle: 'bold', fontSize: `${Math.round(12 * S)}px`, color: '#6ad8f0' }).setOrigin(0.5));
    const laras = this.person('ilmuwan1', W * 0.45, ground + 12 * S, 3 * S, 0);
    const hadi = this.person('ilmuwan2', W * 0.55, ground + 12 * S, 3 * S, 0);
    this.cameras.main.fadeIn(600);
    await this.say('Malam itu, di Lab Riset Nasional...', 1400);
    audio.sfx('alarm', 0.6);
    const ship = this.ufo(W * 0.5, -60 * S, 1.2);
    this.tweens.add({ targets: ship, y: H * 0.2, duration: 1800, ease: 'Sine.easeOut' });
    await this.say('Sebuah kapal Vorrath turun tanpa suara.', 1400);
    audio.sfx('portal', 0.7);
    const beam = this.beam(W * 0.5, H * 0.22, ground + 14 * S, 140 * S);
    [laras, hadi].forEach((p, i) => this.tweens.add({ targets: p, y: H * 0.24, alpha: 0, angle: i ? 20 : -20, scale: 1.4 * S, duration: 2400, delay: 300 + i * 300, ease: 'Sine.easeIn' }));
    await this.say('"TOLONG!" Dr. Laras dan Prof. Hadi terangkat ke dalam kapal!', 2200);
    beam.destroy();
    const giri = this.hero('giri', -30, ground + 12 * S, 3 * S, 8);
    const hana = this.hero('hana', -70, ground + 12 * S, 3 * S, 8);
    this.walk(giri, 'giri', W * 0.3, 1200);
    this.walk(hana, 'hana', W * 0.22, 1200);
    this.tweens.add({ targets: ship, x: W + 200, y: -100, duration: 1600, delay: 600, ease: 'Cubic.easeIn' });
    await this.say('Giri dan Hana datang... terlambat beberapa detik.', 1800);
    await this.say('Hana: "Sejarah terulang! Mereka menculik para jenius, persis seperti di masa depan kita!"', 2200);
    await this.say('Giri: "Tidak kali ini. Kita kejar mereka... ke luar angkasa kalau perlu!"', 2000);
  }

  // ---------------------------------------------------------------- penyelamatan
  async story_rescue() {
    const { W, H, S } = this;
    audio.playMusic('friend');
    this.clearStage();
    this.add2(this.add.rectangle(0, 0, W, H, 0x02030a).setOrigin(0));
    this.stars(120, 1);
    const ship = this.add2(this.add.image(W * 0.65, H * 0.45, 'ship_kidnap').setScale(3 * S));
    const garuda = this.add2(this.add.image(-80, H * 0.5, 'ship_player').setScale(2.5 * S));
    this.cameras.main.fadeIn(500);
    this.tweens.add({ targets: garuda, x: W * 0.4, duration: 1500, ease: 'Cubic.easeOut' });
    await this.say('Garuda-1 menempel di lambung kapal penculik!', 1600);
    audio.sfx('zap');
    this.cameras.main.flash(300, 255, 255, 255);
    await this.say('Nadiya meretas pintu, Natanael mendobraknya, dan tim menyerbu masuk!', 2000);
    this.clearStage();
    const ground = H - 90 * S;
    this.add2(this.add.rectangle(0, 0, W, H, 0x1a1030).setOrigin(0));
    this.add2(this.add.rectangle(0, ground, W, H, 0x2a1a40).setOrigin(0));
    const cage = this.add2(this.add.rectangle(W * 0.7, ground, 110 * S, 90 * S, 0xb060e0, 0.25).setOrigin(0.5, 1).setStrokeStyle(3, 0xff5dc8));
    const laras = this.person('ilmuwan1', W * 0.66, ground + 10 * S, 3 * S, 0);
    const hadi = this.person('ilmuwan2', W * 0.74, ground + 10 * S, 3 * S, 0);
    const team = this.team(['giri', 'nadiya', 'natanael'], ground + 10 * S, 3 * S, W * 0.18, 36 * S);
    team.forEach((t) => t.setFrame(8));
    await this.say('Di dalam, para ilmuwan terkurung di sel energi.', 1500);
    audio.sfx('explosion', 0.6);
    this.cameras.main.shake(300, 0.01);
    this.tweens.add({ targets: cage, alpha: 0, duration: 400 });
    await this.say('Fiony membalikkan aliran listriknya. Sel energi padam!', 1600);
    this.tweens.add({ targets: [laras, hadi], y: laras.y - 10 * S, duration: 200, yoyo: true, repeat: 2 });
    await this.say('Dr. Laras: "Kalian... anak-anak dari masa depan itu? Terima kasih!"', 2000);
    await this.say('Prof. Hadi: "Aku sempat melihat isi kapal mereka. Senjata, inti energi... aku tahu cara melawan mereka sekarang!"', 2400);
  }

  // ---------------------------------------------------------------- perisai bumi menyala
  async story_shield() {
    const { W, H, S } = this;
    const ground = H - 90 * S;
    audio.playMusic('hope');
    this.clearStage();
    this.sky('#0a1240', '#3a2a7a');
    this.stars(90, 0.6);
    this.city(ground, 'bright', 21);
    const tower = this.add2(this.add.image(W * 0.5, ground + 4 * S, 'tower_off').setScale(3 * S).setOrigin(0.5, 1));
    const team = this.team(['giri', 'hana', 'nadiya', 'natanael', 'fiony', 'erine', 'bayu'], ground + 14 * S, 2.4 * S, W * 0.5 - 3 * 30 * S, 30 * S);
    team.forEach((t) => t.setFrame(12));
    this.cameras.main.fadeIn(600);
    await this.say('Pusat Kota. Ketujuh anggota REWIRE berdiri di depan Menara Perisai.', 1800);
    const colors = [0xffa94d, 0xb060e0, 0x3fd47a, 0xd8e4f0, 0x6ad8f0, 0x9aa8ff, 0xffd166];
    for (let i = 0; i < 7 && !this.skipped; i++) {
      audio.sfx('zap', 0.4);
      this.add2(this.add.circle(W * 0.5 - 18 * S + i * 6 * S, ground - 60 * S, 3 * S, colors[i]));
      await this.wait(250);
    }
    tower.setTexture('tower_on');
    audio.sfx('portal');
    const beam = this.add2(this.add.rectangle(W * 0.5, 0, 14 * S, ground - 200 * S, 0x6ad8f0, 0.7).setOrigin(0.5, 0));
    this.tweens.add({ targets: beam, alpha: 0.3, duration: 200, yoyo: true, repeat: -1 });
    const dome = this.add2(this.add.ellipse(W * 0.5, ground, W * 0.2, H * 0.2, 0x6ad8f0, 0.12).setStrokeStyle(3, 0x6ad8f0, 0.8));
    this.tweens.add({ targets: dome, width: W * 2.2, height: H * 1.9, duration: 2200, ease: 'Sine.easeOut' });
    this.cameras.main.flash(500, 160, 220, 255);
    await this.say('PERISAI BUMI MENYALA! Kubah cahaya membentang ke seluruh langit!', 2200);
    audio.playMusic('dark');
    const ms = this.add2(this.add.image(W * 0.5, -120 * S, 'mothership').setScale(1.6 * S));
    this.tweens.add({ targets: ms, y: H * 0.18, duration: 2500, ease: 'Sine.easeOut' });
    audio.sfx('roar');
    this.cameras.main.shake(1200, 0.008);
    await this.say('Tepat saat itu, KAPAL INDUK VORRATH muncul... dan menabrak perisai!', 2200);
    const holo = this.hologram(W * 0.5, H * 0.42, 1.2 * S);
    await this.say('Raja Vorrath: "Perisai rapuh. Kalian hanya menunda yang tak terhindarkan, makhluk kecil."', 2400);
    holo.destroy();
    await this.say('Giri: "Kalau begitu... kami yang akan datang ke takhtamu!"', 2000);
  }

  // ---------------------------------------------------------------- pilihan terakhir
  async story_final() {
    const { W, H, S } = this;
    const ground = H - 100 * S;
    audio.playMusic('sad');
    this.clearStage();
    this.add2(this.add.rectangle(0, 0, W, H, 0x1a0a20).setOrigin(0));
    this.add2(this.add.rectangle(0, ground, W, H, 0x2a1a40).setOrigin(0));
    const core = this.add2(this.add.circle(W * 0.5, H * 0.32, 40 * S, 0xff3b5d, 0.6));
    this.tweens.add({ targets: core, scale: 1.3, alpha: 0.9, duration: 300, yoyo: true, repeat: -1 });
    const team = this.team(['giri', 'hana', 'nadiya', 'natanael', 'fiony', 'erine', 'bayu'], ground + 14 * S, 2.4 * S, W * 0.5 - 3 * 30 * S, 30 * S);
    team.forEach((t) => t.setFrame(12));
    const boss = this.add2(this.add.sprite(W * 0.82, ground + 10 * S, 'boss', 0).setScale(0.9 * S).setOrigin(0.5, 1).setTint(0x8a6a9a));
    this.cameras.main.fadeIn(600);
    audio.sfx('alarm', 0.6);
    this.cameras.main.shake(2000, 0.004);
    await this.say('Raja Vorrath tumbang. Tapi inti kapal induk mulai meledak... dan kapal ini jatuh ke arah Bumi!', 2400);
    await this.say('Raja Vorrath (lemah): "Serahkan semua jenius Bumi padaku... dan akan kubelokkan kapal ini. Kalian semua selamat."', 2600);
    await this.say('Hana: "Kendali manual ada di jantung kapal. Seseorang harus mengemudikannya keluar orbit..."', 2400);
    const sup = earthSupport();
    let pick = await this.choose(`Tentukan takdir Bumi! (Dukungan Bumi: ${sup}%)`, [
      `Kita kendalikan BERSAMA dengan sinyal Perisai Bumi! ${sup >= GOOD_ENDING_SUPPORT ? '' : `(butuh ${GOOD_ENDING_SUPPORT}%)`}`,
      'Bayu: "Biar aku yang mengemudikannya. Kalian pulang."',
      'Terima tawaran Raja Vorrath.',
    ]);
    if (pick === 0 && sup < GOOD_ENDING_SUPPORT) {
      audio.sfx('fail');
      await this.say(`Nadiya: "Sinyal dari Bumi terlalu lemah! Dukungan Bumi baru ${sup}%... kita butuh lebih banyak orang yang percaya pada kita!"`, 2600);
      const p2 = await this.choose('Waktu hampir habis! Pilih sekarang!', ['Bayu: "Biar aku yang mengemudikannya. Kalian pulang."', 'Terima tawaran Raja Vorrath.']);
      pick = p2 + 1;
    }
    this.result = pick + 1;
    this.tweens.add({ targets: boss, alpha: 0.4, duration: 600 });
    if (this.result === 1) await this.say('Giri: "Kita masuk bersama, kita pulang bersama!"', 1800);
    if (this.result === 2) await this.say('Bayu tersenyum. "Sejarah butuh seseorang yang berani menulis halaman terakhirnya. Biar aku."', 2400);
    if (this.result === 3) await this.say('Giri ragu... lalu menurunkan senjatanya. Raja Vorrath tertawa.', 2000);
  }

  finish() {
    if (!this.alive || this.finished) return;
    this.finished = true;
    if (this.data_.id === 'final' && !this.result) this.result = 2;
    this.cameras.main.fadeOut(600);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      if (this.data_.id !== 'final') audio.playMusic(this.prevMusic);
      const cb = this.data_.onDone;
      const r = this.result;
      this.scene.stop();
      cb?.(r);
    });
  }
}
