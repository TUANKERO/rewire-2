import Phaser from 'phaser';
import CinemaScene from './CinemaScene.js';
import { audio } from '../audio.js';
import { DATES } from '../data/dates.js';
import { textureFor } from '../data/gear.js';

// Cutscene kencan Giri & Hana: latar berbeda, pilihan jawaban, kadang minigame kecil
export default class DateScene extends CinemaScene {
  constructor() {
    super('Date');
  }

  init(data) {
    this.data_ = data;
  }

  create() {
    this.cameras.main.setBackgroundColor('#05060c');
    this.initCinema();
    this.skipBtn.setVisible(false); // kencan tidak bisa dilewati
    this.prevMusic = audio.musicKey;
    audio.playMusic('date', this);
    this.run();
  }

  async run() {
    const def = DATES[this.data_.type];
    const { W, H, S } = this;
    const ground = H - 100 * S;
    const bg = def.bg;
    this.clearStage();
    this.sky(bg.sky[0], bg.sky[1]);
    if (bg.stars) this.stars(120, 0.7);
    if (bg.sun) {
      const sun = this.add2(this.add.circle(W * 0.5, ground - 10 * S, 50 * S, 0xffd166));
      this.tweens.add({ targets: sun, y: ground - 80 * S, duration: 9000 });
    }
    if (bg.indoor) {
      this.add2(this.add.rectangle(W * 0.72, H * 0.25, 120 * S, 80 * S, 0x9ad0ff).setStrokeStyle(8, 0x6b4a2b));
      this.add2(this.add.rectangle(W * 0.2, H * 0.28, 70 * S, 50 * S, 0x6b4a2b));
    }
    if (bg.forest) {
      for (let x = 0; x < W; x += 50 * S) this.add2(this.add.triangle(x, ground, 0, 0, 25 * S, -120 * S, 50 * S, 0, 0x0f2a14).setOrigin(0, 0));
      for (let i = 0; i < 30; i++) {
        const f = this.add2(this.add.circle(Math.random() * W, Math.random() * ground, 2.5 * S, 0xd8ff60));
        this.tweens.add({ targets: f, alpha: 0.1, x: f.x + Phaser.Math.Between(-30, 30), y: f.y + Phaser.Math.Between(-20, 20), duration: 1200 + Math.random() * 1200, yoyo: true, repeat: -1 });
      }
    }
    if (bg.city) this.city(ground, 'bright', 17);
    if (bg.space) {
      this.add2(this.add.circle(W * 0.5, H * 1.25, H * 0.75, 0x2a5aa0));
      this.add2(this.add.ellipse(W * 0.4, H * 0.62, 120 * S, 30 * S, 0x3f8a35));
      for (let i = 0; i < 30; i++) {
        const st = this.add2(this.add.rectangle(Math.random() * W, Math.random() * H * 0.5, 2, 2, 0xffffff));
        this.tweens.add({ targets: st, x: st.x - W, duration: 4000 + Math.random() * 4000, repeat: -1 });
      }
    }
    if (bg.ferris) {
      const fw = this.add2(this.add.image(W * 0.5, ground + 20 * S, 'ferris').setScale(3.4 * S).setOrigin(0.5, 1));
      this.tweens.add({ targets: fw, alpha: 0.85, duration: 600, yoyo: true, repeat: -1 });
    }
    if (!bg.space) this.add2(this.add.rectangle(0, ground, W, H, bg.ground).setOrigin(0));
    if (bg.water) this.add2(this.add.ellipse(W * 0.75, ground + 30 * S, W * 0.5, 50 * S, 0x3a6f8f));
    if (bg.snow) {
      for (let i = 0; i < 40; i++) {
        const f = this.add2(this.add.circle(Math.random() * W, Math.random() * H, (1 + Math.random() * 2) * S, 0xffffff, 0.9));
        this.tweens.add({ targets: f, y: H + 10, x: f.x + Phaser.Math.Between(-30, 30), duration: 3000 + Math.random() * 3000, repeat: -1, delay: Math.random() * 2000 });
      }
      for (let x = 0; x < W; x += 70 * S) this.add2(this.add.triangle(x, ground, 0, 0, 30 * S, -110 * S, 60 * S, 0, 0x2f5a3a).setOrigin(0, 0));
    }

    const gtex = textureFor('giri');
    const htex = textureFor('hana');
    const py = bg.space ? H * 0.5 : ground + 18 * S;
    const giri = this.person(gtex, W * 0.36, py, 3.2 * S, 8);
    const hana = this.person(htex, W * 0.62, py, 3.2 * S, 4);
    if (bg.space) {
      const ship = this.add2(this.add.image(W * 0.5, py - 20 * S, 'garuda').setScale(4 * S).setAlpha(0.5));
      this.stage.moveBelow(ship, giri);
    }
    giri.setAlpha(0);
    hana.setAlpha(0);
    this.tweens.add({ targets: [giri, hana], alpha: 1, duration: 700 });
    const title = this.add2(this.add.text(W / 2, 46 * S, `♥ ${def.title} ♥`, { fontFamily: 'monospace', fontStyle: 'bold', fontSize: `${Math.round(18 * S)}px`, color: '#ff9cc2', stroke: '#1b1624', strokeThickness: 5 }).setOrigin(0.5));
    this.cameras.main.fadeIn(700);

    for (const line of def.intro) await this.say(line, 1400);

    let good = 0;
    if (def.interactive) {
      this.hideCaption();
      const r = await this.minigame(typeof def.interactive === 'string' ? { type: def.interactive, title: 'MAIN BERSAMA HANA' } : def.interactive);
      if (r.success) {
        good += 1;
        this.heartPop(W / 2, ground - 20 * S);
        await this.say('Hana bertepuk tangan. "Kamu hebat!"', 1200);
      } else {
        await this.say('Hana tertawa. "Tidak apa-apa, yang penting kita bersama."', 1200);
      }
    }

    for (const c of def.choices) {
      const order = Phaser.Utils.Array.Shuffle([...c.options.keys()]);
      const pick = await this.choose(c.q, order.map((i) => c.options[i].t));
      const opt = c.options[order[pick]];
      if (opt.good) {
        good += 1;
        this.heartPop(hana.x, hana.y - 100 * S);
        this.tweens.add({ targets: hana, y: hana.y - 10 * S, duration: 150, yoyo: true });
      }
      await this.say(opt.r, 1600);
    }

    this.hideCaption();
    title.setText(good > 0 ? `♥ +${good} HATI ♥` : 'Kencan selesai');
    this.tweens.add({ targets: [giri], x: W * 0.46, duration: 900 });
    this.tweens.add({ targets: [hana], x: W * 0.54, duration: 900 });
    if (good > 0) this.heartPop(W / 2, ground - 60 * S);
    await this.wait(2200);
    this.finish(good);
  }

  finish(good) {
    if (!this.alive || this.finished) return;
    this.finished = true;
    this.cameras.main.fadeOut(600);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      audio.playMusic(this.prevMusic, this);
      const cb = this.data_.onDone;
      this.scene.stop();
      cb?.(good);
    });
  }
}
