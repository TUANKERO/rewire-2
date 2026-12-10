import Phaser from 'phaser';
import { audio } from '../audio.js';
import { state, saveGame } from '../state.js';
import { CHARACTERS, getChar } from '../data/characters.js';
import { WEAPONS, ELEMENTS, genderOf, textureFor, portraitFor } from '../data/gear.js';
import { FX } from '../fx.js';

const BOSS_HP = 420;
const SKILL_CD = 12000;

// Pertarungan terakhir: tim REWIRE melawan Raja Vorrath Zhar-Kael di dalam kapal induk.
export default class BossScene extends Phaser.Scene {
  constructor() {
    super('Boss');
  }

  init(data) {
    this.data_ = data;
  }

  create() {
    const { width: W, height: H } = this.scale;
    this.W = W;
    this.H = H;
    const S = (this.S = Phaser.Math.Clamp(Math.min(W, H) / 360, 1, 2.2));
    this.prevMusic = audio.musicKey;
    audio.playMusic('boss');
    this.cameras.main.setBackgroundColor('#0a0614');
    this.fx = new FX(this, 500);
    this.started = false;
    this.done = false;
    this.arena = { x0: 20 * S, y0: 70 * S, x1: W - 20 * S, y1: H - 70 * S };
    this.drawArena();

    // tim
    const bonus = state.maxHp - 100;
    this.team = CHARACTERS.filter((c) => state.unlocked.includes(c.id)).map((c) => ({ id: c.id, hp: 100 + bonus, max: 100 + bonus, cdUntil: 0 }));
    this.cur = Math.max(0, this.team.findIndex((t) => t.id === state.active));
    this.player = this.add.sprite(W * 0.25, H * 0.6, textureFor(this.team[this.cur].id), 0).setScale(2 * S).setOrigin(0.5, 0.9).setDepth(100);
    this.facing = 'right';
    this.nextAttack = 0;
    this.invulnUntil = 0;
    this.shieldUntil = 0;
    this.powerUntil = 0;
    this.slowUntil = 0;
    this.turretUntil = 0;
    this.wingSpr = state.secret.wings ? this.add.image(0, 0, 'wings') : null;
    this.shieldBubble = this.add.circle(0, 0, 26 * S, 0xffa94d, 0.15).setStrokeStyle(3, 0xffa94d).setDepth(101).setVisible(false);

    // boss
    this.boss = this.add.sprite(W * 0.72, H * 0.45, 'boss', 0).setScale(1.5 * S).setDepth(90);
    this.boss.play('boss_idle');
    this.boss.hp = BOSS_HP;
    this.bossState = { nextAttack: 0, stunUntil: 0, slowUntil: 0, burnUntil: 0, poisonUntil: 0, nextDot: 0, nextSummon: 0, nextLaser: 0, nextCharge: 0, vx: 0, vy: 0, wanderAt: 0, lastStun: 0 };
    this.bullets = [];
    this.minions = [];
    this.shots = [];
    this.lasers = [];

    this.buildHud();
    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT');
    const kb = this.input.keyboard;
    ['keydown-F', 'keydown-K', 'keydown-SPACE'].forEach((k) => kb.on(k, () => this.attack()));
    kb.on('keydown-E', () => this.skill());
    kb.on('keydown-Q', () => this.switchChar());
    kb.on('keydown-R', () => this.potion());
    // joystick sentuh (kiri layar)
    this.joy = { id: null, x: 0, y: 0, dx: 0, dy: 0 };
    this.input.on('pointerdown', (p, over) => {
      if (over.length || p.x > W * 0.5 || this.joy.id !== null) return;
      this.joy = { id: p.id, x: p.x, y: p.y, dx: 0, dy: 0 };
      this.joyBase.setPosition(p.x, p.y).setVisible(true);
      this.joyThumb.setPosition(p.x, p.y).setVisible(true);
    });
    this.input.on('pointermove', (p) => {
      if (p.id !== this.joy.id) return;
      const R = 40 * S;
      let dx = p.x - this.joy.x;
      let dy = p.y - this.joy.y;
      const d = Math.hypot(dx, dy);
      if (d > R) {
        dx = (dx / d) * R;
        dy = (dy / d) * R;
      }
      this.joyThumb.setPosition(this.joy.x + dx, this.joy.y + dy);
      this.joy.dx = dx / R;
      this.joy.dy = dy / R;
    });
    const up = (p) => {
      if (p.id !== this.joy.id) return;
      this.joy = { id: null, x: 0, y: 0, dx: 0, dy: 0 };
      this.joyBase.setVisible(false);
      this.joyThumb.setVisible(false);
    };
    this.input.on('pointerup', up);
    this.input.on('pointerupoutside', up);
    this.intro();
  }

  txt(x, y, s, size, color = '#ffffff', extra = {}) {
    return this.add.text(x, y, s, { fontFamily: 'monospace', fontSize: `${Math.round(size * this.S)}px`, color, ...extra });
  }

  drawArena() {
    const { W, H, S } = this;
    const a = this.arena;
    const g = this.add.graphics();
    g.fillStyle(0x1a1030, 1).fillRect(a.x0, a.y0, a.x1 - a.x0, a.y1 - a.y0);
    g.lineStyle(1, 0x3a2a5a, 1);
    for (let x = a.x0; x < a.x1; x += 32 * S) g.lineBetween(x, a.y0, x, a.y1);
    for (let y = a.y0; y < a.y1; y += 32 * S) g.lineBetween(a.x0, y, a.x1, y);
    g.lineStyle(4, 0xb060e0, 1).strokeRect(a.x0, a.y0, a.x1 - a.x0, a.y1 - a.y0);
    for (let i = 0; i < 8; i++) {
      const l = this.add.circle(a.x0 + ((a.x1 - a.x0) / 8) * (i + 0.5), a.y0 - 6 * S, 4 * S, 0xff5dc8);
      this.tweens.add({ targets: l, alpha: 0.2, duration: 400, delay: i * 90, yoyo: true, repeat: -1 });
    }
    const core = this.add.circle(W / 2, H / 2, 40 * S, 0xb060e0, 0.08).setStrokeStyle(2, 0xb060e0, 0.4);
    this.tweens.add({ targets: core, scale: 1.3, alpha: 0.3, duration: 1500, yoyo: true, repeat: -1 });
  }

  buildHud() {
    const { W, H, S } = this;
    this.txt(W / 2, 6, 'RAJA VORRATH ZHAR-KAEL', 13, '#ff7ad8', { fontStyle: 'bold', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5, 0).setDepth(200);
    this.add.rectangle(W / 2, 32 * S, W * 0.6, 10 * S, 0x2b2f3a).setStrokeStyle(2, 0x000000).setDepth(200);
    this.bossBar = this.add.rectangle(W * 0.2, 32 * S, W * 0.6, 10 * S, 0xb060e0).setOrigin(0, 0.5).setDepth(201);
    this.phaseText = this.txt(W / 2, 40 * S, '', 9, '#c9cee0').setOrigin(0.5, 0).setDepth(200);
    // portret tim
    this.teamUi = this.team.map((t, i) => {
      const x = 14 * S + i * 38 * S + 16 * S;
      const y = H - 40 * S;
      const fr = this.add.rectangle(x, y, 32 * S, 32 * S, 0x1b1624).setStrokeStyle(2, 0x3a4060).setDepth(200).setInteractive({ useHandCursor: true });
      const pic = this.add.image(x, y, portraitFor(t.id)).setDisplaySize(28 * S, 28 * S).setDepth(201);
      const bar = this.add.rectangle(x - 15 * S, y + 19 * S, 30 * S, 4 * S, 0x3fd47a).setOrigin(0, 0.5).setDepth(201);
      fr.on('pointerdown', () => this.switchChar(i));
      return { fr, pic, bar };
    });
    // tombol
    const r = 28 * S;
    const bx = W - r - 14 * S;
    const by = H - r - 14 * S;
    const mk = (x, y, rad, label, color, cb) => {
      const b = this.add.circle(x, y, rad, color, 0.9).setStrokeStyle(3, 0x1b1624).setDepth(210).setInteractive({ useHandCursor: true });
      const t = this.txt(x, y, label, 9, '#1b1624', { fontStyle: 'bold', align: 'center' }).setOrigin(0.5).setDepth(211);
      b.on('pointerdown', () => {
        b.setScale(0.9);
        cb();
      });
      b.on('pointerup', () => b.setScale(1));
      b.on('pointerout', () => b.setScale(1));
      return { b, t };
    };
    this.btnAtk = mk(bx, by, r, 'SERANG\n[F]', 0xff5d5d, () => this.attack());
    this.btnSkill = mk(bx - r * 2.2, by + 6 * S, r * 0.8, 'SKILL\n[E]', 0xffd166, () => this.skill());
    this.btnSwitch = mk(bx - r * 0.3, by - r * 2.1, r * 0.7, 'GANTI\n[Q]', 0x9aa8ff, () => this.switchChar());
    this.btnPotion = mk(bx - r * 2.4, by - r * 1.6, r * 0.7, '', 0x3fd47a, () => this.potion());
    this.skillCover = this.add.circle(this.btnSkill.b.x, this.btnSkill.b.y, r * 0.8, 0x000000, 0.55).setDepth(212);
    this.skillInfo = this.txt(W / 2, 54 * S, '', 9, '#ffd166', { align: 'center', stroke: '#000', strokeThickness: 3, wordWrap: { width: W * 0.7 } }).setOrigin(0.5, 0).setDepth(200);
    this.joyBase = this.add.circle(0, 0, 40 * S, 0xffffff, 0.12).setStrokeStyle(2, 0xffffff, 0.5).setDepth(205).setVisible(false);
    this.joyThumb = this.add.circle(0, 0, 16 * S, 0xffffff, 0.5).setDepth(206).setVisible(false);
    this.refreshHud();
  }

  refreshHud() {
    this.team.forEach((t, i) => {
      const u = this.teamUi[i];
      u.fr.setStrokeStyle(3, i === this.cur ? 0xffd166 : 0x3a4060);
      u.bar.width = 30 * this.S * Math.max(0, t.hp / t.max);
      u.bar.fillColor = t.hp / t.max > 0.5 ? 0x3fd47a : t.hp / t.max > 0.2 ? 0xffd166 : 0xff5d5d;
      u.pic.setAlpha(t.hp > 0 ? 1 : 0.25);
    });
    this.btnPotion.t.setText(`RAMUAN\n${state.inv.ramuanMerah} [R]`);
    const ch = getChar(this.team[this.cur].id);
    this.skillInfo.setText(`${ch.name}: ${ch.bossSkill}`);
  }

  get me() {
    return this.team[this.cur];
  }

  async intro() {
    const { W, H, S } = this;
    audio.sfx('roar');
    this.cameras.main.shake(800, 0.01);
    const t = this.txt(W / 2, H * 0.4, 'PERTARUNGAN TERAKHIR', 26, '#ff7ad8', { fontStyle: 'bold', stroke: '#000', strokeThickness: 7 }).setOrigin(0.5).setDepth(300);
    const t2 = this.txt(W / 2, H * 0.4 + 36 * S, '"Makhluk Bumi... kalian berani masuk ke takhtaku?"', 12, '#ffffff', { stroke: '#000', strokeThickness: 4 }).setOrigin(0.5).setDepth(300);
    const t3 = this.txt(W / 2, H * 0.4 + 70 * S, 'Gerak: geser kiri layar / WASD · SERANG · SKILL tiap karakter · GANTI karakter · RAMUAN\nKetuk untuk mulai', 10, '#ffd166', { align: 'center', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(300);
    const go = () => {
      if (this.started) return;
      this.started = true;
      [t, t2, t3].forEach((x) => x.destroy());
      this.bossState.nextAttack = this.time.now + 1200;
      this.bossState.nextSummon = this.time.now + 6000;
      this.bossState.nextLaser = this.time.now + 5000;
      this.bossState.nextCharge = this.time.now + 7000;
    };
    this.time.delayedCall(700, () => {
      this.input.once('pointerdown', go);
      this.input.keyboard.once('keydown', go);
    });
  }

  phase() {
    const r = this.boss.hp / BOSS_HP;
    return r > 0.66 ? 1 : r > 0.33 ? 2 : 3;
  }

  // ------------------------------------------------------------------ pemain
  weapon() {
    return WEAPONS[state.equipped[genderOf(this.me.id)]] || WEAPONS.kunci;
  }

  attack() {
    if (!this.started || this.done || this.time.now < this.nextAttack || this.me.hp <= 0) return;
    const w = this.weapon();
    this.nextAttack = this.time.now + w.cd;
    const S = this.S;
    const px = this.player.x;
    const py = this.player.y - 20 * S;
    const ang = Phaser.Math.Angle.Between(px, py, this.boss.x, this.boss.y);
    const el = w.el;
    const color = el ? ELEMENTS[el].color : 0xffffff;
    const dmg = (w.dmg + 1) * 2;
    if (el) audio.sfx(ELEMENTS[el].sfx, 0.4);
    if (w.type === 'ranged' || w.wave) {
      audio.sfx('laser', 0.4);
      const angles = w.triple ? [ang - 0.15, ang, ang + 0.15] : [ang];
      angles.forEach((a) => {
        const b = this.add.image(px, py, w.wave ? (el === 'water' ? 'proj_water' : 'proj_plasma') : w.proj || 'proj_yellow').setScale((w.wave ? 2.4 : 1.6) * S).setDepth(110).setRotation(a);
        b.vx = Math.cos(a) * 340 * S;
        b.vy = Math.sin(a) * 340 * S;
        b.dmg = w.type === 'ranged' ? dmg : Math.max(2, dmg - 2);
        b.el = el;
        b.pierce = !!w.pierce;
        b.hitSet = new Set();
        this.shots.push(b);
      });
    }
    if (w.type === 'melee') {
      audio.sfx('swing', 0.6);
      const reach = (w.range + 18) * S * 1.4;
      this.fx.slash(px, py, ang, reach * 0.7, color, !!w.wide || !!w.spin);
      if (Phaser.Math.Distance.Between(px, py, this.boss.x, this.boss.y) < reach + 34 * S) this.damageBoss(dmg + 2, el);
      this.minions.slice().forEach((m) => {
        if (Phaser.Math.Distance.Between(px, py, m.x, m.y) < reach + 10 * S) this.damageMinion(m, dmg, el);
      });
      if (el === 'wind' || w.spin) this.clearBullets(px, py, 60 * S);
    }
  }

  damageBoss(dmg, el, silent = false) {
    if (this.done || this.boss.hp <= 0) return;
    const now = this.time.now;
    let d = dmg;
    if (now < this.powerUntil) d *= 2;
    if (now < this.bossState.stunUntil) d *= 1.5;
    this.boss.hp = Math.max(0, this.boss.hp - d);
    if (!silent) {
      audio.sfx('hit', 0.5);
      this.boss.setTint(0xff8080);
      this.time.delayedCall(80, () => this.boss.active && this.boss.clearTint());
      this.fx.burst(el && ELEMENTS[el] ? el : 'hit', this.boss.x + Phaser.Math.Between(-20, 20), this.boss.y + Phaser.Math.Between(-20, 20), 10);
      const t = this.txt(this.boss.x + Phaser.Math.Between(-30, 30), this.boss.y - 60 * this.S, `-${Math.round(d)}`, 11, el ? ELEMENTS[el].hex : '#ffffff', { fontStyle: 'bold', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(150);
      this.tweens.add({ targets: t, y: t.y - 24, alpha: 0, duration: 700, onComplete: () => t.destroy() });
    }
    const bs = this.bossState;
    if (el === 'fire' || el === 'plasma') bs.burnUntil = now + 3000;
    if (el === 'poison') bs.poisonUntil = now + 4000;
    if (el === 'ice' || el === 'water' || el === 'plasma') bs.slowUntil = now + 2500;
    if (el === 'earth' && now - bs.lastStun > 6000) {
      bs.stunUntil = now + 1000;
      bs.lastStun = now;
      this.fx.quake(this.boss.x, this.boss.y + 40 * this.S, 60 * this.S);
    }
    if (el === 'thunder' || el === 'plasma') {
      this.fx.lightning(this.player.x, this.player.y - 20 * this.S, this.boss.x, this.boss.y);
      this.minions.slice(0, 2).forEach((m) => this.damageMinion(m, 6, 'thunder'));
    }
    if (this.boss.hp <= 0) this.win();
  }

  damageMinion(m, dmg, el) {
    if (!m.active) return;
    m.hp -= dmg;
    this.fx.burst(el && ELEMENTS[el] ? el : 'alien', m.x, m.y, 6);
    if (m.hp <= 0) {
      audio.sfx('alien_die', 0.4);
      this.fx.burst('alien', m.x, m.y, 14);
      m.destroy();
      this.minions = this.minions.filter((x) => x !== m);
    }
  }

  clearBullets(x, y, r) {
    this.bullets = this.bullets.filter((b) => {
      if (Phaser.Math.Distance.Between(x, y, b.x, b.y) < r) {
        this.fx.burst('wind', b.x, b.y, 3);
        b.destroy();
        return false;
      }
      return true;
    });
  }

  skill() {
    if (!this.started || this.done || this.me.hp <= 0) return;
    const now = this.time.now;
    if (now < this.me.cdUntil) return;
    this.me.cdUntil = now + SKILL_CD;
    const S = this.S;
    const id = this.me.id;
    const shout = (msg, color) => {
      const t = this.txt(this.player.x, this.player.y - 70 * S, msg, 12, color, { fontStyle: 'bold', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5).setDepth(160);
      this.tweens.add({ targets: t, y: t.y - 20, alpha: 0, duration: 1400, onComplete: () => t.destroy() });
    };
    audio.sfx('success', 0.6);
    if (id === 'giri') {
      this.turretUntil = now + 6000;
      this.turret = this.add.image(this.player.x, this.player.y, 'items', 34).setScale(2.5 * S).setDepth(105);
      this.nextTurret = 0;
      shout('TURRET RAKITAN!', '#ff7b72');
    }
    if (id === 'hana') {
      this.slowUntil = now + 5000;
      shout('PERLAMBAT WAKTU!', '#9aa8ff');
      this.fx.ring(this.player.x, this.player.y, 300 * S, 0x9aa8ff, 900, 4);
      if (state.flags.hana9) {
        this.team.forEach((t) => t.hp > 0 && (t.hp = Math.min(t.max, t.hp + 15)));
        shout('JANJI DI BAWAH BINTANG: +15 nyawa!', '#ff9cc2');
      }
    }
    if (id === 'nadiya') {
      this.bossState.stunUntil = now + 3000;
      shout('RETAS SISTEM!', '#3fd47a');
      this.fx.lightning(this.player.x, this.player.y - 20 * S, this.boss.x, this.boss.y, 0x3fd47a);
    }
    if (id === 'natanael') {
      this.shieldUntil = now + 4000;
      shout('TAMENG BAJA!', '#ffa94d');
      audio.sfx('shield');
    }
    if (id === 'fiony') {
      shout('MEDAN LISTRIK!', '#ff9cc2');
      for (let i = 0; i < 4; i++) this.time.delayedCall(i * 150, () => this.fx.lightning(this.boss.x + Phaser.Math.Between(-60, 60), this.arena.y0, this.boss.x, this.boss.y));
      this.damageBoss(36, 'thunder');
      this.minions.slice().forEach((m) => this.damageMinion(m, 99, 'thunder'));
    }
    if (id === 'erine') {
      this.team.forEach((t) => t.hp > 0 && (t.hp = Math.min(t.max, t.hp + 35)));
      shout('PENYEMBUHAN! +35 semua', '#ff7aa8');
      this.fx.burst('heal', this.player.x, this.player.y - 20 * S, 30);
    }
    if (id === 'bayu') {
      this.powerUntil = now + 6000;
      shout('PIDATO KEBERANIAN! SERANGAN x2', '#ffd166');
      this.fx.ring(this.player.x, this.player.y, 200 * S, 0xffd166, 700, 4);
    }
    this.refreshHud();
  }

  switchChar(i) {
    if (this.done) return;
    let next = i;
    if (next === undefined) {
      for (let k = 1; k <= this.team.length; k++) {
        const j = (this.cur + k) % this.team.length;
        if (this.team[j].hp > 0) {
          next = j;
          break;
        }
      }
    }
    if (next === undefined || next === this.cur || this.team[next].hp <= 0) return;
    this.cur = next;
    this.player.setTexture(textureFor(this.me.id), 0);
    audio.sfx('zap', 0.4);
    this.fx.ring(this.player.x, this.player.y - 20 * this.S, 30 * this.S, 0x9aa8ff, 300);
    this.refreshHud();
  }

  potion() {
    if (!this.started || this.done || state.inv.ramuanMerah <= 0 || this.me.hp <= 0 || this.me.hp >= this.me.max) return;
    state.inv.ramuanMerah -= 1;
    this.me.hp = Math.min(this.me.max, this.me.hp + 50);
    audio.sfx('heart');
    this.fx.burst('heal', this.player.x, this.player.y - 20 * this.S, 20);
    this.refreshHud();
  }

  hurt(dmg) {
    const now = this.time.now;
    if (this.done || now < this.invulnUntil || !this.started) return;
    if (now < this.shieldUntil) {
      this.fx.ring(this.player.x, this.player.y - 20 * this.S, 30 * this.S, 0xffa94d, 200);
      return;
    }
    this.invulnUntil = now + 800;
    this.me.hp = Math.max(0, this.me.hp - dmg);
    audio.sfx('hurt');
    this.cameras.main.shake(150, 0.008);
    this.tweens.add({ targets: this.player, alpha: 0.3, duration: 80, yoyo: true, repeat: 4, onComplete: () => this.player.setAlpha(1) });
    if (this.me.hp <= 0) {
      const name = getChar(this.me.id).name;
      const t = this.txt(this.W / 2, this.H * 0.3, `${name} tumbang!`, 16, '#ff8a8a', { fontStyle: 'bold', stroke: '#000', strokeThickness: 5 }).setOrigin(0.5).setDepth(300);
      this.tweens.add({ targets: t, alpha: 0, delay: 900, duration: 500, onComplete: () => t.destroy() });
      const alive = this.team.findIndex((x) => x.hp > 0);
      if (alive < 0) return this.lose();
      this.switchChar();
      this.invulnUntil = now + 1500;
    }
    this.refreshHud();
  }

  // ------------------------------------------------------------------ serangan boss
  bulletRing(n, speed, offset = 0) {
    for (let i = 0; i < n; i++) this.spawnBullet(this.boss.x, this.boss.y, offset + (i / n) * Math.PI * 2, speed);
  }

  spawnBullet(x, y, ang, speed, dmg = 10) {
    const S = this.S;
    const b = this.add.image(x, y, 'proj_boss').setScale(1.6 * S).setDepth(95);
    b.vx = Math.cos(ang) * speed * S;
    b.vy = Math.sin(ang) * speed * S;
    b.dmg = dmg;
    this.bullets.push(b);
  }

  laser() {
    const S = this.S;
    const ang = Phaser.Math.Angle.Between(this.boss.x, this.boss.y, this.player.x, this.player.y - 20 * S);
    const len = 900 * S;
    const ex = this.boss.x + Math.cos(ang) * len;
    const ey = this.boss.y + Math.sin(ang) * len;
    const warn = this.add.line(0, 0, this.boss.x, this.boss.y, ex, ey, 0xff3b5d, 0.6).setOrigin(0).setLineWidth(2).setDepth(96);
    this.tweens.add({ targets: warn, alpha: 0.1, duration: 120, yoyo: true, repeat: 3 });
    audio.sfx('alarm', 0.3);
    this.time.delayedCall(850, () => {
      warn.destroy();
      if (this.done) return;
      const beam = this.add.line(0, 0, this.boss.x, this.boss.y, ex, ey, 0xff5dc8, 0.9).setOrigin(0).setLineWidth(10 * S).setDepth(96);
      audio.sfx('laser', 0.7);
      this.cameras.main.shake(200, 0.006);
      const seg = new Phaser.Geom.Line(this.boss.x, this.boss.y, ex, ey);
      const p = new Phaser.Geom.Point(this.player.x, this.player.y - 20 * S);
      const near = Phaser.Geom.Line.GetNearestPoint(seg, p);
      const along = (near.x - this.boss.x) * Math.cos(ang) + (near.y - this.boss.y) * Math.sin(ang);
      if (along > 0 && Phaser.Math.Distance.BetweenPoints(near, p) < 16 * S) this.hurt(18);
      this.tweens.add({ targets: beam, alpha: 0, duration: 350, onComplete: () => beam.destroy() });
    });
  }

  charge() {
    const S = this.S;
    const tx = this.player.x;
    const ty = this.player.y - 20 * S;
    const mark = this.add.circle(tx, ty, 30 * S, 0xff3b5d, 0.25).setStrokeStyle(2, 0xff3b5d).setDepth(80);
    audio.sfx('roar', 0.5);
    this.bossState.charging = true;
    this.time.delayedCall(700, () => {
      mark.destroy();
      if (this.done) return;
      this.tweens.add({
        targets: this.boss,
        x: Phaser.Math.Clamp(tx, this.arena.x0 + 50 * S, this.arena.x1 - 50 * S),
        y: Phaser.Math.Clamp(ty, this.arena.y0 + 50 * S, this.arena.y1 - 50 * S),
        duration: 380,
        ease: 'Cubic.easeIn',
        onComplete: () => {
          this.bossState.charging = false;
          this.cameras.main.shake(250, 0.012);
          this.fx.quake(this.boss.x, this.boss.y + 30 * S, 70 * S);
          if (Phaser.Math.Distance.Between(this.boss.x, this.boss.y, this.player.x, this.player.y - 20 * S) < 70 * S) this.hurt(22);
          this.bulletRing(8, 120);
        },
      });
    });
  }

  summon() {
    const S = this.S;
    for (let i = 0; i < 3; i++) {
      const m = this.add.sprite(this.boss.x + Phaser.Math.Between(-60, 60) * S, this.boss.y + Phaser.Math.Between(-40, 40) * S, 'alien_drone', 0).setScale(1.6 * S).setDepth(97);
      m.play('alien_drone_move');
      m.hp = 14;
      this.minions.push(m);
    }
    audio.sfx('portal', 0.4);
  }

  bossAI(time, d) {
    const bs = this.bossState;
    const S = this.S;
    const ph = this.phase();
    if (time < bs.stunUntil) {
      this.boss.setTint(0x9aa3ad);
      bs.wasStunned = true;
      return;
    }
    if (bs.wasStunned) {
      bs.wasStunned = false;
      this.boss.clearTint();
    }
    const slowF = time < bs.slowUntil ? 0.6 : 1;
    // bergerak
    if (!bs.charging) {
      if (time > bs.wanderAt) {
        bs.wanderAt = time + 1800;
        const tx = Phaser.Math.Between(this.arena.x0 + 80 * S, this.arena.x1 - 80 * S);
        const ty = Phaser.Math.Between(this.arena.y0 + 60 * S, this.arena.y1 - 60 * S);
        const a = Phaser.Math.Angle.Between(this.boss.x, this.boss.y, tx, ty);
        const sp = (ph === 3 ? 70 : 45) * S;
        bs.vx = Math.cos(a) * sp;
        bs.vy = Math.sin(a) * sp;
      }
      this.boss.x = Phaser.Math.Clamp(this.boss.x + bs.vx * d * slowF, this.arena.x0 + 50 * S, this.arena.x1 - 50 * S);
      this.boss.y = Phaser.Math.Clamp(this.boss.y + bs.vy * d * slowF, this.arena.y0 + 50 * S, this.arena.y1 - 50 * S);
    }
    if (bs.charging) return;
    // serangan
    if (time > bs.nextAttack) {
      const gap = (ph === 1 ? 2100 : ph === 2 ? 1700 : 1250) / slowF;
      bs.nextAttack = time + gap;
      bs.toggle = !bs.toggle;
      if (ph === 3 && Math.random() < 0.5) {
        for (let k = 0; k < 4; k++) this.time.delayedCall(k * 160, () => !this.done && this.bulletRing(10, 105, k * 0.3));
      } else if (bs.toggle) this.bulletRing(ph === 1 ? 12 : 16, ph === 1 ? 95 : 110, Math.random());
      else {
        const a = Phaser.Math.Angle.Between(this.boss.x, this.boss.y, this.player.x, this.player.y - 20 * S);
        (ph === 1 ? [-0.25, 0, 0.25] : [-0.4, -0.2, 0, 0.2, 0.4]).forEach((o) => this.spawnBullet(this.boss.x, this.boss.y, a + o, 140));
      }
    }
    if (ph >= 2 && time > bs.nextSummon) {
      bs.nextSummon = time + 9000;
      if (this.minions.length < 5) this.summon();
    }
    if (ph >= 2 && time > bs.nextLaser) {
      bs.nextLaser = time + (ph === 3 ? 4500 : 6500);
      this.laser();
    }
    if (ph === 3 && time > bs.nextCharge) {
      bs.nextCharge = time + 5500;
      this.charge();
    }
    // efek terbakar / racun
    if ((time < bs.burnUntil || time < bs.poisonUntil) && time > bs.nextDot) {
      bs.nextDot = time + 500;
      this.damageBoss(2, null, true);
      this.fx.burst(time < bs.burnUntil ? 'fire' : 'poison', this.boss.x + Phaser.Math.Between(-30, 30), this.boss.y, 5);
    }
  }

  update(time, dt) {
    const d = dt / 1000;
    const S = this.S;
    if (this.boss) {
      const r = this.boss.hp / BOSS_HP;
      this.bossBar.width = this.W * 0.6 * r;
      this.phaseText.setText(`FASE ${this.phase()} · ${Math.ceil(this.boss.hp)}/${BOSS_HP}`);
    }
    const cd = Math.max(0, (this.me.cdUntil - time) / SKILL_CD);
    this.skillCover.setScale(1, cd).setVisible(cd > 0);
    this.shieldBubble.setPosition(this.player.x, this.player.y - 20 * S).setVisible(time < this.shieldUntil);
    this.refreshBars();
    if (!this.started || this.done) return;

    // gerak pemain
    let vx = this.joy.dx;
    let vy = this.joy.dy;
    const k = this.keys;
    if (k.LEFT.isDown || k.A.isDown) vx = -1;
    if (k.RIGHT.isDown || k.D.isDown) vx = 1;
    if (k.UP.isDown || k.W.isDown) vy = -1;
    if (k.DOWN.isDown || k.S.isDown) vy = 1;
    const len = Math.hypot(vx, vy);
    if (len > 1) {
      vx /= len;
      vy /= len;
    }
    const sp = 120 * S * (state.secret.wings ? 1.3 : 1);
    if (this.wingSpr) this.wingSpr.setPosition(this.player.x, this.player.y - 40 * S).setScale(1.7 * S, (1.5 + Math.abs(Math.sin(time / 120)) * 0.6) * S).setDepth(99);
    this.player.x = Phaser.Math.Clamp(this.player.x + vx * sp * d, this.arena.x0 + 12 * S, this.arena.x1 - 12 * S);
    this.player.y = Phaser.Math.Clamp(this.player.y + vy * sp * d, this.arena.y0 + 40 * S, this.arena.y1 - 4 * S);
    const tex = textureFor(this.me.id);
    if (len > 0.15) {
      this.facing = Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? 'left' : 'right') : vy < 0 ? 'up' : 'down';
      this.player.anims.play(`${tex}_walk_${this.facing}`, true);
    } else {
      this.player.anims.stop();
      this.player.setFrame({ down: 0, left: 4, right: 8, up: 12 }[this.facing]);
    }

    this.bossAI(time, d);
    const slowB = time < this.slowUntil ? 0.35 : 1;
    // peluru boss
    this.bullets = this.bullets.filter((b) => {
      b.x += b.vx * d * slowB;
      b.y += b.vy * d * slowB;
      if (Phaser.Math.Distance.Between(b.x, b.y, this.player.x, this.player.y - 20 * S) < 12 * S) {
        this.hurt(b.dmg);
        b.destroy();
        return false;
      }
      if (b.x < this.arena.x0 - 20 || b.x > this.arena.x1 + 20 || b.y < this.arena.y0 - 20 || b.y > this.arena.y1 + 20) {
        b.destroy();
        return false;
      }
      return true;
    });
    // peluru pemain
    this.shots = this.shots.filter((b) => {
      b.x += b.vx * d;
      b.y += b.vy * d;
      if (b.el && Math.random() < 0.3) this.fx.burst(b.el, b.x, b.y, 1);
      if (!b.hitSet.has(this.boss) && Phaser.Math.Distance.Between(b.x, b.y, this.boss.x, this.boss.y) < 52 * S) {
        b.hitSet.add(this.boss);
        this.damageBoss(b.dmg, b.el);
        if (!b.pierce) {
          b.destroy();
          return false;
        }
      }
      for (const m of this.minions) {
        if (!b.hitSet.has(m) && Phaser.Math.Distance.Between(b.x, b.y, m.x, m.y) < 18 * S) {
          b.hitSet.add(m);
          this.damageMinion(m, b.dmg, b.el);
          if (!b.pierce) {
            b.destroy();
            return false;
          }
        }
      }
      if (b.x < 0 || b.x > this.W || b.y < 0 || b.y > this.H) {
        b.destroy();
        return false;
      }
      return true;
    });
    // minion mengejar
    this.minions.forEach((m) => {
      const a = Phaser.Math.Angle.Between(m.x, m.y, this.player.x, this.player.y - 20 * S);
      m.x += Math.cos(a) * 60 * S * d * slowB;
      m.y += Math.sin(a) * 60 * S * d * slowB;
      m.setFlipX(Math.cos(a) < 0);
      if (Phaser.Math.Distance.Between(m.x, m.y, this.player.x, this.player.y - 20 * S) < 18 * S) this.hurt(8);
    });
    // turret Giri
    if (this.turret) {
      if (time > this.turretUntil) {
        this.turret.destroy();
        this.turret = null;
      } else if (time > this.nextTurret) {
        this.nextTurret = time + 400;
        this.fx.lightning(this.turret.x, this.turret.y - 10 * S, this.boss.x, this.boss.y, 0xffd166);
        this.damageBoss(4, null);
      }
    }
    // tabrak boss
    if (Phaser.Math.Distance.Between(this.boss.x, this.boss.y, this.player.x, this.player.y - 20 * S) < 44 * S) this.hurt(12);
  }

  refreshBars() {
    this.team.forEach((t, i) => {
      const u = this.teamUi[i];
      u.bar.width = 30 * this.S * Math.max(0, t.hp / t.max);
    });
  }

  win() {
    if (this.done) return;
    this.done = true;
    const { W, H, S } = this;
    this.bullets.forEach((b) => b.destroy());
    this.minions.forEach((m) => m.destroy());
    audio.sfx('roar');
    this.boss.anims.stop();
    for (let i = 0; i < 10; i++) {
      this.time.delayedCall(i * 180, () => {
        audio.sfx('explosion', 0.4);
        this.fx.burst('plasma', this.boss.x + Phaser.Math.Between(-50, 50) * S, this.boss.y + Phaser.Math.Between(-50, 50) * S, 20);
        this.cameras.main.shake(150, 0.01);
      });
    }
    this.tweens.add({ targets: this.boss, alpha: 0.3, scale: 1.2 * S, duration: 2000 });
    this.time.delayedCall(2000, () => {
      this.txt(W / 2, H * 0.45, 'RAJA VORRATH KALAH!', 26, '#3fd47a', { fontStyle: 'bold', stroke: '#000', strokeThickness: 7 }).setOrigin(0.5).setDepth(400);
      audio.sfx('success');
    });
    saveGame();
    this.time.delayedCall(4200, () => this.end(true));
  }

  lose() {
    if (this.done) return;
    this.done = true;
    const { W, H, S } = this;
    audio.sfx('fail');
    const g = this.add.container(0, 0).setDepth(500);
    g.add(this.add.rectangle(0, 0, W, H, 0x000000, 0.75).setOrigin(0).setInteractive());
    g.add(this.txt(W / 2, H * 0.32, 'TIM TUMBANG...', 26, '#ff8a8a', { fontStyle: 'bold', stroke: '#000', strokeThickness: 7 }).setOrigin(0.5));
    g.add(this.txt(W / 2, H * 0.44, 'Tips: pakai senjata elemen, baju zirah, Ramuan Merah, dan skill tiap karakter.\nErine menyembuhkan, Natanael kebal, Hana memperlambat peluru.', 11, '#ffffff', { align: 'center', wordWrap: { width: W - 60 } }).setOrigin(0.5));
    const mk = (y, label, color, cb) => {
      const b = this.add.rectangle(W / 2, y, 220 * S, 40 * S, color).setStrokeStyle(3, 0x1b1624).setInteractive({ useHandCursor: true });
      g.add([b, this.txt(W / 2, y, label, 14, '#151823', { fontStyle: 'bold' }).setOrigin(0.5)]);
      b.on('pointerdown', cb);
    };
    mk(H * 0.6, 'COBA LAGI', 0x3fd47a, () => this.scene.restart(this.data_));
    mk(H * 0.6 + 52 * S, 'MUNDUR KE BUMI', 0xff8a8a, () => this.end(false));
  }

  end(success) {
    audio.playMusic(this.prevMusic);
    const cb = this.data_.onDone;
    this.scene.stop();
    cb?.({ success });
  }
}
