import Phaser from 'phaser';
import CinemaScene from './CinemaScene.js';
import { audio } from '../audio.js';
import { textureFor } from '../data/gear.js';
import { state } from '../state.js';

const SKY = {
  forest: ['#0f2a1a', '#3a6a40'], hill: ['#f08a5a', '#ffe0a0'], crater: ['#2a0a1a', '#6a2a3a'], city: ['#2a2040', '#8a5a5a'],
  observatory: ['#02040f', '#1d2550'], plant: ['#0a0c20', '#3a2a4a'], harbor: ['#5a8ad0', '#c0e0ff'], cave: ['#0a0614', '#2a1a40'],
  lake: ['#8ac0f0', '#e0f4ff'], radio: ['#f06a4a', '#4a3a6a'], station: ['#7ab8f0', '#e0f0ff'], factory: ['#4a4a50', '#9a9aa0'],
  beach: ['#ff8a5a', '#ffe0a0'], library: ['#3a2418', '#6b4a2b'], market: ['#7ab8f0', '#ffe8c0'], village: ['#7ab8f0', '#e0f0ff'],
  snow: ['#a8c8e8', '#f0f6ff'], park: ['#7ab8f0', '#e0f4ff'], research: ['#5a8ad0', '#d8ecff'], city2: ['#4a7ad8', '#c8e4ff'],
  spaceport: ['#1a2a5a', '#7ab8f0'], fair: ['#2a1440', '#ff8ac0'],
};
const GROUND = {
  forest: 0x1f3d24, hill: 0x8a7f72, crater: 0x3a302c, city: 0x4a4a50, observatory: 0x5a5048, plant: 0xb49a6a, harbor: 0x8a6a48,
  cave: 0x2a2438, lake: 0x5b7f3a, radio: 0x8a7f72, station: 0x7a7068, factory: 0x6a7280, beach: 0xf0dca0, library: 0x8a6a48, market: 0x9c7c56, village: 0x5b7f3a,
  snow: 0xeef4fa, park: 0x5b7f3a, research: 0xc9ced8, city2: 0xc9ced8, spaceport: 0x4a4c52, fair: 0xc9ced8,
};
const DARK = ['crater', 'cave'];

// Cutscene singkat saat pertama kali memasuki wilayah baru
export default class DiscoverScene extends CinemaScene {
  constructor() {
    super('Discover');
  }

  init(data) {
    this.data_ = data;
  }

  create() {
    this.cameras.main.setBackgroundColor('#05060c');
    this.initCinema();
    this.prevMusic = audio.musicKey;
    audio.playMusic(DARK.includes(this.data_.region.theme) ? 'dark' : 'hope');
    this.run();
  }

  async run() {
    const { W, H, S } = this;
    const r = this.data_.region;
    const th = r.theme;
    const ground = H - 96 * S;
    this.clearStage();
    const sky = SKY[th] || SKY.village;
    this.sky(sky[0], sky[1]);
    if (['observatory', 'plant', 'cave', 'forest', 'crater', 'radio'].includes(th)) this.stars(th === 'observatory' ? 120 : 40, 0.6);
    this.drawTheme(th, ground);
    this.add2(this.add.rectangle(0, ground, W, H, GROUND[th] || 0x5b7f3a).setOrigin(0));
    this.decorGround(th, ground);

    // anggota tim berjalan masuk lalu melihat-lihat
    const tex = textureFor(state.active);
    const hero = this.person(tex, -40, ground + 22 * S, 3 * S, 8);
    hero.play(`${tex}_walk_right`);
    this.tweens.add({
      targets: hero,
      x: W * 0.3,
      duration: 1800,
      onComplete: () => {
        hero.anims.stop();
        hero.setFrame(0);
        this.time.delayedCall(500, () => hero.active && hero.setFrame(8));
        this.time.delayedCall(1000, () => hero.active && hero.setFrame(4));
      },
    });

    // spanduk nama wilayah
    const tag = this.add2(this.add.text(W / 2, 54 * S, 'WILAYAH BARU DITEMUKAN', { fontFamily: 'monospace', fontStyle: 'bold', fontSize: `${Math.round(12 * S)}px`, color: '#ffd166', backgroundColor: '#000000aa', padding: { x: 8, y: 3 } }).setOrigin(0.5).setAlpha(0));
    const name = this.add2(this.add.text(W / 2, 92 * S, r.name.toUpperCase(), { fontFamily: 'monospace', fontStyle: 'bold', fontSize: `${Math.round(32 * S)}px`, color: '#ffffff', stroke: '#1b1624', strokeThickness: 8 }).setOrigin(0.5).setScale(0.4).setAlpha(0));
    this.cameras.main.fadeIn(600);
    this.tweens.add({ targets: tag, alpha: 1, duration: 500, delay: 300 });
    this.tweens.add({ targets: name, alpha: 1, scale: 1, duration: 700, delay: 500, ease: 'Back.easeOut' });
    this.time.delayedCall(600, () => audio.sfx('success'));
    await this.wait(1600);
    await this.say(r.desc, 2200);
    this.finish();
  }

  drawTheme(th, ground) {
    const { W, H, S } = this;
    const A = (o) => this.add2(o);
    if (th === 'forest' || th === 'lake') {
      for (let layer = 0; layer < 2; layer++) {
        for (let x = -20; x < W + 40; x += (layer ? 38 : 52) * S) {
          const h = (layer ? 110 : 150) * S;
          A(this.add.triangle(x, ground, 0, 0, 22 * S, -h, 44 * S, 0, layer ? 0x2a5a30 : 0x1a3a20).setOrigin(0, 0));
        }
      }
      if (th === 'forest') {
        for (let i = 0; i < 20; i++) {
          const f = A(this.add.circle(Math.random() * W, Math.random() * ground, 2 * S, 0xd8ff60));
          this.tweens.add({ targets: f, alpha: 0.1, y: f.y - 20, duration: 1500 + Math.random() * 1000, yoyo: true, repeat: -1 });
        }
      }
    }
    if (th === 'hill') {
      const sun = A(this.add.circle(W * 0.7, ground, 60 * S, 0xffd166));
      this.tweens.add({ targets: sun, y: ground - 70 * S, duration: 6000 });
      A(this.add.ellipse(W * 0.4, ground + 40 * S, W * 0.9, 160 * S, 0x8a7f72));
    }
    if (th === 'crater') {
      const ship = A(this.add.image(W * 0.6, ground + 10 * S, 'pod').setScale(4 * S).setOrigin(0.5, 1));
      this.tweens.add({ targets: ship, alpha: 0.7, duration: 600, yoyo: true, repeat: -1 });
      audio.sfx('rumble', 0.5);
    }
    if (th === 'city') this.city(ground, 'ruined', 7);
    if (th === 'observatory') {
      A(this.add.ellipse(W * 0.6, ground, 200 * S, 160 * S, 0x8c8678));
      A(this.add.image(W * 0.78, ground, 'telescope').setScale(3 * S).setOrigin(0.5, 1));
      const st = A(this.add.rectangle(0, H * 0.1, 30 * S, 3 * S, 0xffffff).setAngle(18));
      this.tweens.add({ targets: st, x: W, y: H * 0.4, alpha: 0, duration: 1600, delay: 800 });
    }
    if (th === 'plant') {
      A(this.add.rectangle(W * 0.6, ground, 260 * S, 110 * S, 0x5a6270).setOrigin(0.5, 1));
      A(this.add.image(W * 0.6, ground, 'generator_on').setScale(3 * S).setOrigin(0.5, 1));
      for (let i = 0; i < 6; i++) {
        const sp = A(this.add.rectangle(W * 0.55 + i * 12, ground - 80 * S, 3, 3, 0xffd23f));
        this.tweens.add({ targets: sp, alpha: 0, y: sp.y - 20, duration: 400, delay: i * 200, repeat: -1 });
      }
    }
    if (th === 'harbor' || th === 'beach') {
      A(this.add.rectangle(0, ground - 40 * S, W, 60 * S, 0x3a6f8f).setOrigin(0));
      for (let i = 0; i < 6; i++) {
        const wv = A(this.add.rectangle(i * W / 6, ground - 30 * S, 40 * S, 3, 0xd0f0ff));
        this.tweens.add({ targets: wv, x: wv.x + 30 * S, alpha: 0.3, duration: 1500, yoyo: true, repeat: -1 });
      }
      if (th === 'harbor') A(this.add.rectangle(W * 0.7, ground - 50 * S, 120 * S, 30 * S, 0x6b4a2b).setStrokeStyle(3, 0x4a3020));
      if (th === 'beach') {
        const sun = A(this.add.circle(W * 0.7, ground - 40 * S, 50 * S, 0xff9a5a));
        this.tweens.add({ targets: sun, y: ground - 10 * S, duration: 7000 });
      }
    }
    if (th === 'cave') {
      for (let i = 0; i < 14; i++) {
        const x = Math.random() * W;
        const h = (30 + Math.random() * 70) * S;
        const c = A(this.add.triangle(x, ground, 0, 0, 10 * S, -h, 20 * S, 0, Phaser.Utils.Array.GetRandom([0x6ad8f0, 0x4ab0d0, 0x9ae8ff])).setOrigin(0, 0));
        this.tweens.add({ targets: c, alpha: 0.5, duration: 800 + Math.random() * 800, yoyo: true, repeat: -1 });
      }
      for (let x = 0; x < W; x += 40 * S) A(this.add.triangle(x, 0, 0, 0, 20 * S, (30 + Math.random() * 40) * S, 40 * S, 0, 0x2a1a30).setOrigin(0, 0));
    }
    if (th === 'snow') {
      for (let i = 0; i < 5; i++) A(this.add.triangle(W * (i / 4), ground, -90 * S, 0, 0, -(140 + (i % 2) * 50) * S, 90 * S, 0, 0xdce8f4).setOrigin(0, 0));
      const aur = A(this.add.rectangle(0, H * 0.12, W, 30 * S, 0x6ad8a0, 0.25).setOrigin(0));
      this.tweens.add({ targets: aur, alpha: 0.05, y: H * 0.16, duration: 2200, yoyo: true, repeat: -1 });
      for (let i = 0; i < 50; i++) {
        const f = A(this.add.circle(Math.random() * W, Math.random() * H, (1 + Math.random() * 2) * S, 0xffffff));
        this.tweens.add({ targets: f, y: H + 10, duration: 3000 + Math.random() * 3000, repeat: -1, delay: Math.random() * 2000 });
      }
    }
    if (th === 'park') {
      for (let x = 20; x < W; x += 90 * S) A(this.add.circle(x, ground - 50 * S, 36 * S, 0x2f6a2a));
      const sp = A(this.add.rectangle(W * 0.6, ground, 10 * S, 60 * S, 0x9ad0ff, 0.8).setOrigin(0.5, 1));
      this.tweens.add({ targets: sp, scaleY: 1.3, duration: 400, yoyo: true, repeat: -1 });
      A(this.add.ellipse(W * 0.6, ground + 4 * S, 120 * S, 20 * S, 0x5aa8e0));
      A(this.add.image(W * 0.82, ground + 4 * S, 'mesin_waktu').setScale(2.5 * S).setOrigin(0.5, 1).setTint(0x8a8a9a));
    }
    if (th === 'research') {
      [[0.45, 120], [0.65, 160], [0.85, 110]].forEach(([fx, h], i) => {
        A(this.add.rectangle(W * fx, ground, 90 * S, h * S, i === 1 ? 0x5a8ad0 : 0xe8eef4).setOrigin(0.5, 1).setStrokeStyle(3, 0x2a3a5a));
        for (let k = 0; k < 4; k++) A(this.add.rectangle(W * fx - 30 * S + (k % 2) * 40 * S, ground - (h - 20 - Math.floor(k / 2) * 30) * S, 20 * S, 14 * S, 0x9ad0ff));
      });
      A(this.add.rectangle(W * 0.45, ground - 140 * S, 26 * S, 8 * S, 0xff5d5d));
      A(this.add.rectangle(W * 0.45, ground - 140 * S, 8 * S, 26 * S, 0xff5d5d));
    }
    if (th === 'city2') {
      this.city(ground, 'bright', 5);
      for (let i = 0; i < 6; i++) {
        const car = A(this.add.rectangle(-30, H * (0.15 + Math.random() * 0.3), 14 * S, 4 * S, 0x2a3260));
        this.tweens.add({ targets: car, x: W + 40, duration: 2500 + Math.random() * 2500, delay: i * 500, repeat: -1 });
      }
    }
    if (th === 'spaceport') {
      A(this.add.rectangle(0, ground - 6 * S, W, 6 * S, 0x2b2f3a).setOrigin(0));
      for (let x = 10; x < W; x += 40 * S) {
        const l = A(this.add.circle(x, ground - 3 * S, 3 * S, 0xffd23f));
        this.tweens.add({ targets: l, alpha: 0.2, duration: 300, delay: x, yoyo: true, repeat: -1 });
      }
      const ship = A(this.add.image(W * 0.65, ground - 20 * S, 'garuda').setScale(4 * S));
      this.tweens.add({ targets: ship, y: ship.y - 10 * S, duration: 1200, yoyo: true, repeat: -1 });
    }
    if (th === 'fair') {
      const fw = A(this.add.image(W * 0.72, ground + 10 * S, 'ferris').setScale(1.8 * S).setOrigin(0.5, 1));
      this.tweens.add({ targets: fw, alpha: 0.8, duration: 500, yoyo: true, repeat: -1 });
      for (let i = 0; i < 20; i++) {
        const b = A(this.add.circle(Math.random() * W, ground - Math.random() * 40 * S, 3 * S, Phaser.Utils.Array.GetRandom([0xff5d7a, 0xffd166, 0x6ad8f0, 0x3fd47a])));
        this.tweens.add({ targets: b, alpha: 0.2, duration: 300 + Math.random() * 400, yoyo: true, repeat: -1 });
      }
      A(this.add.image(W * 0.2, ground, 'stall_ice').setScale(3 * S).setOrigin(0.5, 1));
    }
    if (th === 'library') {
      for (let x = 30; x < W; x += 70 * S) A(this.add.image(x, ground, 'shelf').setScale(4 * S).setOrigin(0.5, 1));
    }
    if (th === 'market') {
      A(this.add.image(W * 0.55, ground, 'stall_weapon').setScale(3 * S).setOrigin(0.5, 1));
      A(this.add.image(W * 0.8, ground, 'stall_cloth').setScale(3 * S).setOrigin(0.5, 1));
    }
  }

  decorGround(th, ground) {
    const { W, S } = this;
    if (th === 'beach') {
      for (let x = 30; x < W; x += 140 * S) {
        this.add2(this.add.rectangle(x, ground + 10 * S, 6 * S, 90 * S, 0x8a6a3a).setOrigin(0.5, 1));
        this.add2(this.add.ellipse(x, ground - 80 * S, 70 * S, 24 * S, 0x3a8a40));
      }
      this.add2(this.add.image(W * 0.55, ground + 30 * S, 'umbrella').setScale(2.4 * S).setOrigin(0.5, 1));
    }
    if (th === 'lake') {
      this.add2(this.add.ellipse(W * 0.62, ground + 40 * S, W * 0.6, 60 * S, 0x3a6f8f));
      for (let i = 0; i < 6; i++) this.add2(this.add.circle(W * 0.4 + i * 50 * S, ground + 40 * S + (i % 2) * 10, 6 * S, 0xff9cc2));
    }
    if (th === 'station') {
      this.add2(this.add.rectangle(0, ground + 46 * S, W, 4, 0xb8bec7).setOrigin(0));
      this.add2(this.add.rectangle(0, ground + 58 * S, W, 4, 0xb8bec7).setOrigin(0));
    }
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
