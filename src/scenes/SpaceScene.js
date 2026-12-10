import Phaser from 'phaser';
import { audio } from '../audio.js';

// Minigame pesawat Garuda-1: tembak otomatis, geser untuk menghindar, BOOST untuk mengejar, PERISAI untuk bertahan.
// mode: chase (kejar kapal penculik) · assault (serbu kapal induk) · arcade / arcadeHard (simulator Game Center)
const MODES = {
  chase: { title: 'KEJAR KAPAL PENCULIK!', target: 'ship_kidnap', rate: 1.8, hull: 7, enemy: 0.75, mines: true, music: 'space' },
  assault: { title: 'SERBU KAPAL INDUK VORRATH!', target: 'mothership', rate: 1.5, hull: 8, enemy: 0.95, turrets: true, music: 'boss' },
  arcade: { title: 'SIMULATOR GARUDA', time: 45, hull: 6, enemy: 0.85, music: 'space' },
  arcadeHard: { title: 'SIMULATOR GARUDA: SULIT', time: 50, hull: 5, enemy: 1.4, turrets: true, music: 'boss' },
};

export default class SpaceScene extends Phaser.Scene {
  constructor() {
    super('Space');
  }

  init(data) {
    this.data_ = data;
    this.cfg = MODES[data.mode] || MODES.arcade;
  }

  create() {
    const { width: W, height: H } = this.scale;
    this.W = W;
    this.H = H;
    this.S = Phaser.Math.Clamp(Math.min(W, H) / 360, 1, 2.2);
    const S = this.S;
    this.prevMusic = audio.musicKey;
    audio.playMusic(this.cfg.music);
    this.cameras.main.setBackgroundColor('#02030a');
    this.started = false;
    this.done = false;
    this.hull = this.cfg.hull;
    this.energy = 100;
    this.dist = 100;
    this.score = 0;
    this.elapsed = 0;
    this.shieldUntil = 0;
    this.invulnUntil = 0;
    this.nextShot = 0;
    this.spawnAcc = 0;
    this.objs = []; // musuh, batu, ranjau, sel energi
    this.shots = []; // peluru pemain
    this.eshots = []; // peluru musuh
    this.moveTo = null;

    // bintang paralaks
    this.stars = [];
    for (let i = 0; i < 90; i++) {
      const layer = i % 3;
      const st = this.add.rectangle(Math.random() * W, Math.random() * H, layer + 1, layer + 1, 0xffffff, 0.35 + layer * 0.25);
      st.v = (40 + layer * 70) * S;
      this.stars.push(st);
    }
    this.earth = this.add.circle(-W * 0.1, H * 1.1, H * 0.5, 0x2a5aa0).setAlpha(this.data_.mode === 'assault' ? 0.6 : 0.25);

    // target di kanan
    if (this.cfg.target) {
      this.targetSpr = this.add.image(W * 0.92, H * 0.45, this.cfg.target).setScale((this.cfg.target === 'mothership' ? 0.9 : 1.3) * S);
      this.tweens.add({ targets: this.targetSpr, y: H * 0.55, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }

    this.ship = this.add.image(W * 0.18, H / 2, 'ship_player').setScale(1.6 * S).setDepth(10);
    this.flame = this.add.rectangle(0, 0, 10 * S, 4 * S, 0xff6a1f).setDepth(9);
    this.shieldRing = this.add.circle(0, 0, 24 * S, 0x6ad8f0, 0.15).setStrokeStyle(2, 0x6ad8f0).setDepth(11).setVisible(false);

    this.buildHud();
    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SPACE,SHIFT,E,Q,ENTER,ESC');
    this.input.keyboard.on('keydown-E', () => this.useShield());
    this.input.keyboard.on('keydown-Q', () => this.useShield());
    this.input.keyboard.on('keydown-ESC', () => this.finish(false, true));
    this.input.on('pointerdown', (p, over) => {
      if (over.length) return;
      if (!this.started) return;
      if (p.x < W * 0.62) this.moveTo = { x: p.x, y: p.y, id: p.id };
    });
    this.input.on('pointermove', (p) => {
      if (this.moveTo && p.id === this.moveTo.id && p.isDown) this.moveTo = { x: p.x, y: p.y, id: p.id };
    });
    this.input.on('pointerup', (p) => {
      if (this.moveTo && p.id === this.moveTo.id) this.moveTo = null;
    });
    this.showReady();
  }

  txt(x, y, s, size, color = '#ffffff', extra = {}) {
    return this.add.text(x, y, s, { fontFamily: 'monospace', fontSize: `${Math.round(size * this.S)}px`, color, ...extra });
  }

  button(x, y, r, label, color, cb) {
    const b = this.add.circle(x, y, r, color, 0.85).setStrokeStyle(3, 0x1b1624).setInteractive({ useHandCursor: true }).setDepth(50);
    const t = this.txt(x, y, label, 10, '#1b1624', { fontStyle: 'bold', align: 'center' }).setOrigin(0.5).setDepth(51);
    b.on('pointerdown', () => {
      b.setScale(0.9);
      cb(true);
    });
    b.on('pointerup', () => {
      b.setScale(1);
      cb(false);
    });
    b.on('pointerout', () => {
      b.setScale(1);
      cb(false);
    });
    b.label = t;
    return b;
  }

  buildHud() {
    const { W, H, S } = this;
    this.txt(W / 2, 8, this.cfg.title, 13, '#ffd166', { fontStyle: 'bold', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5, 0).setDepth(50);
    this.hullText = this.txt(12, 10, '', 13, '#ff7aa8', { fontStyle: 'bold' }).setDepth(50);
    this.txt(12, 30 * S, 'ENERGI', 9, '#6ad8f0').setDepth(50);
    this.add.rectangle(56 * S, 35 * S, 100 * S, 7 * S, 0x2b2f3a).setOrigin(0, 0.5).setDepth(50);
    this.energyBar = this.add.rectangle(56 * S, 35 * S, 100 * S, 7 * S, 0x6ad8f0).setOrigin(0, 0.5).setDepth(50);
    if (this.cfg.target) {
      this.txt(W / 2, 30 * S, 'JARAK KE TARGET', 9, '#c9cee0').setOrigin(0.5, 0).setDepth(50);
      this.add.rectangle(W / 2, 46 * S, W * 0.4, 8 * S, 0x2b2f3a).setDepth(50);
      this.distBar = this.add.rectangle(W / 2 - W * 0.2, 46 * S, W * 0.4, 8 * S, 0xffd166).setOrigin(0, 0.5).setDepth(50);
    } else this.timeText = this.txt(W / 2, 30 * S, '', 12, '#ffffff', { fontStyle: 'bold' }).setOrigin(0.5, 0).setDepth(50);
    this.scoreText = this.txt(W - 12, 30 * S, '', 11, '#ffd166', { fontStyle: 'bold' }).setOrigin(1, 0).setDepth(50);
    const quit = this.txt(W - 12, 8, 'KELUAR ✕', 11, '#ff8a8a', { fontStyle: 'bold', backgroundColor: '#00000099', padding: { x: 6, y: 3 } }).setOrigin(1, 0).setDepth(50).setInteractive({ useHandCursor: true });
    quit.on('pointerdown', () => this.finish(false, true));
    const r = 30 * S;
    this.boosting = false;
    this.btnBoost = this.button(W - r - 16 * S, H - r - 16 * S, r, 'BOOST\n[SPASI]', 0xffd166, (d) => (this.boostBtn = d));
    this.btnShield = this.button(W - r * 3 - 26 * S, H - r - 10 * S, r * 0.8, 'PERISAI\n[E]', 0x6ad8f0, (d) => d && this.useShield());
    this.txt(12, H - 10, 'Sentuh & geser di kiri layar untuk terbang (atau W/A/S/D). Tembakan otomatis!', 9, '#8a94b0').setOrigin(0, 1).setDepth(50);
  }

  showReady() {
    const { W, H, S } = this;
    const g = this.add.container(0, 0).setDepth(100);
    g.add(this.add.rectangle(0, 0, W, H, 0x000000, 0.65).setOrigin(0).setInteractive());
    g.add(this.txt(W / 2, H * 0.32, this.cfg.title, 22, '#ffd166', { fontStyle: 'bold', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5));
    const tip = this.cfg.target
      ? 'Tahan BOOST untuk mendekat lebih cepat (butuh energi). Sel hijau = energi.\nKotak KUNCI PAS hijau = PERBAIKI kapal (+1 lambung). PERISAI melindungi dari tabrakan.'
      : 'Bertahan selama mungkin dan tembak sebanyak mungkin musuh!\nSel hijau = energi. Skor tinggi = hadiah koin.';
    g.add(this.txt(W / 2, H * 0.46, tip, 11, '#ffffff', { align: 'center', wordWrap: { width: W - 60 } }).setOrigin(0.5));
    const b = this.add.rectangle(W / 2, H * 0.68, 180 * S, 46 * S, 0x3fd47a).setStrokeStyle(3, 0x1b1624).setInteractive({ useHandCursor: true });
    g.add([b, this.txt(W / 2, H * 0.68, 'LEPAS LANDAS ▶', 15, '#151823', { fontStyle: 'bold' }).setOrigin(0.5)]);
    const go = () => {
      if (this.started) return;
      this.started = true;
      g.destroy();
      audio.sfx('boost');
    };
    b.on('pointerdown', go);
    this.time.delayedCall(250, () => this.input.keyboard.once('keydown-ENTER', go));
  }

  useShield() {
    if (!this.started || this.done || this.time.now < this.shieldUntil) return;
    if (this.energy < 30) return this.flash('Energi kurang!');
    this.energy -= 30;
    this.shieldUntil = this.time.now + 2500;
    audio.sfx('shield');
  }

  flash(msg) {
    const t = this.txt(this.ship.x, this.ship.y - 30 * this.S, msg, 10, '#ffd166', { fontStyle: 'bold' }).setOrigin(0.5).setDepth(60);
    this.tweens.add({ targets: t, y: t.y - 20, alpha: 0, duration: 700, onComplete: () => t.destroy() });
  }

  spawn() {
    const { W, H, S } = this;
    const r = Math.random();
    const y = Phaser.Math.Between(50 * S, H - 40 * S);
    const e = this.cfg.enemy;
    let o;
    if (r < 0.34) {
      o = this.add.image(W + 30, y, `asteroid${Phaser.Math.Between(0, 2)}`).setScale(Phaser.Math.FloatBetween(1, 1.8) * S);
      Object.assign(o, { kind: 'rock', hp: 2, vx: -Phaser.Math.Between(90, 160) * S, vy: Phaser.Math.Between(-20, 20) * S, rad: 11 * o.scale, spin: Phaser.Math.FloatBetween(-2, 2) });
    } else if (r < 0.34 + 0.3 * e / (1 + e * 0.2)) {
      o = this.add.image(W + 30, y, 'ship_enemy').setScale(1.5 * S).setFlipX(false);
      Object.assign(o, { kind: 'fighter', hp: 2, vx: -Phaser.Math.Between(110, 160) * S, vy: 0, rad: 12 * S, phase: Math.random() * 6, nextShot: this.time.now + 600 });
    } else if (r < 0.74) {
      o = this.add.image(W + 20, y, 'mine').setScale(1.6 * S);
      Object.assign(o, { kind: 'mine', hp: 1, vx: -Phaser.Math.Between(70, 110) * S, vy: 0, rad: 10 * S });
    } else if (r < 0.86 || this.hull >= this.cfg.hull) {
      o = this.add.image(W + 20, y, 'cell').setScale(1.8 * S);
      Object.assign(o, { kind: 'cell', hp: 99, vx: -120 * S, vy: 0, rad: 12 * S });
    } else {
      this.makeRepair(W + 20, y);
      return;
    }
    o.setDepth(5);
    this.objs.push(o);
  }

  // kotak perbaikan: memulihkan 1 lambung kapal
  makeRepair(x, y) {
    const S = this.S;
    const o = this.add.container(x, y);
    o.add(this.add.rectangle(0, 0, 22 * S, 22 * S, 0x3fd47a, 0.35).setStrokeStyle(2, 0x3fd47a));
    o.add(this.add.image(0, 0, 'items', 32).setScale(1.3 * S));
    this.tweens.add({ targets: o, scale: 1.15, duration: 350, yoyo: true, repeat: -1 });
    Object.assign(o, { kind: 'repair', hp: 99, vx: -110 * S, vy: 0, rad: 14 * S });
    o.setDepth(5);
    this.objs.push(o);
    return o;
  }

  shootEnemy(x, y, ang, speed = 150) {
    const s = this.add.image(x, y, 'proj_alien').setScale(1.4 * this.S).setDepth(6);
    s.vx = Math.cos(ang) * speed * this.S;
    s.vy = Math.sin(ang) * speed * this.S;
    this.eshots.push(s);
  }

  hit(dmg = 1) {
    if (this.time.now < this.invulnUntil || this.done) return;
    if (this.time.now < this.shieldUntil) {
      audio.sfx('shield', 0.4);
      return;
    }
    this.invulnUntil = this.time.now + 1500;
    this.hull -= dmg;
    audio.sfx('explosion', 0.4);
    this.cameras.main.shake(200, 0.01);
    this.tweens.add({ targets: this.ship, alpha: 0.2, duration: 90, yoyo: true, repeat: 4, onComplete: () => this.ship.setAlpha(1) });
    if (this.hull <= 0) this.finish(false);
  }

  boom(x, y, color = 0xffa94d) {
    const c = this.add.circle(x, y, 4, color, 0.9).setDepth(7);
    this.tweens.add({ targets: c, radius: 20 * this.S, alpha: 0, duration: 300, onComplete: () => c.destroy() });
  }

  update(time, dt) {
    const { W, H, S } = this;
    const d = dt / 1000;
    const boost = this.started && !this.done && (this.boostBtn || this.keys.SPACE.isDown || this.keys.SHIFT.isDown) && this.energy > 0;
    this.stars.forEach((st) => {
      st.x -= st.v * d * (boost ? 2.2 : 1);
      if (st.x < -4) {
        st.x = W + 4;
        st.y = Math.random() * H;
      }
    });
    this.flame.setPosition(this.ship.x - 26 * S, this.ship.y).setScale(boost ? 2.2 : 1 + Math.random() * 0.4, 1);
    this.shieldRing.setPosition(this.ship.x, this.ship.y).setVisible(time < this.shieldUntil);
    this.hullText.setText(`LAMBUNG ${'■'.repeat(Math.max(0, this.hull))}${'□'.repeat(Math.max(0, this.cfg.hull - this.hull))}`);
    this.energyBar.width = 100 * S * (this.energy / 100);
    this.scoreText.setText(`SKOR ${this.score}`);
    if (!this.started || this.done) return;
    this.elapsed += d;

    // gerak
    const k = this.keys;
    let vx = 0;
    let vy = 0;
    if (k.LEFT.isDown || k.A.isDown) vx -= 1;
    if (k.RIGHT.isDown || k.D.isDown) vx += 1;
    if (k.UP.isDown || k.W.isDown) vy -= 1;
    if (k.DOWN.isDown || k.S.isDown) vy += 1;
    const sp = 230 * S;
    if (vx || vy) {
      this.ship.x += vx * sp * d;
      this.ship.y += vy * sp * d;
    } else if (this.moveTo) {
      this.ship.x += (this.moveTo.x - this.ship.x) * Math.min(1, d * 7);
      this.ship.y += (this.moveTo.y - this.ship.y) * Math.min(1, d * 7);
    }
    this.ship.x = Phaser.Math.Clamp(this.ship.x, 30 * S, W * 0.6);
    this.ship.y = Phaser.Math.Clamp(this.ship.y, 56 * S, H - 24 * S);

    // energi & jarak
    if (boost) this.energy = Math.max(0, this.energy - 26 * d);
    else this.energy = Math.min(100, this.energy + 4 * d);
    if (this.cfg.target) {
      this.dist = Math.max(0, this.dist - this.cfg.rate * d * (boost ? 2.6 : 1));
      this.distBar.width = this.W * 0.4 * (this.dist / 100);
      if (this.data_.mode === 'assault') this.targetSpr.setScale((0.9 + (100 - this.dist) / 60) * S).setX(W * (0.95 - (100 - this.dist) / 600));
      if (this.dist <= 0) return this.finish(true);
    } else {
      const left = Math.max(0, this.cfg.time - this.elapsed);
      this.timeText.setText(`WAKTU ${Math.ceil(left)}`);
      if (left <= 0) return this.finish(true);
    }

    // tembak otomatis
    if (time > this.nextShot) {
      this.nextShot = time + 230;
      const b = this.add.rectangle(this.ship.x + 22 * S, this.ship.y, 12 * S, 3 * S, 0xffe14a).setDepth(6);
      b.vx = 520 * S;
      this.shots.push(b);
      audio.sfx('laser', 0.12);
    }

    // kotak perbaikan rutin
    if (this.hull < this.cfg.hull && time > (this.nextRepair || 0)) {
      this.nextRepair = time + 14000;
      if (this.elapsed > 3) this.makeRepair(W + 20, Phaser.Math.Between(60 * S, H - 40 * S));
    }
    // muncul musuh
    this.spawnAcc += dt;
    const every = 1150 / this.cfg.enemy - Math.min(200, this.elapsed * 2);
    if (this.spawnAcc > every) {
      this.spawnAcc = 0;
      this.spawn();
    }
    // target menjatuhkan ranjau / turret menembak
    if (this.targetSpr && (this.cfg.mines || this.cfg.turrets) && time > (this.nextTargetFire || 0)) {
      this.nextTargetFire = time + (this.cfg.turrets ? 1700 : 2300);
      const tx = this.targetSpr.x - 30 * S;
      const ty = this.targetSpr.y;
      if (this.cfg.mines) {
        const m = this.add.image(tx, ty, 'mine').setScale(1.6 * S).setDepth(5);
        Object.assign(m, { kind: 'mine', hp: 1, vx: -150 * S, vy: Phaser.Math.Between(-60, 60) * S, rad: 10 * S });
        this.objs.push(m);
      } else {
        const ang = Phaser.Math.Angle.Between(tx, ty, this.ship.x, this.ship.y);
        [-0.15, 0.15].forEach((o) => this.shootEnemy(tx, ty + Phaser.Math.Between(-30, 30) * S, ang + o, 115));
      }
    } else if (!this.targetSpr && this.cfg.turrets && time > (this.nextTargetFire || 0)) {
      this.nextTargetFire = time + 2000;
      const ty = Phaser.Math.Between(60 * S, H - 40 * S);
      this.shootEnemy(W + 5, ty, Math.PI, 150);
    }

    // gerak objek
    for (let i = this.objs.length - 1; i >= 0; i--) {
      const o = this.objs[i];
      o.x += o.vx * d;
      o.y += o.vy * d;
      if (o.kind === 'rock') o.rotation += o.spin * d;
      if (o.kind === 'fighter') {
        o.phase += d * 3;
        o.y += Math.sin(o.phase) * 60 * S * d;
        if (time > o.nextShot && o.x < W - 20) {
          o.nextShot = time + 2400;
          this.shootEnemy(o.x - 10 * S, o.y, Phaser.Math.Angle.Between(o.x, o.y, this.ship.x, this.ship.y), 105);
        }
      }
      if (o.kind === 'mine') o.rotation += d * 2;
      if (Phaser.Math.Distance.Between(o.x, o.y, this.ship.x, this.ship.y) < o.rad + 12 * S) {
        if (o.kind === 'cell') {
          this.energy = Math.min(100, this.energy + 35);
          this.score += 5;
          audio.sfx('pickup');
          this.flash('+ENERGI');
        } else if (o.kind === 'repair') {
          this.hull = Math.min(this.cfg.hull, this.hull + 1);
          this.score += 5;
          audio.sfx('heart');
          this.flash('+1 LAMBUNG DIPERBAIKI!');
          this.cameras.main.flash(150, 60, 200, 120);
        } else {
          this.hit(o.kind === 'mine' ? 1 : 1);
          this.boom(o.x, o.y);
        }
        o.destroy();
        this.objs.splice(i, 1);
        continue;
      }
      if (o.x < -40 || o.y < -40 || o.y > H + 40) {
        o.destroy();
        this.objs.splice(i, 1);
      }
    }
    // peluru pemain
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const b = this.shots[i];
      b.x += b.vx * d;
      let used = false;
      for (let j = this.objs.length - 1; j >= 0; j--) {
        const o = this.objs[j];
        if (o.kind === 'cell' || o.kind === 'repair') continue;
        if (Math.abs(o.x - b.x) < o.rad + 6 * S && Math.abs(o.y - b.y) < o.rad + 4 * S) {
          o.hp -= 1;
          used = true;
          o.setTint(0xff8080);
          this.time.delayedCall(60, () => o.active && o.clearTint());
          if (o.hp <= 0) {
            this.score += o.kind === 'fighter' ? 15 : o.kind === 'rock' ? 8 : 5;
            this.boom(o.x, o.y, o.kind === 'fighter' ? 0xff5dc8 : 0xffa94d);
            audio.sfx('alien_die', 0.3);
            if (o.kind === 'fighter' && this.hull < this.cfg.hull && Math.random() < 0.25) this.makeRepair(o.x, o.y);
            else if (Math.random() < 0.18) {
              const c = this.add.image(o.x, o.y, 'cell').setScale(1.8 * S).setDepth(5);
              Object.assign(c, { kind: 'cell', hp: 99, vx: -100 * S, vy: 0, rad: 12 * S });
              this.objs.push(c);
            }
            o.destroy();
            this.objs.splice(j, 1);
          }
          break;
        }
      }
      if (used || b.x > W + 20) {
        b.destroy();
        this.shots.splice(i, 1);
      }
    }
    // peluru musuh
    const slow = 1;
    for (let i = this.eshots.length - 1; i >= 0; i--) {
      const s = this.eshots[i];
      s.x += s.vx * d * slow;
      s.y += s.vy * d * slow;
      if (Phaser.Math.Distance.Between(s.x, s.y, this.ship.x, this.ship.y) < 12 * S) {
        this.hit(1);
        s.destroy();
        this.eshots.splice(i, 1);
      } else if (s.x < -20 || s.x > W + 20 || s.y < -20 || s.y > H + 20) {
        s.destroy();
        this.eshots.splice(i, 1);
      }
    }
  }

  finish(success, cancelled = false) {
    if (this.done) return;
    this.done = true;
    const { W, H } = this;
    if (this.cfg.target && !cancelled) {
      if (success) {
        audio.sfx('success');
        this.tweens.add({ targets: this.ship, x: this.targetSpr.x - 60 * this.S, y: this.targetSpr.y, duration: 900 });
      } else audio.sfx('fail');
    }
    const msg = cancelled ? 'MISI DIBATALKAN' : this.cfg.target ? (success ? 'TARGET TERKEJAR!' : 'GARUDA-1 RUSAK!') : `SELESAI! SKOR ${this.score}`;
    this.txt(W / 2, H / 2, msg, 26, success ? '#3fd47a' : '#ffd166', { fontStyle: 'bold', stroke: '#000', strokeThickness: 7 }).setOrigin(0.5).setDepth(120);
    this.time.delayedCall(cancelled ? 300 : 1800, () => {
      audio.playMusic(this.prevMusic);
      const cb = this.data_.onDone;
      this.scene.stop();
      cb?.({ success: success && !cancelled, score: this.score });
    });
  }
}
