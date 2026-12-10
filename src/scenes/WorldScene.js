import Phaser from 'phaser';
import { MAP, TILE_INDEX, SOLID_TILES, SOLID_CHARS, SPOTS, ZONES, DOORS, ROOMS, OUT_W, OUT_H, regionAt, roomAt } from '../data/map.js';
import { state, saveGame, useBattery, addBattery, ITEMS, FRAME, isUnlocked, isNight, moduleCount, markEnding } from '../state.js';
import { controls } from '../controls.js';
import { audio } from '../audio.js';
import { CHARACTERS, VILLAGERS, getChar } from '../data/characters.js';
import { MODULES, GARUDA } from '../data/recipes.js';
import { currentWeapon, textureFor, ELEMENTS } from '../data/gear.js';
import { QUESTS, CARRY_NAMES, assignDailyQuests, questOf, needText, rewardText, findSpot, openFindSpots, areaReq, reqOpen } from '../data/npcQuests.js';
import { DATES, DATE_ORDER, HEART_REWARDS, MAX_HEARTS } from '../data/dates.js';
import { INTRO, ARGUMENTS, LIKES, PERSUADE_OK, PERSUADE_NO, SHELF, SWITCH_LINES, RECRUIT, READING, QUIZ, SUPPORT_THANKS, GOSSIP } from '../data/dialog.js';
import { POD_KILLS } from '../data/quests.js';
import { DIR_FRAME } from './BootScene.js';
import { FX, STATUS_TINT } from '../fx.js';

const T = 16;
const SPEED = 80;
const MINUTES_PER_TICK = 10; // waktu game +10 menit...
const TICK_MS = 4500; // ...setiap 4,5 detik nyata
const ALIEN_TYPES = {
  drone: { key: 'alien_drone', hp: 2, speed: 44, dmg: 8, koin: [1, 3], fly: true },
  crawler: { key: 'alien_crawler', hp: 3, speed: 56, dmg: 10, koin: [2, 4] },
  brute: { key: 'alien_brute', hp: 7, speed: 34, dmg: 16, koin: [5, 9], core: 0.15 },
  sniper: { key: 'alien_sniper', hp: 3, speed: 30, dmg: 8, koin: [4, 6], shoots: true },
  knight: { key: 'alien_knight', hp: 9, speed: 38, dmg: 14, koin: [6, 10], armor: 1, core: 0.15 },
};
const ALIEN_SPAWN = [
  { zone: 'meteor', n: 10, types: ['crawler', 'brute', 'sniper', 'knight', 'drone'] },
  { zone: 'forest', n: 7, types: ['drone', 'crawler', 'sniper'] },
  { zone: 'snow', n: 5, types: ['crawler', 'knight'] },
  { zone: 'cave', n: 5, types: ['crawler', 'brute', 'knight'] },
  { zone: 'observatory', n: 4, types: ['drone', 'crawler'] },
  { zone: 'plant', n: 5, types: ['drone', 'sniper', 'crawler'] },
  { zone: 'harbor', n: 4, types: ['crawler', 'drone'] },
  { zone: 'lake', n: 4, types: ['drone', 'crawler'] },
  { zone: 'spaceport', n: 5, types: ['drone', 'knight', 'sniper'] },
  { zone: 'beach', n: 2, types: ['crawler'] },
];
const SCRAP = [['plant', 10], ['harbor', 10], ['meteor', 8], ['spaceport', 8], ['village', 4], ['park', 3], ['lake', 3], ['observatory', 4]];
const SPECIAL = [['snow', 'kristalEs', 6], ['cave', 'kristalEs', 6], ['beach', 'kerang', 7], ['plant', 'baut', 5], ['harbor', 'baut', 3], ['park', 'bunga', 3], ['village', 'bunga', 3], ['fair', 'kerang', 2]];
const EMOTE = {
  zzz: ['z', '#e9ecf5'], water: ['~', '#6ad8f0'], fish: ['~', '#9ad0ff'], steam: ['~', '#d8d8d8'], sweep: ['*', '#c8a070'],
  read: ['?', '#ffd166'], play: ['♪', '#ff9cc2'], patrol: ['!', '#ffd166'], shop: ['$', '#ffd166'], hammer: ['!', '#ff9a7a'],
  sew: ['+', '#c8a0ff'], cook: ['~', '#ffa94d'], sing: ['♪', '#9aa8ff'], lift: ['!', '#ff7a7a'], dig: ['*', '#6ad8f0'],
  paint: ['*', '#ff7aa8'], beep: ['◆', '#3fd47a'],
};
const PLAY_REWARD = [8, 15];
// misi rahasia: bulu malaikat & altar (muncul setelah petunjuknya didengar dari obrolan warga)
const FEATHERS = [
  { id: 'f1', hint: 'h2', x: 5, y: 9 },
  { id: 'f2', hint: 'h3', x: 176, y: 3 },
  { id: 'f3', hint: 'h4', x: 172, y: 114 },
];
const ALTAR = { x: 63, y: 104 };
const FLY_OVER_CHARS = '~oTXYPx34Vp';

const cx1 = (p) => p.x * T + 8;
const cx2 = (p) => (p.x + 1) * T;
const bottom = (p) => (p.y + 1) * T;

export default class WorldScene extends Phaser.Scene {
  constructor() {
    super('World');
  }

  create() {
    this.bus = this.game.events;
    this.facing = 'down';
    this.clockAcc = 0;
    this.target = null;
    this.interactables = [];
    this.pickups = [];
    this.flames = [];
    this.sleeping = false;
    this.busy = false; // sedang minigame / cutscene
    this.warping = false;
    this.warpCooldown = 0;
    this.invulnUntil = 0;
    this.nextAttack = 0;
    this.chaseUntil = 0;
    this.room = null;
    this.cameras.main.setBackgroundColor('#05060c');

    if (Object.keys(state.quests).length === 0) assignDailyQuests();

    this.fx = new FX(this);
    this.buildMap();
    this.buildObjects();
    this.buildPlayer();
    this.buildNPCs();
    this.buildRecruits();
    this.buildAliens();
    this.spawnDaily();

    this.marker = this.add.text(0, 0, '▼', { fontFamily: 'monospace', fontSize: '10px', color: '#ffd166', resolution: 4 }).setOrigin(0.5, 1).setDepth(10000).setVisible(false);
    this.tweens.add({ targets: this.marker, y: '-=2', duration: 400, yoyo: true, repeat: -1 });

    const cam = this.cameras.main;
    cam.startFollow(this.player, true, 0.15, 0.15);
    cam.setZoom(this.calcZoom());
    this.applyBounds();
    cam.fadeIn(500);
    this.scale.on('resize', this.onResize, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.onResize, this));

    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT');

    this.listen('action', () => this.doAction());
    this.listen('attack', () => this.attack());
    this.listen('cycleChar', () => this.cycleCharacter());
    this.listen('switchTo', (id) => this.switchCharacter(id));
    this.listen('sleep', () => this.sleep(false));
    this.listen('moduleBuilt', (id) => this.onModuleBuilt(id));
    this.listen('acceptQuest', (npc) => this.acceptQuest(npc));
    this.listen('npcAction', (a) => this.npcAction(a));
    this.listen('confirmGaruda', (what) => this.garudaAction(what));
    this.listen('outfitChanged', () => this.player.setTexture(textureFor(state.active), DIR_FRAME[this.facing]));
    this.listen('toggleFly', () => this.toggleFly());
    this.time.addEvent({ delay: 5000, loop: true, callback: () => this.tryGossip() });
    this.refreshSecret();

    this.time.addEvent({ delay: 1000, loop: true, callback: () => this.updateMusic() });
    this.time.addEvent({ delay: 500, loop: true, callback: () => this.updateNpcIcons() });
    this.time.addEvent({ delay: 600, loop: true, callback: () => this.checkDiscover() });
    this.updateMusic();
    this.bus.emit('areaChanged', this.room);

    if (!state.flags.introSeen) {
      this.time.delayedCall(800, () => {
        this.bus.emit('dialog', INTRO);
        state.flags.introSeen = true;
        saveGame();
      });
    }
  }

  listen(event, fn) {
    this.bus.on(event, fn, this);
    this.events.once('shutdown', () => this.bus.off(event, fn, this));
  }

  calcZoom() {
    const { width, height } = this.scale;
    return Math.max(2, Math.floor(Math.min(height / 200, width / 320)));
  }

  onResize() {
    this.cameras.main.setZoom(this.calcZoom());
    this.applyBounds();
  }

  // batas kamera: dunia luar, atau ruangan (dibuat di tengah layar)
  applyBounds() {
    const cam = this.cameras.main;
    if (!this.roomMask) this.roomMask = this.add.graphics().setDepth(20000);
    this.roomMask.clear();
    if (!this.room) {
      cam.setBounds(0, 0, OUT_W * T, OUT_H * T);
      return;
    }
    const r = ROOMS[this.room];
    // tutup ruangan lain di sekitarnya dengan warna gelap
    const x0 = r.x0 * T;
    const y0 = r.y0 * T;
    const x1 = (r.x1 + 1) * T;
    const y1 = (r.y1 + 1) * T;
    const B = 3000;
    this.roomMask.fillStyle(0x05060c, 1);
    this.roomMask.fillRect(x0 - B, y0 - B, x1 - x0 + B * 2, B);
    this.roomMask.fillRect(x0 - B, y1, x1 - x0 + B * 2, B);
    this.roomMask.fillRect(x0 - B, y0, B, y1 - y0);
    this.roomMask.fillRect(x1, y0, B, y1 - y0);
    const vw = cam.width / cam.zoom;
    const vh = cam.height / cam.zoom;
    const rw = (r.x1 - r.x0 + 1) * T;
    const rh = (r.y1 - r.y0 + 1) * T;
    const bw = Math.max(rw, vw);
    const bh = Math.max(rh, vh);
    cam.setBounds(r.x0 * T + rw / 2 - bw / 2, r.y0 * T + rh / 2 - bh / 2, bw, bh);
  }

  musicKey() {
    if (this.time.now < this.chaseUntil) return 'battle';
    if (this.room) return isNight() ? 'night' : this.room === 'kafe' ? 'date' : 'city';
    const r = regionAt(Math.floor(this.player.x / T), Math.floor(this.player.y / T));
    const th = r?.theme;
    if (th === 'snow' || th === 'cave') return 'snow';
    if (th === 'crater') return 'dark';
    if (isNight()) return 'night';
    if (th === 'village' || th === 'lake') return 'village';
    return 'city';
  }

  updateMusic() {
    if (this.busy || this.scene.isActive('Rickroll')) return;
    audio.playMusic(this.musicKey());
  }

  // ------------------------------------------------------------------ minigame & cutscene
  playGame(cfg) {
    return new Promise((res) => {
      this.busy = true;
      this.player.setVelocity(0, 0);
      this.bus.emit('uiModal', 'minigame');
      this.scene.pause();
      this.scene.launch('MiniGame', {
        ...cfg,
        onDone: (r) => {
          this.scene.resume();
          this.bus.emit('uiModal', null);
          this.busy = false;
          res(r);
        },
      });
    });
  }

  playCutscene(key, data = {}) {
    return new Promise((res) => {
      this.busy = true;
      this.player.setVelocity(0, 0);
      this.scene.pause();
      this.scene.sleep('UI');
      this.scene.launch(key, {
        ...data,
        onDone: (r) => {
          this.scene.wake('UI');
          this.scene.resume();
          this.busy = false;
          this.updateMusic();
          res(r);
        },
      });
    });
  }

  // cutscene saat pertama kali masuk wilayah baru (dunia luar)
  checkDiscover() {
    if (this.busy || this.sleeping || this.warping) return;
    state.pos = { x: Math.floor(this.player.x / T), y: Math.floor((this.player.y - 2) / T) };
    if (controls.blocked || this.room) return;
    const r = regionAt(Math.floor(this.player.x / T), Math.floor((this.player.y - 4) / T));
    if (!r || state.discovered.includes(r.name)) return;
    state.discovered.push(r.name);
    saveGame();
    this.playCutscene('Discover', { region: r }).then(() => this.bus.emit('toast', `Wilayah baru: ${r.name}! (${state.discovered.length}/15 ditemukan)`));
  }

  // ------------------------------------------------------------------ peta
  buildMap() {
    const data = MAP.map((row) => [...row].map((ch) => TILE_INDEX[ch] ?? 0));
    const map = this.make.tilemap({ data, tileWidth: T, tileHeight: T });
    const tileset = map.addTilesetImage('tiles');
    this.layer = map.createLayer(0, tileset, 0, 0).setDepth(0);
    this.layer.setCollision(SOLID_TILES);
    this.mapW = map.widthInPixels;
    this.mapH = map.heightInPixels;
    this.physics.world.setBounds(0, 0, this.mapW, this.mapH);
    this.blockers = this.physics.add.staticGroup();
    this.doorAt = {};
    DOORS.forEach((d) => {
      const it = this.addInteract({ kind: 'door', room: d.room, x: d.x * T + 8, y: (d.y + 1) * T + 2, r: 12, label: `Masuk: ${ROOMS[d.room].name}` });
      this.doorAt[`${d.x},${d.y}`] = it;
    });
    // papan nama di atas setiap pintu bangunan
    const SIGN = { senjata: 'TOKO SENJATA', butik: 'BUTIK BAJU', hangar: 'HANGAR GARUDA-1', markas: 'MARKAS', kafe: 'KAFE', game: 'GAME CENTER', balai: 'BALAI KOTA', rs: 'RUMAH SAKIT', lab: 'LAB RISET', perpus: 'PERPUSTAKAAN', reaktor: 'REAKTOR', observ: 'OBSERVATORIUM', kantor: 'KANTOR BERITA', gudang: 'GUDANG', apartemen: 'APARTEMEN', pondok: 'PONDOK' };
    const HOT = { senjata: '#ffd166', butik: '#ff9cc2', hangar: '#6ad8f0', markas: '#3fd47a' };
    DOORS.forEach((d) => {
      const label = SIGN[d.room] || 'RUMAH';
      this.add
        .text(d.x * T + 8, d.y * T - 2, label, { fontFamily: 'monospace', fontStyle: 'bold', fontSize: '7px', color: HOT[d.room] || '#ffffff', backgroundColor: '#1b1624cc', padding: { x: 2, y: 1 }, resolution: 4 })
        .setOrigin(0.5, 1)
        .setDepth(9990);
    });
    MAP.forEach((row, y) => {
      for (let x = 0; x < OUT_W; x++) {
        if (row[x] === 'E' && !this.doorAt[`${x},${y}`]) this.addInteract({ kind: 'locked', x: x * T + 8, y: (y + 1) * T + 2, r: 12, label: 'Ketuk Pintu' });
      }
    });
  }

  addBlock(x, y, w, h) {
    const zone = this.add.zone(x, y, w, h);
    this.physics.add.existing(zone, true);
    this.blockers.add(zone);
    return zone;
  }

  addInteract(obj) {
    this.interactables.push(obj);
    return obj;
  }

  removeInteract(obj) {
    this.interactables = this.interactables.filter((o) => o !== obj);
    if (this.target === obj) {
      this.target = null;
      this.bus.emit('hint', null);
    }
  }

  image(key, x, y, frame) {
    return this.add.image(x, y, key, frame).setOrigin(0.5, 1).setDepth(y);
  }

  // ------------------------------------------------------------------ objek
  buildObjects() {
    SPOTS.beds.forEach((b) => this.addInteract({ kind: 'sleep', x: cx1(b), y: bottom(b) + 2, r: 14, label: 'Tidur (akhiri hari & simpan)' }));

    const wb = SPOTS.workbench;
    this.image('workbench', cx2(wb), bottom(wb));
    this.addBlock(cx2(wb), bottom(wb) - 6, 28, 10);
    this.addInteract({ kind: 'workbench', x: cx2(wb), y: bottom(wb) - 6, r: 18, label: 'Buka Bengkel' });

    const cs = SPOTS.console;
    this.console = this.image(state.flags.proofGiven ? 'console_on' : 'console_off', cx1(cs), bottom(cs));
    this.addBlock(cx1(cs), bottom(cs) - 6, 20, 10);
    this.addInteract({ kind: 'console', x: cx1(cs), y: bottom(cs) - 6, r: 16, label: 'Konsol Perisai Bumi' });
    this.consoleLights = MODULES.map((m, i) => this.add.circle(cx1(cs) - 12 + i * 4, bottom(cs) - 26, 1.6, 0x2b2f3a).setDepth(bottom(cs) + 1));

    const tm = SPOTS.timeMachine;
    this.image('mesin_waktu', cx2(tm), bottom(tm)).setTint(0x8a8a9a);
    this.addBlock(cx2(tm), bottom(tm) - 6, 34, 12);
    this.addInteract({ kind: 'machine', x: cx2(tm), y: bottom(tm) - 8, r: 22, label: 'Lihat Mesin Waktu' });
    this.time.addEvent({ delay: 1600, loop: true, callback: () => !this.room && this.fx.burst('hit', cx2(tm) + Phaser.Math.Between(-10, 10), bottom(tm) - 20, 3) });

    const st = SPOTS.shieldTower;
    this.tower = this.image(state.flags.perisaiActive ? 'tower_on' : 'tower_off', cx1(st), bottom(st));
    this.addBlock(cx1(st), bottom(st) - 8, 36, 16);
    this.addInteract({ kind: 'tower', x: cx1(st), y: bottom(st) - 6, r: 22, label: 'Menara Perisai Bumi' });
    this.towerLights = MODULES.map((m, i) => this.add.circle(cx1(st) - 9 + i * 3, bottom(st) - 6, 1.3, 0x2b2f3a).setDepth(bottom(st) + 1));

    SPOTS.terminals.forEach((t) => {
      this.image('terminal', cx1(t), bottom(t));
      this.addBlock(cx1(t), bottom(t) - 4, 12, 8);
      this.addInteract({ kind: 'terminal', id: t.id, x: cx1(t), y: bottom(t) - 4, r: 16, label: t.id === 't3' ? 'Retas Terminal Pod Vorrath' : 'Retas Terminal Vorrath' });
    });
    const pd = SPOTS.pod;
    this.image('pod', cx1(pd), bottom(pd)).setDepth(bottom(pd) - 2);
    this.addBlock(cx1(pd), bottom(pd) - 8, 40, 14);

    const g = SPOTS.generator;
    this.image('generator_on', cx2(g), bottom(g));
    this.addBlock(cx2(g), bottom(g) - 8, 28, 14);
    this.addInteract({ kind: 'generator', x: cx2(g), y: bottom(g) - 8, r: 20, label: 'Generator Reaktor' });

    const lb = SPOTS.labTable;
    this.image('labtable', cx2(lb), bottom(lb));
    this.addBlock(cx2(lb), bottom(lb) - 5, 28, 10);
    this.addInteract({ kind: 'lab', x: cx2(lb), y: bottom(lb) - 6, r: 18, label: 'Meja Lab' });

    SPOTS.telescopes.forEach((t) => {
      this.image('telescope', cx2(t), bottom(t));
      this.addBlock(cx2(t), bottom(t) - 5, 20, 10);
      this.addInteract({ kind: 'telescope', id: t.id, x: cx2(t), y: bottom(t) - 6, r: 18, label: 'Lihat Teleskop' });
    });
    SPOTS.shelves.forEach((s) => {
      this.image('shelf', cx1(s), bottom(s));
      this.addBlock(cx1(s), bottom(s) - 4, 14, 8);
      this.addInteract({ kind: 'shelf', id: s.id, x: cx1(s), y: bottom(s) - 2, r: 14, label: 'Baca Arsip' });
    });

    const ga = SPOTS.garuda;
    this.garuda = this.image('garuda', cx1(ga) + 24, bottom(ga) + 8);
    this.garuda.setScale(1.3).setDepth(bottom(ga) + 8);
    this.refreshGaruda();
    this.addBlock(cx1(ga) + 24, bottom(ga) - 2, 64, 26);
    this.addInteract({ kind: 'garuda', x: cx1(ga) + 24, y: bottom(ga) + 12, r: 30, label: 'Pesawat Garuda-1' });

    // toko di dalam bangunan (konter) & lapak luar
    [['shopWeapon', 'weapon', 'Toko Senjata Opa Ucok'], ['shopCloth', 'cloth', 'Butik Tante Mirna'], ['shopFood', 'food', 'Pesan di Kafe Senja']].forEach(([spot, shop, label]) => {
      const p = SPOTS[spot];
      this.addInteract({ kind: 'shop', shop, x: cx2(p), y: bottom(p) - 4, r: 18, label });
    });
    [['stallPotion', 'stall_potion', 'potion', 'Apotek'], ['stallIce', 'stall_ice', 'ice', 'Es Krim Bu Yati'], ['stallFood', 'stall_food', 'stallFood', 'Jajanan']].forEach(([spot, img, shop, label]) => {
      const p = SPOTS[spot];
      this.image(img, cx2(p), bottom(p));
      this.addBlock(cx2(p), bottom(p) - 6, 34, 12);
      this.addInteract({ kind: 'shop', shop, x: cx2(p), y: bottom(p) - 4, r: 20, label });
    });
    const fw = SPOTS.ferris;
    const ferris = this.image('ferris', cx1(fw), bottom(fw));
    ferris.setDepth(bottom(fw));
    this.addBlock(cx1(fw), bottom(fw) - 8, 60, 14);
    SPOTS.arcades.forEach((a) => {
      const name = { space: 'Simulator Garuda', space2: 'Simulator Garuda: SULIT', reaction: 'Mesin Adu Refleks', rps: 'Robot Suit', guess: 'Tebak Angka', catch: 'Tangkap Bintang' }[a.id];
      this.addInteract({ kind: 'arcade', id: a.id, x: cx1(a), y: bottom(a) - 2, r: 12, label: `Main: ${name}` });
    });
    const nw = SPOTS.news;
    this.addInteract({ kind: 'news', x: cx1(nw), y: bottom(nw) - 4, r: 14, label: 'Baca Berita Hari Ini' });

    // riak air dekorasi (memancing di SEMUA air: menghadap tile air)
    SPOTS.ripples.forEach((p) => {
      const img = this.add.image(cx1(p), p.y * T + 8, 'ripple').setDepth(1).setAlpha(0.8);
      this.tweens.add({ targets: img, scale: 1.3, alpha: 0.2, duration: 1200 + Math.random() * 600, yoyo: true, repeat: -1 });
    });
    this.fishTarget = { kind: 'fish', x: 0, y: 0, r: 999, label: 'Memancing' };
    SPOTS.machines.forEach((p) => {
      const mc = this.image('machine', cx2(p), bottom(p));
      this.tweens.add({ targets: mc, scaleY: 1.04, duration: 300, yoyo: true, repeat: -1 });
      this.addBlock(cx2(p), bottom(p) - 8, 28, 14);
    });
    SPOTS.umbrellas.forEach((p) => {
      this.image('umbrella', cx2(p), bottom(p));
      this.addBlock(cx2(p), bottom(p) - 3, 6, 6);
    });
    SPOTS.eggs.forEach((e) => {
      this.image(e.key, cx1(e), bottom(e));
      this.addInteract({ kind: 'egg', id: e.id, x: cx1(e), y: bottom(e) - 6, r: 14, label: 'Periksa benda aneh' });
    });
    this.gates = {};
    SPOTS.gates.forEach((gt) => {
      if (state.gates[gt.id]) return;
      const x = (gt.x + 1) * T;
      const y = (gt.y + 1) * T;
      const img = this.add.image(x, y, gt.img).setDepth(y + 16);
      if (gt.id === 'energi') this.tweens.add({ targets: img, alpha: 0.6, duration: 300, yoyo: true, repeat: -1 });
      const block = this.addBlock(x, y, 32, 32);
      const label = { pos: 'Pos Militer (jalan ditutup)', energi: 'Gerbang Energi', hutan: 'Pohon Tumbang', es: 'Bongkahan Es', bandara: 'Gerbang Bandara' }[gt.id];
      this.gates[gt.id] = this.addInteract({ kind: 'gate', id: gt.id, x, y: y + 4, r: 24, label, img, block });
    });
    this.refreshModules();
  }

  openGate(id) {
    const gt = this.gates[id];
    state.gates[id] = true;
    if (gt) {
      this.fx.burst('spark', gt.x, gt.y, 20);
      gt.img.destroy();
      gt.block.destroy();
      this.removeInteract(gt);
      delete this.gates[id];
    }
    assignDailyQuests();
    saveGame();
  }

  refreshModules() {
    MODULES.forEach((m, i) => {
      const on = state.modules[m.id];
      this.consoleLights[i].setFillStyle(on ? m.color : 0x2b2f3a);
      this.towerLights[i].setFillStyle(on ? m.color : 0x2b2f3a);
    });
    this.console.setTexture(state.flags.proofGiven ? 'console_on' : 'console_off');
    this.tower.setTexture(state.flags.perisaiActive ? 'tower_on' : 'tower_off');
    if (state.flags.perisaiActive && !this.towerGlow) this.towerGlow = this.tweens.add({ targets: this.tower, alpha: 0.75, duration: 700, yoyo: true, repeat: -1 });
  }

  refreshGaruda() {
    if (state.flags.garudaBuilt) this.garuda.clearTint().setAlpha(1);
    else this.garuda.setTint(0x4a4f62).setAlpha(0.75);
  }

  // ------------------------------------------------------------------ pemain
  buildPlayer() {
    if (!isUnlocked(state.active)) state.active = 'giri';
    let st = SPOTS.playerStart;
    const p = state.pos;
    if (p && MAP[p.y] && MAP[p.y][p.x] && !SOLID_CHARS.includes(MAP[p.y][p.x]) && MAP[p.y][p.x] !== '5') st = p;
    this.player = this.physics.add.sprite(cx1(st), bottom(st), textureFor(state.active), 0).setOrigin(0.5, 0.94);
    this.player.body.setSize(12, 8).setOffset(10, 22);
    this.player.setCollideWorldBounds(true);
    this.flyIdx = new Set([...FLY_OVER_CHARS].map((c) => TILE_INDEX[c]));
    this.physics.add.collider(this.player, this.layer, null, (pl, tile) => !(state.flying && this.flyIdx.has(tile.index)));
    this.physics.add.collider(this.player, this.blockers);
    this.wingSpr = this.add.image(0, 0, 'wings').setVisible(false);
    this.wingGlow = this.add.image(0, 0, 'fx_soft').setTint(0xffe08a).setBlendMode('ADD').setAlpha(0.7).setVisible(false);
    this.shadow = this.add.ellipse(0, 0, 14, 5, 0x000000, 0.3).setVisible(false).setDepth(1);
    if (!state.secret.wings) state.flying = false;
    this.weaponFx = this.add.image(0, 0, 'items', 32).setDepth(10005).setVisible(false);
    this.room = roomAt(st.x, st.y);
  }

  makePerson(id, tile, frame = 0) {
    const spr = this.physics.add.sprite(cx1(tile), bottom(tile), id, frame).setOrigin(0.5, 0.94);
    spr.body.setSize(12, 8).setOffset(10, 22);
    spr.setImmovable(true);
    spr.body.pushable = false;
    spr.setDepth(spr.y);
    this.physics.add.collider(this.player, spr);
    return spr;
  }

  buildNPCs() {
    this.npcs = [];
    SPOTS.villagers.forEach((v) => {
      if (!VILLAGERS[v.id]) return;
      const spr = this.makePerson(v.id, v);
      spr.npcId = v.id;
      spr.route = v.route;
      spr.leg = 0;
      spr.pauseUntil = 0;
      if (['dimas', 'putri', 'bima'].includes(v.id)) spr.setScale(0.85);
      spr.icon = this.add.text(spr.x, spr.y - 34, '', { fontFamily: 'monospace', fontStyle: 'bold', fontSize: '10px', color: '#ffd166', stroke: '#1b1624', strokeThickness: 3, resolution: 4 }).setOrigin(0.5, 1).setDepth(9999);
      this.npcs.push(spr);
      spr.it = this.addInteract({ kind: 'npc', id: v.id, x: spr.x, y: spr.y - 6, r: 16, label: `Bicara dengan ${getChar(v.id).name}`, spr });
      this.time.delayedCall(Math.random() * 1500, () => this.npcArrive(spr));
    });
    this.refreshScientists();
  }

  // Dr. Laras & Prof. Hadi menghilang saat diculik
  refreshScientists() {
    const gone = state.flags.scientistsTaken && !state.flags.scientistsRescued;
    this.npcs.forEach((n) => {
      if (n.npcId !== 'ilmuwan1' && n.npcId !== 'ilmuwan2') return;
      n.setVisible(!gone);
      n.body.enable = !gone;
      n.it.disabled = gone;
      n.icon.setVisible(!gone);
    });
  }

  updateNpcIcons() {
    this.npcs.forEach((n) => {
      const q = questOf(n.npcId);
      let icon = '';
      if (q && !q.done) {
        if (!q.accepted) icon = '!';
        else if (this.questReady(n.npcId)) icon = '✔';
        else icon = '…';
      }
      const deliverHere = Object.values(state.quests).some((sq) => sq && QUESTS[sq.id] && sq.accepted && !sq.done && QUESTS[sq.id].type === 'deliver' && QUESTS[sq.id].to === n.npcId);
      if (deliverHere) icon = '✉';
      if (n.npcId === 'walikota' && state.inv.rekaman > 0 && !state.flags.proofGiven) icon = '★';
      n.icon.setText(icon).setColor(icon === '✔' || icon === '✉' || icon === '★' ? '#3fd47a' : '#ffd166');
    });
  }

  // NPC sampai di titik aktivitas: lakukan aktivitas, lalu jalan ke titik berikutnya
  npcArrive(spr) {
    if (!spr.active) return;
    spr.anims.stop();
    spr.setFrame(DIR_FRAME.down);
    const wp = spr.route[spr.leg];
    this.npcEmote(spr, wp.act, wp.wait);
    this.time.delayedCall(wp.wait, () => {
      if (!spr.active) return;
      if (spr.route.length < 2) return this.npcArrive(spr);
      spr.leg = (spr.leg + 1) % spr.route.length;
      this.npcWalk(spr, spr.route[spr.leg].path, 1);
    });
  }

  npcWalk(spr, path, i) {
    if (!spr.active) return;
    if (this.time.now < spr.pauseUntil || this.busy) {
      this.time.delayedCall(400, () => this.npcWalk(spr, path, i));
      return;
    }
    if (i >= path.length) return this.npcArrive(spr);
    const tx = path[i][0] * T + 8;
    const ty = (path[i][1] + 1) * T;
    const dx = tx - spr.x;
    const dy = ty - spr.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return this.npcWalk(spr, path, i + 1);
    const dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
    spr.anims.play(`${spr.npcId}_walk_${dir}`, true);
    spr.moveTween = this.tweens.add({
      targets: spr,
      x: tx,
      y: ty,
      duration: (dist / 30) * 1000,
      onComplete: () => {
        spr.moveTween = null;
        this.npcWalk(spr, path, i + 1);
      },
    });
  }

  npcEmote(spr, act, wait) {
    const e = EMOTE[act];
    if (!e) return;
    const times = Math.max(1, Math.floor(wait / 1400));
    for (let k = 0; k < times; k++) {
      this.time.delayedCall(k * 1400 + 200, () => {
        if (!spr.active || !spr.visible || spr.moveTween) return;
        const t = this.add.text(spr.x + 6, spr.y - 30, e[0], { fontFamily: 'monospace', fontStyle: 'bold', fontSize: '8px', color: e[1], resolution: 4 }).setDepth(9999);
        this.tweens.add({ targets: t, y: t.y - 10, alpha: 0, duration: 1100, onComplete: () => t.destroy() });
        if (act === 'play' || act === 'lift' || act === 'beep') this.tweens.add({ targets: spr, y: spr.y - 3, duration: 120, yoyo: true });
        if (act === 'patrol') spr.setFrame(DIR_FRAME[k % 2 ? 'left' : 'right']);
      });
    }
  }

  buildRecruits() {
    this.recruits = {};
    Object.entries(SPOTS.recruits).forEach(([id, tile]) => {
      if (isUnlocked(id)) return;
      const spr = this.makePerson(id, tile, 0);
      const label = { bayu: 'Bicara dengan Bayu', nadiya: 'Bicara dengan gadis peretas', fiony: 'Bantu gadis di reaktor', natanael: 'Tolong orang yang menahan kontainer', erine: 'Bicara dengan dokter muda' }[id];
      const it = this.addInteract({ kind: 'recruit', id, x: spr.x, y: spr.y - 6, r: 16, label, spr });
      const rec = { spr, it };
      if (id === 'natanael') {
        rec.debris = this.add.image(spr.x, spr.y + 2, 'debris').setOrigin(0.5, 1).setDepth(spr.y + 2).setTint(0x6a8ab0);
        this.time.addEvent({ delay: 2600, loop: true, callback: () => !isUnlocked('natanael') && !this.room && this.floatText(spr.x, spr.y - 32, 'Tolong!', '#ff8a8a') });
      }
      this.recruits[id] = rec;
    });
  }

  // ------------------------------------------------------------------ alien
  buildAliens() {
    this.aliens = this.physics.add.group();
    this.physics.add.collider(this.aliens, this.layer, null, (a) => !a.def.fly);
    this.physics.add.collider(this.aliens, this.blockers);
    this.physics.add.overlap(this.player, this.aliens, (p, a) => this.hurtPlayer(a.def.dmg, a));
    this.projectiles = this.physics.add.group();
    this.enemyShots = this.physics.add.group();
    this.physics.add.overlap(this.projectiles, this.aliens, (pr, a) => {
      if (!pr.active || !a.active || pr.hitSet.has(a)) return;
      pr.hitSet.add(a);
      this.hitAlien(a, pr.dmg, pr.body.velocity.x, pr.body.velocity.y, pr.el === 'wind' ? 3 : 1, pr.el);
      if (pr.el === 'thunder' || pr.el === 'plasma') this.chainLightning(a, pr.dmg, [a]);
      if (!pr.pierce) pr.destroy();
    });
    this.physics.add.collider(this.projectiles, this.layer, (pr) => pr.destroy());
    this.physics.add.overlap(this.player, this.enemyShots, (p, s) => {
      if (!s.active) return;
      s.destroy();
      this.hurtPlayer(s.dmg, s);
    });
    this.physics.add.collider(this.enemyShots, this.layer, (s) => s.destroy());
    this.spawnAliens();
  }

  spawnAliens() {
    this.aliens.clear(true, true);
    ALIEN_SPAWN.forEach((sp) => {
      const z = ZONES[sp.zone];
      const cells = [];
      for (let y = z.y0; y <= z.y1; y++) for (let x = z.x0; x <= z.x1; x++) if (z.tiles.includes(MAP[y][x])) cells.push({ x, y });
      Phaser.Utils.Array.Shuffle(cells)
        .slice(0, sp.n)
        .forEach((c) => {
          const type = Phaser.Utils.Array.GetRandom(sp.types);
          const def = ALIEN_TYPES[type];
          const a = this.aliens.create(c.x * T + 8, c.y * T + 8, def.key, 0);
          a.def = def;
          a.hp = def.hp;
          a.home = { x: a.x, y: a.y };
          a.body.setSize(16, 14).setOffset(8, 14);
          a.play(`${def.key}_move`);
          a.nextWander = 0;
          a.stunUntil = 0;
          a.nextShot = 0;
        });
    });
  }

  updateAliens(time) {
    const p = this.player;
    this.aliens.children.iterate((a) => {
      if (!a || !a.active) return;
      a.setDepth(a.y + 4);
      // efek status
      const frozen = time < (a.freezeUntil || 0);
      const burning = time < (a.burnUntil || 0);
      const poisoned = time < (a.poisonUntil || 0);
      const slowed = time < (a.slowUntil || 0);
      if ((burning || poisoned) && time > (a.nextDot || 0)) {
        a.nextDot = time + 600;
        this.fx.burst(burning ? 'fire' : 'poison', a.x, a.y - 4, 4);
        this.hitAlien(a, 1, 0, 0, 0, null, true);
        if (!a.active) return;
      }
      const tint = frozen ? STATUS_TINT.freeze : burning ? STATUS_TINT.burn : poisoned ? STATUS_TINT.poison : slowed ? STATUS_TINT.slow : null;
      if (a.flashUntil && time < a.flashUntil) a.setTint(0xff6060);
      else if (tint) a.setTint(tint);
      else a.clearTint();
      if (frozen) {
        a.setVelocity(0, 0);
        a.anims.pause();
        return;
      }
      if (a.anims.isPaused) a.anims.resume();
      if (time < a.stunUntil) return;
      if (this.room) {
        a.setVelocity(0, 0);
        return;
      }
      const dP = Phaser.Math.Distance.Between(a.x, a.y, p.x, p.y);
      const dHome = Phaser.Math.Distance.Between(a.home.x, a.home.y, p.x, p.y);
      const sp = a.def.speed * (slowed ? 0.45 : 1);
      if (dP < 120 && dHome < 260 && !this.sleeping) {
        this.chaseUntil = time + 3000;
        const ang = Phaser.Math.Angle.Between(a.x, a.y, p.x, p.y - 6);
        if (a.def.shoots) {
          const away = dP < 70 ? -1 : dP > 105 ? 1 : 0;
          a.setVelocity(Math.cos(ang) * sp * away, Math.sin(ang) * sp * away);
          if (time > a.nextShot && !this.busy) {
            a.nextShot = time + 1700;
            this.alienShoot(a, ang);
          }
        } else a.setVelocity(Math.cos(ang) * sp, Math.sin(ang) * sp);
      } else if (time > a.nextWander) {
        a.nextWander = time + 1500 + Math.random() * 1500;
        const back = Phaser.Math.Distance.Between(a.x, a.y, a.home.x, a.home.y) > 60;
        const ang = back ? Phaser.Math.Angle.Between(a.x, a.y, a.home.x, a.home.y) : Math.random() * Math.PI * 2;
        const v = Math.random() < 0.3 && !back ? 0 : sp * 0.4;
        a.setVelocity(Math.cos(ang) * v, Math.sin(ang) * v);
      }
      a.setFlipX(a.body.velocity.x < 0);
    });
    // genangan api melukai alien
    if (this.flames.length) {
      this.flames = this.flames.filter((f) => f.until > time);
      this.flames.forEach((f) => {
        if (time < f.next) return;
        f.next = time + 450;
        this.aliens.getChildren().slice().forEach((a) => {
          if (Phaser.Math.Distance.Between(f.x, f.y, a.x, a.y) < 16) {
            a.burnUntil = Math.max(a.burnUntil || 0, time + 1500);
            this.hitAlien(a, 1, 0, 0, 0, null, true);
          }
        });
      });
    }
  }

  alienShoot(a, ang) {
    const s = this.enemyShots.create(a.x, a.y - 6, 'proj_alien');
    s.dmg = a.def.dmg;
    s.setDepth(10004);
    s.body.setAllowGravity(false);
    s.setVelocity(Math.cos(ang) * 115, Math.sin(ang) * 115);
    audio.sfx('laser', 0.25);
    this.time.delayedCall(1800, () => s.active && s.destroy());
  }

  hurtPlayer(dmg, src) {
    if (this.time.now < this.invulnUntil || this.sleeping || this.busy || !src.active || this.room) return;
    this.invulnUntil = this.time.now + 1000;
    state.hp = Math.max(0, state.hp - dmg);
    audio.sfx('hurt');
    this.cameras.main.shake(150, 0.006);
    const ang = Phaser.Math.Angle.Between(src.x, src.y, this.player.x, this.player.y);
    this.player.body.reset(this.player.x + Math.cos(ang) * 8, this.player.y + Math.sin(ang) * 8);
    this.floatText(this.player.x, this.player.y - 34, `-${dmg}`, '#ff5d5d');
    this.tweens.add({ targets: this.player, alpha: 0.3, duration: 100, yoyo: true, repeat: 4, onComplete: () => this.player.setAlpha(1) });
    if (src.def) {
      src.stunUntil = this.time.now + 500;
      src.setVelocity(-Math.cos(ang) * 60, -Math.sin(ang) * 60);
    }
    if (state.hp <= 0) this.faint();
  }

  // terapkan efek elemen ke alien
  applyElement(a, el) {
    const now = this.time.now;
    if (!el || !a.active) return;
    if (el === 'fire') a.burnUntil = now + 3000;
    if (el === 'water') a.slowUntil = now + 2600;
    if (el === 'ice') a.freezeUntil = now + 1800;
    if (el === 'poison') a.poisonUntil = now + 4000;
    if (el === 'earth') a.stunUntil = now + 2000;
    if (el === 'thunder') a.stunUntil = Math.max(a.stunUntil, now + 400);
    if (el === 'plasma') {
      a.burnUntil = now + 2500;
      a.slowUntil = now + 2500;
      a.freezeUntil = now + 700;
    }
    if (a.nextDot === undefined || a.nextDot < now) a.nextDot = now + 600;
  }

  hitAlien(a, dmg, vx = 0, vy = 0, knock = 1, el = null, silent = false) {
    if (!a.active) return;
    const real = Math.max(1, dmg - (a.def.armor || 0));
    a.hp -= real;
    if (!silent) {
      audio.sfx('hit', 0.6);
      a.flashUntil = this.time.now + 110;
      this.fx.burst(el && ELEMENTS[el] ? el : 'hit', a.x, a.y - 4, el ? 10 : 6);
      const len = Math.hypot(vx, vy) || 1;
      if (knock) a.setVelocity((vx / len) * 140 * knock, (vy / len) * 140 * knock);
      a.stunUntil = Math.max(a.stunUntil, this.time.now + 300);
    }
    this.applyElement(a, el);
    if (a.hp <= 0) this.killAlien(a);
  }

  killAlien(a) {
    audio.sfx('alien_die');
    const koin = Phaser.Math.Between(a.def.koin[0], a.def.koin[1]);
    state.koin += koin;
    state.kills += 1;
    let extra = '';
    const r = Math.random();
    if (r < (a.def.core || 0.06)) {
      state.inv.intiVorrath += 1;
      extra = ' +1 Inti Vorrath';
    } else if (r < 0.2) {
      state.inv.chip += 1;
      extra = ' +1 Chip';
    } else if (r < 0.26) {
      state.inv.dataVorrath += 1;
      extra = ' +1 Data Vorrath';
    }
    this.floatText(a.x, a.y - 20, `+${koin} Koin${extra}`, '#ffd166');
    this.fx.burst('alien', a.x, a.y, 16);
    a.destroy();
  }

  attack() {
    if (this.busy || this.sleeping || controls.blocked || this.time.now < this.nextAttack) return;
    const w = currentWeapon();
    const el = w.el;
    const color = el ? ELEMENTS[el].color : 0xffffff;
    this.nextAttack = this.time.now + w.cd;
    const dir = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] }[this.facing];
    const px = this.player.x;
    const py = this.player.y - 12;
    const base = Math.atan2(dir[1], dir[0]);
    if (el) audio.sfx(ELEMENTS[el].sfx, 0.45);
    if (w.type === 'ranged') {
      audio.sfx('laser', 0.5);
      const angles = w.triple ? [base - 0.22, base, base + 0.22] : [base];
      angles.forEach((ang) => this.shoot(px, py, ang, w));
      return;
    }
    audio.sfx('swing', 0.7);
    const spin = !!w.spin;
    const fx = this.weaponFx.setTexture('items', w.frame).setVisible(true);
    const arc = { a: spin ? base : base - 1 };
    this.tweens.add({
      targets: arc,
      a: spin ? base + Math.PI * 2 : base + 1,
      duration: spin ? 300 : 160,
      onUpdate: () => {
        const r = spin ? w.range * 0.7 : 16;
        fx.setPosition(px + Math.cos(arc.a) * r, py + Math.sin(arc.a) * r);
        fx.setRotation(arc.a + Math.PI / 4);
      },
      onComplete: () => fx.setVisible(false),
    });
    if (spin) this.fx.ring(px, py, w.range, color, 320, 3);
    else if (el) this.fx.slash(px, py, base, w.range * 0.75, color, !!w.wide);
    const hx = spin ? px : px + dir[0] * w.range * 0.7;
    const hy = spin ? py : py + dir[1] * w.range * 0.7;
    const reach = spin ? w.range : w.range * (w.wide ? 1.1 : 0.8);
    const hit = [];
    this.aliens.getChildren().slice().forEach((a) => {
      if (Phaser.Math.Distance.Between(hx, hy, a.x, a.y) > reach) return;
      hit.push(a);
      this.hitAlien(a, w.dmg, spin ? a.x - px : dir[0], spin ? a.y - py : dir[1], el === 'wind' ? 3 : 1, el);
    });
    if (el === 'earth') {
      this.fx.quake(hx, hy + 8, 44);
      this.cameras.main.shake(180, 0.005);
      this.aliens.getChildren().slice().forEach((a) => {
        if (!hit.includes(a) && Phaser.Math.Distance.Between(hx, hy, a.x, a.y) < 44) this.hitAlien(a, 1, a.x - hx, a.y - hy, 1, 'earth');
      });
    }
    if (el === 'fire') {
      this.fx.flame(hx, hy + 8);
      this.flames.push({ x: hx, y: hy + 4, until: this.time.now + 1800, next: 0 });
    }
    if ((el === 'thunder' || el === 'plasma') && hit.length) this.chainLightning(hit[0], w.dmg, hit);
    if (w.wave) this.shoot(px, py, base, { ...w, proj: el === 'water' ? 'proj_water' : 'proj_plasma', dmg: Math.max(1, w.dmg - 1), pierce: true, wave: true });
  }

  shoot(px, py, ang, w) {
    const pr = this.projectiles.create(px + Math.cos(ang) * 10, py + Math.sin(ang) * 10, w.proj || 'proj_yellow');
    pr.dmg = w.dmg;
    pr.el = w.el;
    pr.pierce = !!w.pierce;
    pr.hitSet = new Set();
    pr.setDepth(10004);
    pr.body.setAllowGravity(false);
    const speed = w.wave ? 200 : 240;
    pr.setVelocity(Math.cos(ang) * speed, Math.sin(ang) * speed);
    pr.setRotation(ang);
    if (w.wave) {
      pr.setScale(1.6, 2.4);
      this.tweens.add({ targets: pr, scaleY: 3, alpha: 0.6, duration: 450 });
    }
    if (w.el) {
      const trail = this.time.addEvent({ delay: 60, repeat: 10, callback: () => pr.active && this.fx.burst(w.el, pr.x, pr.y, 2) });
      pr.once('destroy', () => trail.remove());
    }
    this.time.delayedCall(w.wave ? 520 : w.pierce ? 800 : 650, () => pr.active && pr.destroy());
  }

  chainLightning(from, dmg, already) {
    let src = from;
    const used = new Set(already);
    for (let k = 0; k < 3; k++) {
      const next = this.aliens
        .getChildren()
        .filter((a) => a.active && !used.has(a) && Phaser.Math.Distance.Between(src.x, src.y, a.x, a.y) < 90)
        .sort((a, b) => Phaser.Math.Distance.Between(src.x, src.y, a.x, a.y) - Phaser.Math.Distance.Between(src.x, src.y, b.x, b.y))[0];
      if (!next) break;
      this.fx.lightning(src.x, src.y - 6, next.x, next.y - 6);
      used.add(next);
      const sx = src.x;
      const sy = src.y;
      src = next;
      this.hitAlien(next, dmg, next.x - sx, next.y - sy, 0.5, 'thunder');
    }
    audio.sfx('zap', 0.5);
  }

  faint() {
    if (this.sleeping) return;
    this.sleeping = true;
    const lost = Math.floor(state.koin * 0.1);
    state.koin -= lost;
    const cam = this.cameras.main;
    cam.fadeOut(700, 60, 0, 0);
    cam.once('camerafadeoutcomplete', () => {
      state.hp = Math.ceil(state.maxHp / 2);
      state.minutes = Math.min(state.minutes + 120, 23 * 60 + 40);
      this.placeAt(ROOMS.markas.spawn, 'up');
      this.aliens.getChildren().forEach((a) => a.setPosition(a.home.x, a.home.y));
      cam.fadeIn(700);
      this.sleeping = false;
      this.bus.emit('dialog', [
        isUnlocked('erine')
          ? { who: 'erine', text: 'Kamu pingsan diserang alien! Aku sudah merawatmu di markas. Jangan memaksakan diri, ya.' }
          : { who: 'hana', text: 'Giri! Kamu pingsan! Untung warga membantu membawamu ke markas.' },
        { who: state.active, text: `(Kamu pingsan dan dibawa ke Markas. ${lost} koin hilang. Beli senjata elemen di Toko Opa Ucok!)` },
      ]);
    });
  }

  // pindahkan pemain ke tile tertentu (bisa ke dalam/luar ruangan)
  placeAt(tile, facing = 'down') {
    this.player.body.reset(cx1(tile), bottom(tile));
    this.facing = facing;
    const room = roomAt(tile.x, tile.y);
    if (room !== this.room) {
      this.room = room;
      this.applyBounds();
      this.bus.emit('areaChanged', room);
    }
    this.cameras.main.centerOn(this.player.x, this.player.y);
  }

  warp(tile, facing, after) {
    if (this.warping) return;
    this.warping = true;
    this.player.setVelocity(0, 0);
    audio.sfx('door');
    const cam = this.cameras.main;
    cam.fadeOut(180, 0, 0, 0);
    cam.once('camerafadeoutcomplete', () => {
      this.placeAt(tile, facing);
      this.updateMusic();
      after?.();
      cam.fadeIn(220);
      this.warpCooldown = this.time.now + 500;
      this.warping = false;
    });
  }

  enterRoom(rid) {
    const r = ROOMS[rid];
    this.warp(r.spawn, 'up', () => {
      if (!state.roomsVisited.includes(rid)) {
        state.roomsVisited.push(rid);
        this.bus.emit('toast', `Masuk: ${r.name} (tempat baru! ${state.roomsVisited.length}/${Object.keys(ROOMS).length})`);
      } else this.bus.emit('toast', r.name);
    });
  }

  exitRoom() {
    const r = ROOMS[this.room];
    this.warp({ x: r.door.x, y: r.door.y + 1 }, 'down');
  }

  // ------------------------------------------------------------------ barang harian
  spawnDaily() {
    this.pickups.forEach((p) => p.img.destroy());
    this.interactables = this.interactables.filter((i) => !['scrap', 'herb', 'tree'].includes(i.kind));
    this.pickups = [];
    const cells = (zone) => {
      const out = [];
      for (let y = zone.y0; y <= zone.y1; y++) for (let x = zone.x0; x <= zone.x1; x++) if (zone.tiles.includes(MAP[y][x])) out.push({ x, y });
      return Phaser.Utils.Array.Shuffle(out);
    };
    const pickType = (zone) => {
      const r = Math.random();
      if (zone === 'village' || zone === 'park') return r < 0.4 ? 'kain' : r < 0.7 ? 'kabel' : 'besi';
      return r < 0.38 ? 'besi' : r < 0.72 ? 'kabel' : r < 0.9 ? 'chip' : 'kain';
    };
    const place = (kind, type, p) => {
      const x = p.x * T + 8;
      const y = p.y * T + 10;
      const img = this.add.image(x, y, 'items', ITEMS[type].frame).setDepth(y);
      this.tweens.add({ targets: img, y: y - 2, duration: 700 + Math.random() * 300, yoyo: true, repeat: -1 });
      const obj = { kind, type, x, y, r: 12, label: `Pungut ${ITEMS[type].name}`, img };
      this.pickups.push(obj);
      this.interactables.push(obj);
    };
    SCRAP.forEach(([zone, n]) => cells(ZONES[zone]).slice(0, n).forEach((p) => place('scrap', pickType(zone), p)));
    SPECIAL.forEach(([zone, type, n]) => cells(ZONES[zone]).slice(0, n).forEach((p) => place('scrap', type, p)));
    const forest = cells(ZONES.forest);
    forest.slice(0, 10).forEach((p) => place('herb', 'herbal', p));
    forest.slice(10, 15).forEach((p) => place('herb', 'kopi', p));

    // pohon untuk ditebang
    SPOTS.trees.forEach((p, i) => {
      const cut = state.daily.trees[i] === state.day;
      const img = this.add.image(cx1(p), bottom(p), cut ? 'stump' : 'tree_chop').setOrigin(0.5, 1).setDepth(bottom(p));
      const obj = { kind: 'tree', id: i, x: cx1(p), y: bottom(p) - 4, r: 14, label: 'Tebang Pohon', img, disabled: cut };
      this.pickups.push(obj);
      this.interactables.push(obj);
    });

    this.titanium?.forEach((t) => {
      t.img.destroy();
      this.removeInteract(t.it);
    });
    this.titanium = SPOTS.titanium
      .filter((t) => state.daily.titanium[t.id] !== state.day)
      .map((t) => {
        const img = this.image('titanium', cx1(t), bottom(t));
        const it = this.addInteract({ kind: 'titanium', id: t.id, x: cx1(t), y: bottom(t) - 6, r: 16, label: 'Angkat Titanium', img });
        return { img, it };
      });
    this.refreshFinds();
    this.refreshDate();
  }

  // barang hilang untuk misi "cari"
  refreshFinds() {
    (this.finds || []).forEach((f) => {
      f.img.destroy();
      this.removeInteract(f);
    });
    this.finds = [];
    Object.entries(state.quests).forEach(([npc, q]) => {
      const def = q && QUESTS[q.id];
      if (!def || def.type !== 'find' || !q.accepted || q.done || q.found) return;
      const p = findSpot(q);
      const img = this.add.image(cx1(p), p.y * T + 8, 'items', FRAME[def.item]).setDepth(p.y * T + 8);
      this.tweens.add({ targets: img, y: img.y - 3, duration: 500, yoyo: true, repeat: -1 });
      const f = this.addInteract({ kind: 'find', npc, x: cx1(p), y: p.y * T + 8, r: 14, label: `Ambil ${CARRY_NAMES[def.item]}`, img });
      this.finds.push(f);
    });
  }

  // kencan berikutnya yang bisa dicapai (gerbang terbuka & syarat terpenuhi)
  nextDateType() {
    for (let k = 0; k < DATE_ORDER.length; k++) {
      const type = DATE_ORDER[(state.date.next + k) % DATE_ORDER.length];
      const def = DATES[type];
      const p = SPOTS.dates[type];
      if (def.needGaruda && !state.flags.garudaBuilt) continue;
      if (!reqOpen(areaReq(p.x, p.y))) continue;
      return type;
    }
    return 'kafe';
  }

  refreshDate() {
    if (this.dateMark) {
      this.dateMark.img.destroy();
      this.removeInteract(this.dateMark);
      this.dateMark = null;
    }
    if (state.date.lastDay === state.day) return;
    const type = this.nextDateType();
    const p = SPOTS.dates[type];
    const img = this.add.image(cx1(p), p.y * T + 6, 'items', FRAME.heart).setDepth(9998);
    this.tweens.add({ targets: img, y: img.y - 4, scale: 1.15, duration: 600, yoyo: true, repeat: -1 });
    this.dateMark = this.addInteract({ kind: 'date', type, x: cx1(p), y: p.y * T + 8, r: 16, label: `Kencan: ${DATES[type].title}`, img });
  }

  // ------------------------------------------------------------------ loop utama
  update(time, delta) {
    this.tickClock(delta);
    let vx = 0;
    let vy = 0;
    const free = !controls.blocked && !this.sleeping && !this.busy && !this.warping;
    if (free) {
      const k = this.keys;
      if (k.LEFT.isDown || k.A.isDown) vx -= 1;
      if (k.RIGHT.isDown || k.D.isDown) vx += 1;
      if (k.UP.isDown || k.W.isDown) vy -= 1;
      if (k.DOWN.isDown || k.S.isDown) vy += 1;
      if (vx === 0 && vy === 0) {
        vx = controls.x;
        vy = controls.y;
      }
    }
    const len = Math.hypot(vx, vy);
    if (len > 1) {
      vx /= len;
      vy /= len;
    }
    const sp = state.flying ? SPEED * 1.7 : SPEED;
    this.player.setVelocity(vx * sp, vy * sp);
    if (state.flying) {
      const flap = 0.75 + Math.abs(Math.sin(time / (len > 0.15 ? 90 : 220))) * 0.35;
      this.wingSpr.setVisible(true).setPosition(this.player.x, this.player.y - 22).setScale(1.35, flap * 1.3).setDepth(this.player.y - 1);
      this.wingGlow.setVisible(true).setPosition(this.player.x, this.player.y - 22).setScale(3.2, 2.2).setDepth(this.player.y - 2);
      this.shadow.setVisible(true).setPosition(this.player.x, this.player.y + 1);
      if (time > (this.nextSparkle || 0)) {
        this.nextSparkle = time + 260;
        this.fx.burst('spark', this.player.x + Phaser.Math.Between(-14, 14), this.player.y - 16, 1);
      }
    } else {
      this.wingSpr.setVisible(false);
      this.wingGlow.setVisible(false);
      this.shadow.setVisible(false);
    }
    const tex = textureFor(state.active);
    if (len > 0.15) {
      this.facing = Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? 'left' : 'right') : vy < 0 ? 'up' : 'down';
      this.player.anims.play(`${tex}_walk_${this.facing}`, true);
    } else {
      this.player.anims.stop();
      this.player.setFrame(DIR_FRAME[this.facing]);
    }
    this.player.setDepth(this.player.y);
    this.npcs.forEach((n) => {
      n.setDepth(n.y);
      n.it.x = n.x;
      n.it.y = n.y - 6;
      n.icon.setPosition(n.x, n.y - 32);
    });
    this.updateAliens(time);
    this.updateTarget();
    if (free && time > this.warpCooldown) this.checkWarp(vy);
  }

  // keluar ruangan saat menginjak keset, masuk saat mendorong pintu
  checkWarp(vy) {
    const tx = Math.floor(this.player.x / T);
    const ty = Math.floor((this.player.y - 2) / T);
    if (this.room && MAP[ty]?.[tx] === '5') return this.exitRoom();
    if (!this.room && vy < -0.3) {
      // mendorong pintu: badan pemain menempel di tepi bawah tile pintu
      const d = this.doorAt[`${tx},${ty - 1}`];
      if (d && this.player.y - 8 <= ty * T + 2) this.enterRoom(d.room);
    }
  }

  tickClock(delta) {
    if (controls.blocked || this.sleeping || this.busy) return;
    this.clockAcc += delta;
    while (this.clockAcc >= TICK_MS) {
      this.clockAcc -= TICK_MS;
      state.minutes += MINUTES_PER_TICK;
      state.hp = Math.min(state.maxHp, state.hp + 2);
      if (state.minutes >= 24 * 60) {
        this.passOut();
        break;
      }
    }
  }

  updateTarget() {
    const off = { down: [0, 10], up: [0, -14], left: [-12, -4], right: [12, -4] }[this.facing];
    const fx = this.player.x + off[0];
    const fy = this.player.y - 4 + off[1];
    let best = null;
    let bestD = Infinity;
    for (const it of this.interactables) {
      if (it.disabled) continue;
      if (Math.abs(it.x - fx) > 60 || Math.abs(it.y - fy) > 60) continue;
      const raw = Phaser.Math.Distance.Between(fx, fy, it.x, it.y);
      const d = it.kind === 'date' ? raw - 14 : it.kind === 'npc' || it.kind === 'recruit' ? raw - 4 : raw;
      if (raw < it.r + 6 && d < bestD) {
        best = it;
        bestD = d;
      }
    }
    if (!best && !this.room) {
      // memancing: hanya jika tepat menghadap tile air
      const tx = Math.floor((this.player.x + off[0] * 1.2) / T);
      const ty = Math.floor((this.player.y - 4 + off[1] * 1.2) / T);
      if ('~o'.includes(MAP[ty]?.[tx] || 'X')) {
        this.fishTarget.x = tx * T + 8;
        this.fishTarget.y = ty * T + 8;
        best = this.fishTarget;
      }
    }
    if (best !== this.target) {
      this.target = best;
      this.bus.emit('hint', best ? best.label : null);
    }
    if (best) {
      const tall = ['npc', 'recruit', 'tree', 'gate', 'tower', 'garuda', 'shop'].includes(best.kind) ? 26 : 12;
      this.marker.setVisible(true).setX(best.x);
      if (this.markerFor !== best) {
        this.marker.y = best.y - tall;
        this.markerFor = best;
      }
    } else {
      this.marker.setVisible(false);
      this.markerFor = null;
    }
  }

  // ------------------------------------------------------------------ aksi
  say(who, text) {
    this.bus.emit('dialog', [{ who, text }]);
  }

  gain(type, amount, x, y) {
    state.inv[type] += amount;
    audio.sfx('pickup');
    this.floatText(x ?? this.player.x, (y ?? this.player.y) - 30, `+${amount} ${ITEMS[type].name}`, '#ffd166');
  }

  floatText(x, y, msg, color = '#ffffff') {
    const t = this.add
      .text(x, y, msg, { fontFamily: 'monospace', fontSize: '8px', fontStyle: 'bold', color, stroke: '#1b1624', strokeThickness: 2, resolution: 4 })
      .setOrigin(0.5)
      .setDepth(10001);
    this.tweens.add({ targets: t, y: y - 16, alpha: 0, duration: 1200, ease: 'Cubic.easeOut', onComplete: () => t.destroy() });
  }

  doAction() {
    const t = this.target;
    if (!t || this.sleeping || this.busy || this.warping) return;
    const me = state.active;
    switch (t.kind) {
      case 'scrap':
      case 'herb':
        return this.pick(t);
      case 'npc':
        return this.talkTo(t);
      case 'recruit':
        return this.recruit(t.id);
      case 'door':
        return this.enterRoom(t.room);
      case 'sleep':
        return this.bus.emit('confirm', { text: 'Tidur dan akhiri hari ini?\n(Permainan akan tersimpan)', event: 'sleep' });
      case 'workbench':
        return this.bus.emit('openCraft');
      case 'console':
        return this.useConsole();
      case 'shop':
        audio.sfx('door');
        return this.bus.emit('openShop', t.shop);
      case 'locked':
        return this.say(me, 'Tok tok... Terkunci. Sepertinya gedung ini hanya untuk petugas.');
      case 'machine':
        return this.say(me, state.active === 'hana' ? 'Mesin waktu kita... Kristal intinya retak. Kita tidak bisa pulang ke 2147 dengan mesin ini.' : 'Mesin waktu kita rusak parah. Sekarang tugas kita di tahun 2089: lindungi Bumi!');
      case 'tower':
        return this.useTower();
      case 'garuda':
        return this.useGaruda();
      case 'terminal':
        return this.hackTerminal(t);
      case 'gate':
        return this.useGate(t);
      case 'generator':
        return this.useGenerator();
      case 'telescope':
        return this.useTelescope(t);
      case 'lab':
        return this.useLab();
      case 'titanium':
        return this.liftTitanium(t);
      case 'shelf':
        return this.readShelf(t);
      case 'tree':
        return this.chopTree(t);
      case 'fish':
        return this.goFishing();
      case 'egg':
        return this.openEgg(t);
      case 'find':
        return this.pickFind(t);
      case 'date':
        return this.startDate(t);
      case 'arcade':
        return this.playArcade(t);
      case 'news':
        return this.readNews();
      case 'feather':
        return this.pickFeather(t);
      case 'altar':
        return this.useAltar();
      default:
    }
  }

  pick(t) {
    const cost = t.kind === 'herb' ? 1 : state.active === 'fiony' ? 1 : 2;
    if (!useBattery(cost)) return this.bus.emit('toast', 'Baterai habis! Tidur di Markas, atau minum Ramuan Biru.');
    let amount = 1;
    if (state.active === 'hana' && Math.random() < 0.3) {
      amount = 2;
      this.bus.emit('toast', 'Hitungan Tepat! Dapat 1 bahan tambahan.');
    }
    this.gain(t.type, amount, t.x, t.y + 20);
    t.img.destroy();
    this.pickups = this.pickups.filter((p) => p !== t);
    this.removeInteract(t);
  }

  // ------------------------------------------------------------------ warga & misi
  faceNpc(spr) {
    spr.pauseUntil = this.time.now + 5000;
    if (spr.moveTween) {
      spr.moveTween.pause();
      this.time.delayedCall(5000, () => spr.moveTween?.resume());
    }
    spr.anims.stop();
    const dx = this.player.x - spr.x;
    const dy = this.player.y - spr.y;
    spr.setFrame(DIR_FRAME[Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down']);
  }

  questReady(npc) {
    const q = questOf(npc);
    if (!q || !q.accepted || q.done) return false;
    if (q.type === 'bring') return Object.entries(q.need).every(([k, v]) => state.inv[k] >= v);
    if (q.type === 'kill') return state.kills - q.start >= q.count;
    if (q.type === 'find') return q.found && state.carry.includes(q.item);
    if (q.type === 'game') return true;
    return false;
  }

  completeQuest(npc, extraPages = []) {
    const q = state.quests[npc];
    const def = QUESTS[q.id];
    q.done = true;
    state.questsDone += 1;
    Object.entries(def.reward).forEach(([k, v]) => {
      if (k === 'koin') state.koin += v;
      else if (k === 'battery') addBattery(v);
      else state.inv[k] += v;
    });
    audio.sfx('coin');
    this.addFriend(def.giver, 2, false);
    saveGame();
    this.bus.emit('dialog', [...extraPages, { who: def.giver, text: `Terima kasih banyak! Ini hadiahmu. (${rewardText(def.reward)})` }]);
    this.bus.emit('toast', `Misi "${def.title}" selesai! +${rewardText(def.reward)} · Pertemanan +1`);
  }

  // poin pertemanan (2 poin = 1 hati, maks 5 hati). 3 hati = pendukung Perisai Bumi.
  addFriend(npc, pts, toast = true) {
    if (!VILLAGERS[npc]) return;
    const before = Math.floor((state.friends[npc] || 0) / 2);
    state.friends[npc] = Math.min(10, (state.friends[npc] || 0) + pts);
    const after = Math.floor(state.friends[npc] / 2);
    if (toast && after > before) this.bus.emit('toast', `${getChar(npc).name}: ${'♥'.repeat(after)}${'♡'.repeat(5 - after)}`);
    if (before < 3 && after >= 3 && !state.supporters.includes(npc)) {
      state.supporters.push(npc);
      state.koin += 20;
      audio.sfx('heart');
      this.time.delayedCall(200, () =>
        this.bus.emit('dialog', [
          { who: npc, text: Phaser.Utils.Array.GetRandom(SUPPORT_THANKS) },
          { who: state.active, text: `(${getChar(npc).name} menjadi PENDUKUNG Perisai Bumi! +20 koin. Dukungan warga: ${state.supporters.length})` },
        ])
      );
    }
    if (before < 5 && after >= 5) {
      state.inv.ramuanMerah += 1;
      state.koin += 30;
      this.time.delayedCall(400, () => this.bus.emit('toast', `${getChar(npc).name} sahabat sejati! Hadiah: 30 koin + Ramuan Merah`));
    }
  }

  async talkTo(t) {
    const npc = t.id;
    this.faceNpc(t.spr);

    // 0. alur cerita: bukti untuk Walikota
    if (npc === 'walikota' && state.inv.rekaman > 0 && !state.flags.proofGiven) return this.giveProof();

    // 1. antar barang ke warga ini?
    for (const [giver, q] of Object.entries(state.quests)) {
      const def = q && QUESTS[q.id];
      if (!def) continue;
      if (def.type === 'deliver' && q.accepted && !q.done && def.to === npc && state.carry.includes(def.item)) {
        state.carry.splice(state.carry.indexOf(def.item), 1);
        this.addFriend(npc, 1, false);
        this.completeQuest(giver, [{ who: npc, text: `Oh, ${CARRY_NAMES[def.item].toLowerCase()} dari ${getChar(giver).name}? Terima kasih sudah mengantarkannya!` }]);
        return;
      }
    }

    const q = questOf(npc);
    // 2. misi siap diselesaikan
    if (q && q.accepted && !q.done) {
      if (q.type === 'game' || (q.type === 'bring' && q.game && this.questReady(npc))) {
        const r = await this.playGame(this.questGameCfg(q.game));
        if (!r.success) return this.say(npc, r.cancelled ? 'Nanti saja kalau sudah siap, ya.' : 'Hampir! Coba lagi, ya.');
        if (q.type === 'bring') Object.entries(q.need).forEach(([k, v]) => (state.inv[k] -= v));
        return this.completeQuest(npc);
      }
      if (this.questReady(npc)) {
        if (q.type === 'bring') Object.entries(q.need).forEach(([k, v]) => (state.inv[k] -= v));
        if (q.type === 'find') state.carry.splice(state.carry.indexOf(q.item), 1);
        return this.completeQuest(npc);
      }
    }
    // 3. menu warga: ngobrol, misi, main, hadiah, bujuk
    this.bus.emit('openNpc', npc);
  }

  async npcAction({ npc, act, item }) {
    const ch = VILLAGERS[npc];
    const day = state.day;
    if (act === 'chat') {
      const first = state.daily.chat[npc] !== day;
      state.daily.chat[npc] = day;
      const lines = [{ who: npc, text: Phaser.Utils.Array.GetRandom(ch.lines) }];
      if (npc === 'pbintang' && state.active === 'hana') lines.push({ who: 'hana', text: '(Hana tersenyum. Di masa depan, nama Prof. Bintang tertulis di buku-buku astronomi.)' });
      this.bus.emit('dialog', lines);
      if (first) this.addFriend(npc, 1);
      return;
    }
    if (act === 'quest') {
      const q = questOf(npc);
      if (!q) return this.say(npc, 'Hari ini aku tidak butuh bantuan. Terima kasih!');
      if (q.done) return this.say(npc, 'Misimu hari ini sudah selesai. Terima kasih banyak!');
      if (!q.accepted) {
        this.bus.emit('dialog', [{ who: npc, text: q.offer }]);
        this.bus.emit('confirm', { text: `Terima misi "${q.title}"?\nHadiah: ${rewardText(q.reward)}`, event: 'acceptQuest', payload: npc, afterDialog: true });
        return;
      }
      let txt = 'Bagaimana? Sudah dapat?';
      if (q.type === 'bring') txt = `Aku masih menunggu: ${needText(q)}.`;
      if (q.type === 'kill') txt = `Alien dikalahkan: ${Math.min(state.kills - q.start, q.count)}/${q.count}. Semangat!`;
      if (q.type === 'find') txt = `${CARRY_NAMES[q.item]} belum ketemu? Lihat tanda ★ di peta besar.`;
      if (q.type === 'deliver') txt = `Tolong antarkan ${CARRY_NAMES[q.item].toLowerCase()} itu ke ${getChar(q.to).name}, ya.`;
      return this.say(npc, txt);
    }
    if (act === 'play') {
      const game = ch.game;
      const cfg = this.playCfg(game, `MAIN BERSAMA ${ch.name.toUpperCase()}`);
      const r = await this.playGame(cfg);
      if (r.cancelled) return;
      if (!r.success) return this.say(npc, 'Hahaha, aku menang! Ayo main lagi kapan-kapan!');
      if (state.daily.play[npc] === day) return this.say(npc, 'Kamu jago! Tapi hadiahnya sudah kuberikan hari ini, hehe.');
      state.daily.play[npc] = day;
      const koin = Phaser.Math.Between(PLAY_REWARD[0], PLAY_REWARD[1]);
      state.koin += koin;
      audio.sfx('coin');
      this.say(npc, `Wah, kamu menang! Seru sekali. Ini hadiahnya. (+${koin} koin)`);
      this.addFriend(npc, 2);
      return;
    }
    if (act === 'gift') {
      if (!item || state.inv[item] <= 0) return;
      state.inv[item] -= 1;
      state.daily.gift[npc] = day;
      const liked = ch.likes.includes(item);
      audio.sfx(liked ? 'heart' : 'pickup');
      this.say(npc, liked ? `${ITEMS[item].name}?! Ini kesukaanku! Terima kasih banyak!` : `Wah, ${ITEMS[item].name.toLowerCase()}. Terima kasih, ya!`);
      this.addFriend(npc, liked ? 3 : 1);
      return;
    }
    if (act === 'persuade') return this.persuade(npc);
  }

  playCfg(game, title) {
    if (game === 'rps') return { type: 'rps', title, wins: 2 };
    if (game === 'guess') return { type: 'guess', title, max: 30, tries: 5 };
    if (game === 'reaction') return { type: 'reaction', title, rounds: 3 };
    if (game === 'catch') return { type: 'catch', title, need: 8 };
    if (game === 'memory') return { type: 'memory', title, length: 4 };
    if (game === 'timing') return { type: 'timing', title, hits: 3 };
    if (game === 'fishing') return { type: 'fishing', title };
    return { type: 'rps', title, wins: 2 };
  }

  async persuade(npc) {
    if (state.active !== 'bayu' || state.supporters.includes(npc)) return;
    const like = LIKES[npc] || 'duty';
    const others = Phaser.Utils.Array.Shuffle(Object.keys(ARGUMENTS).filter((k) => k !== like)).slice(0, 2);
    const opts = Phaser.Utils.Array.Shuffle([like, ...others]);
    const ch = getChar(npc);
    const r = await this.playGame({
      type: 'choice',
      title: `MEYAKINKAN ${ch.name.toUpperCase()}`,
      help: `Bayu harus memilih alasan yang paling cocok. Petunjuk: ${ch.name} adalah ${ch.role}.`,
      questions: [{ q: `${ch.name}: "${Phaser.Utils.Array.GetRandom(ch.lines)}"\n\nAlasan apa yang paling cocok untuknya?`, options: opts.map((o) => ARGUMENTS[o]), answer: opts.indexOf(like) }],
      need: 1,
    });
    if (r.cancelled) return;
    if (!r.success) return this.say(npc, PERSUADE_NO);
    state.supporters.push(npc);
    state.friends[npc] = Math.max(state.friends[npc] || 0, 6);
    const type = Math.random() < 0.5 ? 'besi' : 'kabel';
    state.inv[type] += 2;
    audio.sfx('heart');
    saveGame();
    this.bus.emit('dialog', [{ who: npc, text: PERSUADE_OK }, { who: 'bayu', text: `(+2 ${ITEMS[type].name}. Dukungan warga: ${state.supporters.length})` }]);
  }

  questGameCfg(game) {
    if (game.type === 'reading') {
      const qs = Phaser.Utils.Array.Shuffle([...READING]).slice(0, 3).map((r) => {
        const opts = Phaser.Utils.Array.Shuffle([r.word, ...r.wrong]);
        return { q: 'Gambar apa ini? Pilih tulisan yang benar!', icon: r.frame, options: opts, answer: opts.indexOf(r.word) };
      });
      return { type: 'choice', title: game.title, questions: qs, need: 2, help: 'Bantu warga belajar membaca: pilih tulisan yang sesuai gambar. Benar 2 dari 3 = lulus!' };
    }
    if (game.type === 'choice' && game.quiz) {
      const qs = Phaser.Utils.Array.Shuffle([...QUIZ[game.quiz]]).slice(0, 3).map((x) => {
        const order = Phaser.Utils.Array.Shuffle([0, 1, 2]);
        return { q: x.q, options: order.map((i) => x.options[i]), answer: order.indexOf(x.answer) };
      });
      return { type: 'choice', title: game.title, questions: qs, need: 2, help: 'Jawab pertanyaannya. Benar 2 dari 3 = lulus!' };
    }
    if (game.type === 'mash') return { type: 'mash', title: game.title, image: 'debris', power: state.active === 'natanael' ? 12 : 6, decay: 20 };
    if (game.type === 'timing') return { type: 'timing', title: game.title, hits: game.hits || 3, sfx: 'chop', zone: 0.2 };
    return { ...game };
  }

  acceptQuest(npc) {
    const q = state.quests[npc];
    if (!q || q.accepted) return;
    const def = QUESTS[q.id];
    q.accepted = true;
    q.start = state.kills;
    if (def.type === 'deliver') state.carry.push(def.item);
    if (def.type === 'find') {
      const used = Object.values(state.quests).filter((x) => x && x !== q && x.spot !== undefined && x.accepted && !x.done).map((x) => x.spot);
      const free = openFindSpots(used);
      q.spot = (Phaser.Utils.Array.GetRandom(free) || { i: 0 }).i;
      q.found = false;
      this.refreshFinds();
    }
    audio.sfx('success', 0.6);
    saveGame();
    this.bus.emit('toast', `Misi diterima: ${def.title}. Lihat JURNAL → WARGA.`);
  }

  pickFind(f) {
    const q = state.quests[f.npc];
    q.found = true;
    state.carry.push(QUESTS[q.id].item);
    audio.sfx('pickup');
    f.img.destroy();
    this.removeInteract(f);
    this.finds = this.finds.filter((x) => x !== f);
    this.say(state.active, `Ketemu! ${CARRY_NAMES[QUESTS[q.id].item]}. Ayo bawa kembali ke ${getChar(f.npc).name}.`);
  }

  // ------------------------------------------------------------------ rekrut karakter
  async recruit(id) {
    const R = RECRUIT[id];
    const me = state.active;
    if (id === 'bayu') return this.unlock(id, R.join);
    if (id === 'nadiya') {
      if (!this.nadiyaAsked) {
        this.nadiyaAsked = true;
        this.bus.emit('dialog', R.need);
        return;
      }
      const r = await this.playGame({ type: 'type', title: 'HAPUS JEJAK PERETASAN', words: 3, time: 26 });
      if (!r.success) return this.say('nadiya', r.cancelled ? 'Cepat, sebelum satpam datang!' : 'Salah kode! Ayo coba lagi!');
      return this.unlock(id, R.join);
    }
    if (id === 'fiony') {
      if (state.inv.kabel < 4) return this.bus.emit('dialog', [...R.need, { who: me, text: `(Kabel kurang: ${state.inv.kabel}/4. Cari di Pembangkit Fusi & Pelabuhan.)` }]);
      const r = await this.playGame({ type: 'wires', title: 'SAMBUNG PENDINGIN REAKTOR' });
      if (!r.success) return this.say('fiony', r.cancelled ? 'Cepat, Giri!' : 'Korslet! Untung tidak meledak. Sekali lagi!');
      state.inv.kabel -= 4;
      return this.unlock(id, R.join);
    }
    if (id === 'natanael') {
      if (state.inv.dongkrak < 1) return this.bus.emit('dialog', R.need);
      const r = await this.playGame({ type: 'mash', title: 'POMPA DONGKRAK', image: 'debris', power: 9 });
      if (!r.success) return this.say('natanael', r.cancelled ? 'Cepat, tanganku licin!' : 'Kurang kuat! Pompa lebih cepat!');
      state.inv.dongkrak -= 1;
      return this.unlock(id, R.join);
    }
    if (id === 'erine') {
      if (state.inv.herbal < 5) return this.bus.emit('dialog', [...R.need, { who: me, text: `(Tanaman Obat: ${state.inv.herbal}/5)` }]);
      state.inv.herbal -= 5;
      return this.unlock(id, R.join);
    }
  }

  async unlock(id, pages) {
    const rec = this.recruits[id];
    state.unlocked.push(id);
    saveGame();
    if (rec) {
      this.removeInteract(rec.it);
      rec.debris?.destroy();
      rec.spr.destroy();
      delete this.recruits[id];
    }
    await this.playCutscene('Recruit', { id });
    this.bus.emit('dialog', pages);
    this.bus.emit('charChanged');
  }

  // ------------------------------------------------------------------ alur cerita
  async giveProof() {
    state.inv.rekaman = 0;
    state.flags.proofGiven = true;
    state.koin += 100;
    saveGame();
    await this.playCutscene('Story', { id: 'perisai' });
    this.refreshModules();
    this.bus.emit('dialog', [
      { who: 'walikota', text: 'Saya... percaya. Mulai hari ini, PROYEK PERISAI BUMI resmi dimulai. Ini dana awal 100 koin.' },
      { who: 'hana', text: 'Perisai butuh 7 modul. Setiap modul butuh keahlian salah satu dari kita. Konsol di Markas akan memantau semuanya.' },
      { who: 'bayu', text: 'Fiony dan Natanael belum ketemu. Kata warga, ada orang aneh di Distrik Industri seberang sungai timur.' },
      { who: 'giri', text: '(Rakit modul di bengkel Markas. Lihat JURNAL → PERISAI untuk daftar bahannya.)' },
    ]);
  }

  onModuleBuilt(id) {
    this.refreshModules();
    const m = MODULES.find((x) => x.id === id);
    const count = moduleCount();
    this.cameras.main.flash(300, 200, 210, 255);
    audio.sfx('success');
    const pages = [{ who: m.owner, text: `${m.name.toUpperCase()} JADI! Modul ${count}/7 terpasang di Menara Perisai.` }];
    if (count === 7) pages.push({ who: 'hana', text: 'Ketujuh modul siap! Ayo ke Menara Perisai di Pusat Kota!' });
    this.time.delayedCall(300, () => this.bus.emit('dialog', pages));
    if (count >= 3 && !state.flags.scientistsTaken) this.time.delayedCall(900, () => this.kidnapEvent());
  }

  async kidnapEvent() {
    if (this.busy) return this.time.delayedCall(1000, () => this.kidnapEvent());
    state.flags.scientistsTaken = true;
    saveGame();
    await this.playCutscene('Story', { id: 'kidnap' });
    this.refreshScientists();
    this.openGate('bandara');
    this.bus.emit('dialog', [
      { who: 'walikota', text: 'Dr. Laras dan Prof. Hadi DICULIK! Sama seperti di masa depan kalian!' },
      { who: 'walikota', text: 'Gerbang Bandara Antariksa sudah saya buka. Ada prototipe pesawat Garuda-1 di hangar. Rakit dan kejar mereka!' },
      { who: 'giri', text: '(Bandara Antariksa ada di selatan Taman Kota. Rakit Garuda-1 di dalam Hangar.)' },
    ]);
  }

  useConsole() {
    if (!state.flags.proofGiven) return this.say(state.active, 'Konsol tua yang mati. Mungkin bisa dipakai kalau Walikota mendukung kita.');
    const list = MODULES.map((m) => `${state.modules[m.id] ? '■' : '□'} ${m.name}`).join('  ');
    this.bus.emit('dialog', [{ who: 'hana', text: `Status Perisai Bumi: ${moduleCount()}/7 modul.` }, { who: 'hana', text: list }]);
  }

  async useTower() {
    const me = state.active;
    if (state.flags.perisaiActive) return this.say(me, 'Perisai Bumi menyala! Kubah energi melindungi seluruh planet.');
    if (!state.flags.proofGiven) return this.say(me, 'Menara pemancar raksasa yang belum selesai. Kata warga, proyeknya mangkrak.');
    if (moduleCount() < 7) return this.say(me, `Menara Perisai: ${moduleCount()}/7 modul terpasang. Lampu modul akan menyala satu per satu.`);
    if (state.unlocked.length < 7) return this.say(me, 'Kita butuh ketujuh anggota tim untuk menyalakannya!');
    if (!state.flags.scientistsRescued) return this.say(me, 'Kita butuh Dr. Laras untuk menyeimbangkan energinya. Selamatkan dia dulu!');
    state.flags.perisaiActive = true;
    saveGame();
    await this.playCutscene('Story', { id: 'shield' });
    this.refreshModules();
    this.bus.emit('dialog', [
      { who: 'hana', text: 'Perisai menahan kapal induk, tapi tidak selamanya. Hitunganku: tiga hari, paling lama.' },
      { who: 'giri', text: 'Kalau begitu kita yang menyerang duluan. Garuda-1, terbang ke kapal induk!' },
      { who: 'bayu', text: '(Siapkan senjata elemen terbaik, baju zirah, dan Ramuan Merah. Pertarungan terakhir menanti!)' },
    ]);
  }

  async useGaruda() {
    const me = state.active;
    const F = state.flags;
    if (!F.scientistsTaken && !F.garudaBuilt) return this.say(me, 'Kerangka pesawat prototipe Garuda-1. Kata Mbak Sari, belum ada izin untuk merakitnya.');
    if (!F.garudaBuilt) {
      const lack = Object.entries(GARUDA.cost).filter(([k, v]) => state.inv[k] < v);
      if (lack.length) {
        return this.say(me, `Bahan Garuda-1 kurang: ${lack.map(([k, v]) => `${ITEMS[k].name} ${state.inv[k]}/${v}`).join(', ')}.`);
      }
      if (me !== 'giri') return this.say(me, 'Bahannya lengkap! Giri yang paling ahli merakit. (Ganti ke Giri)');
      const r = await this.playGame({ type: 'timing', title: 'RAKIT GARUDA-1', hits: 4, zone: 0.26, sfx: 'zap', image: 'items', frame: 74 });
      if (!r.success) return r.cancelled || this.say('giri', 'Bautnya meleset! Bahan aman, ayo coba lagi.');
      Object.entries(GARUDA.cost).forEach(([k, v]) => (state.inv[k] -= v));
      F.garudaBuilt = true;
      saveGame();
      this.refreshGaruda();
      this.cameras.main.flash(400, 255, 230, 160);
      audio.sfx('success');
      this.refreshDate();
      return this.bus.emit('dialog', [
        { who: 'sari2', text: 'GARUDA-1 SELESAI! Mesin pendorong menyala sempurna!' },
        { who: 'giri', text: 'Sekarang kejar kapal penculik itu! (Tekan AKSI di Garuda-1 lagi untuk lepas landas.)' },
      ]);
    }
    if (F.scientistsTaken && !F.scientistsRescued) return this.bus.emit('confirm', { text: 'Lepas landas dan KEJAR kapal penculik Vorrath?', event: 'confirmGaruda', payload: 'chase' });
    if (F.perisaiActive && !F.bossDefeated) {
      return this.bus.emit('confirm', { text: 'SERANG KAPAL INDUK VORRATH?\n(Pertempuran terakhir! Siapkan senjata & ramuan.)', event: 'confirmGaruda', payload: 'final' });
    }
    if (F.bossDefeated) return this.bus.emit('confirm', { text: 'Terbang ke kapal induk dan tentukan takdir Bumi?', event: 'confirmGaruda', payload: 'choice' });
    return this.say(me, 'Garuda-1 siap tempur. Tujuan berikutnya: selesaikan Perisai Bumi.');
  }

  async garudaAction(what) {
    if (what === 'chase') {
      const r = await this.playCutscene('Space', { mode: 'chase' });
      if (!r?.success) return this.say('hana', 'Mereka lolos sementara... Perbaiki Garuda dan coba kejar lagi!');
      state.flags.scientistsRescued = true;
      saveGame();
      await this.playCutscene('Story', { id: 'rescue' });
      this.refreshScientists();
      assignDailyQuests();
      return this.bus.emit('dialog', [
        { who: 'ilmuwan2', text: 'Terima kasih, anak-anak! Sebagai balasan, rancangan Pedang Plasma Kronos & Busur Bintang Kronos kuberikan ke Opa Ucok.' },
        { who: 'ilmuwan1', text: 'Dan aku akan membantu menyeimbangkan energi Perisai Bumi. Kalian tidak sendirian lagi.' },
        { who: 'giri', text: '(Senjata LEGENDA kini dijual di Toko Senjata Opa Ucok. Butuh Inti Vorrath dari alien kuat.)' },
      ]);
    }
    if (what === 'final') {
      const r1 = await this.playCutscene('Space', { mode: 'assault' });
      if (!r1?.success) return this.say('hana', 'Pertahanan kapal induk terlalu kuat! Kita mundur dulu dan bersiap lebih baik.');
      const r2 = await this.playCutscene('Boss', {});
      if (!r2?.success) return this.say('erine', 'Kita kalah... tapi masih hidup. Kumpulkan tenaga, beli ramuan, dan serang lagi!');
      state.flags.bossDefeated = true;
      saveGame();
      return this.finale();
    }
    if (what === 'choice') return this.finale();
  }

  async finale() {
    const choice = await this.playCutscene('Story', { id: 'final' });
    const ending = choice === 1 ? 1 : choice === 2 ? 2 : 3;
    state.flags.finished = true;
    state.flags.ending = ending;
    markEnding(ending);
    saveGame();
    this.sleeping = true;
    this.busy = true;
    this.cameras.main.fadeOut(1000, 255, 255, 255);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.stop('UI');
      this.scene.start('Ending', { ending });
    });
  }

  readNews() {
    const F = state.flags;
    const news = ['BERITA KOTA 2089 — "Festival Teknologi Nusantara sukses digelar."'];
    if (!F.proofGiven) news.push('"Benda misterius jatuh di Bukit Meteor. Militer menutup area."');
    else news.push('"Walikota umumkan Proyek Perisai Bumi! Warga diminta mendukung."');
    if (F.scientistsTaken && !F.scientistsRescued) news.push('"GEMPAR: Dr. Laras & Prof. Hadi hilang dari Lab Riset!"');
    if (F.scientistsRescued) news.push('"Pilot muda misterius selamatkan dua ilmuwan dengan pesawat prototipe!"');
    if (F.perisaiActive) news.push('"PERISAI BUMI MENYALA! Kapal raksasa tertahan di orbit."');
    news.push(`"Dukungan warga untuk tim REWIRE terus naik: ${state.supporters.length} tokoh menyatakan dukungan."`);
    this.bus.emit('dialog', news.map((t) => ({ who: state.active, text: t })));
  }

  async hackTerminal(t) {
    const me = state.active;
    const isPod = t.id === 't3';
    if (me !== 'nadiya') return this.say(me, 'Layarnya penuh kode alien yang aneh... Nadiya pasti bisa meretasnya.');
    if (isPod && !state.flags.proofGiven && state.inv.rekaman < 1) {
      const k = state.kills - state.flags.killMark;
      if (k < POD_KILLS) return this.say('nadiya', `Terlalu banyak penjaga! Kalahkan dulu alien di sekitar sini (${k}/${POD_KILLS}).`);
      const r = await this.playGame({ type: 'type', title: 'RETAS POD PENGINTAI', words: 3 });
      if (!r.success) return r.cancelled || this.say('nadiya', 'Enkripsinya rumit! Coba lagi.');
      state.inv.rekaman = 1;
      state.inv.dataVorrath += 1;
      audio.sfx('success');
      saveGame();
      return this.bus.emit('dialog', [
        { who: 'nadiya', text: 'DAPAT! Rekaman pesan Vorrath: "Target: Bumi. Ambil semua otak terbaik. Invasi... dipercepat."' },
        { who: 'giri', text: 'Ini buktinya! Bawa Rekaman Vorrath ke Walikota!' },
      ]);
    }
    if (state.daily.terminals[t.id] === state.day) return this.say('nadiya', 'Terminal ini sedang reboot setelah kuretas. Coba lagi besok, atau cari terminal lain.');
    if (state.battery < 5) return this.bus.emit('toast', 'Baterai tidak cukup untuk meretas (butuh 5).');
    const r = await this.playGame({ type: 'type', title: 'RETAS TERMINAL VORRATH', words: 2 });
    if (!r.success) return r.cancelled || this.say('nadiya', 'Aduh, salah kode! Sistemnya menendangku keluar. Coba lagi.');
    useBattery(5);
    state.daily.terminals[t.id] = state.day;
    state.inv.dataVorrath += 1;
    state.inv.chip += 1;
    this.floatText(t.x, t.y - 30, '+1 Data Vorrath  +1 Chip', '#d8b0ff');
    this.say('nadiya', 'Akses diterima! 1 Data Vorrath dan 1 Chip berhasil kuekstrak.');
  }

  async useGate(t) {
    const me = state.active;
    if (t.id === 'pos') {
      if (!isUnlocked('bayu')) return this.say('dedi', 'Area tertutup! Kembali!');
      if (me !== 'bayu') return this.bus.emit('dialog', [{ who: 'dedi', text: 'Area Bukit Meteor ditutup! Tidak ada yang boleh lewat.' }, { who: me, text: '(Penjaga ini keras kepala. Ganti ke BAYU untuk membujuknya.)' }]);
      const r = await this.playGame({
        type: 'choice',
        title: 'BUJUK SERSAN DEDI',
        help: 'Pilih kata-kata yang tepat untuk meyakinkan penjaga militer. Benar 2 dari 3!',
        questions: [
          { q: 'Sersan Dedi: "Kenapa kalian ingin masuk area terlarang?"', options: ['Kami punya informasi tentang benda yang jatuh itu.', 'Kami cuma mau foto-foto.', 'Bukan urusan Bapak.'], answer: 0 },
          { q: 'Sersan Dedi: "Apa buktinya kalian tidak berbahaya?"', options: ['Walikota sendiri yang menunggu laporan kami.', 'Lihat wajah kami, imut kan?', 'Kami bawa senjata, tenang saja.'], answer: 0 },
          { q: 'Sersan Dedi: "Kalau terjadi sesuatu, siapa yang bertanggung jawab?"', options: ['Saya, Bayu. Catat nama saya.', 'Bapak, kan Bapak penjaganya.', 'Tidak akan terjadi apa-apa, kok.'], answer: 0 },
        ].map((x) => {
          const order = Phaser.Utils.Array.Shuffle([0, 1, 2]);
          return { q: x.q, options: order.map((i) => x.options[i]), answer: order.indexOf(0) };
        }),
        need: 2,
      });
      if (!r.success) return r.cancelled || this.say('dedi', 'Tidak meyakinkan! Pergi sana!');
      state.flags.killMark = state.kills;
      this.openGate('pos');
      return this.bus.emit('dialog', [
        { who: 'dedi', text: 'Hmm... nama Bayu, ya. Baik, silakan lewat. Tapi hati-hati, makhluk aneh berkeliaran di sana!' },
        { who: 'bayu', text: 'Terima kasih, Sersan. (Pod Vorrath ada di tengah kawah. Kalahkan penjaganya, lalu Nadiya retas terminalnya.)' },
      ]);
    }
    if (t.id === 'energi') {
      if (me !== 'nadiya') return this.say(me, isUnlocked('nadiya') ? 'Medan energi terkunci kode elektronik. Ini pekerjaan Nadiya.' : 'Medan energi yang berdengung. Tidak bisa dilewati...');
      const r = await this.playGame({ type: 'type', title: 'RETAS GERBANG ENERGI', words: 3 });
      if (!r.success) return r.cancelled || this.say('nadiya', 'Kodenya berubah! Coba lagi.');
      this.openGate('energi');
      return this.say('nadiya', 'Gerbang terbuka! Distrik Industri, kami datang. Ayo cari Fiony dan Natanael!');
    }
    if (t.id === 'hutan') {
      if (me !== 'natanael') return this.say(me, `Pohon raksasa tumbang menutup jalan ke hutan. ${isUnlocked('natanael') ? '(Ganti ke Natanael.)' : 'Butuh orang yang sangat kuat...'}`);
      if (state.battery < 10) return this.bus.emit('toast', 'Baterai tidak cukup (butuh 10).');
      const r = await this.playGame({ type: 'mash', title: 'ANGKAT POHON TUMBANG', image: 'logs', power: 9 });
      if (!r.success) return r.cancelled || this.say('natanael', 'Ugh... belum cukup! Sekali lagi!');
      useBattery(10);
      this.cameras.main.shake(300, 0.006);
      audio.sfx('rumble');
      this.openGate('hutan');
      return this.say('natanael', 'HUP! Jalan ke Hutan Kabut terbuka. Puncak Es juga bisa dicapai lewat hutan!');
    }
    if (t.id === 'es') {
      if (me !== 'fiony') return this.say(me, `Bongkahan es raksasa menutup Gua Es. ${isUnlocked('fiony') ? 'Fiony bisa melelehkannya dengan pemanas plasma.' : 'Butuh sumber panas yang besar...'}`);
      if (state.inv.plasma < 1) return this.say('fiony', 'Aku butuh 1 Sel Plasma untuk pemanasnya. Isi di generator Reaktor Fusi.');
      const r = await this.playGame({ type: 'timing', title: 'LELEHKAN ES', hits: 3, sfx: 'fire', zone: 0.2, image: 'gate_ice' });
      if (!r.success) return r.cancelled || this.say('fiony', 'Panasnya kurang pas. Ulangi!');
      state.inv.plasma -= 1;
      this.openGate('es');
      return this.say('fiony', 'Esnya meleleh! Gua Es penuh Kristal Es, hati-hati dengan penghuninya.');
    }
    if (t.id === 'bandara') return this.say('petugas', 'Bandara hanya untuk yang punya izin Walikota. Maaf, ya.');
  }

  async useGenerator() {
    const me = state.active;
    if (me !== 'fiony') return this.say(me, isUnlocked('fiony') ? 'Generator reaktor. Fiony yang tahu cara mengisi Sel Plasma di sini.' : 'Generator raksasa yang berdengung.');
    if (state.inv.baterai < 1) return this.say('fiony', 'Aku butuh Baterai Rakitan untuk diisi jadi Sel Plasma. Rakit di bengkel Markas (2 Kabel + 1 Besi).');
    const r = await this.playGame({ type: 'timing', title: 'ISI SEL PLASMA', hits: 3, sfx: 'zap', zone: 0.2, image: 'items', frame: 72 });
    if (!r.success) return r.cancelled || this.say('fiony', 'Tegangannya melonjak! Ulangi pelan-pelan.');
    state.inv.baterai -= 1;
    this.gain('plasma', 1);
    this.cameras.main.flash(200, 255, 120, 220);
    this.say('fiony', `ZAP! Satu Sel Plasma penuh! (Sel Plasma: ${state.inv.plasma})`);
  }

  async useTelescope(t) {
    const me = state.active;
    if (me !== 'hana') return this.say(me, 'Hana yang bisa membaca rasi bintang dengan teleskop ini.');
    if (!isNight()) return this.say('hana', 'Masih terang. Bintang baru terlihat jelas setelah jam 19:00.');
    if (state.daily.telescopes[t.id] === state.day) return this.say('hana', 'Rasi dari teleskop ini sudah kucatat malam ini. Coba teleskop lain, atau besok malam.');
    const r = await this.playGame({ type: 'memory', title: 'HAFALKAN POLA BINTANG', length: 5 });
    if (!r.success) return r.cancelled || this.say('hana', 'Hmm, polanya bergeser. Kuamati sekali lagi.');
    state.daily.telescopes[t.id] = state.day;
    this.gain('petaBintang', 1);
    this.say('hana', 'Orion... Andromeda... dan sesuatu yang besar mendekat. Satu Peta Bintang selesai!');
  }

  async useLab() {
    const me = state.active;
    if (!isUnlocked('erine')) return this.say(me, 'Meja lab rumah sakit. Hanya dokter yang boleh memakainya.');
    if (me !== 'erine') return this.say(me, 'Ini meja lab Erine. Ganti ke Erine untuk meracik.');
    if (state.inv.herbal < 3 || state.inv.kristalEs < 1) return this.say('erine', `Untuk 1 Serum Imun aku butuh 3 Tanaman Obat (${state.inv.herbal}) dan 1 Kristal Es (${state.inv.kristalEs}).`);
    const r = await this.playGame({ type: 'sequence', title: 'RACIK SERUM IMUN', length: 5 });
    if (!r.success) return r.cancelled || this.say('erine', 'Campurannya menggumpal. Kita ulangi dari awal.');
    state.inv.herbal -= 3;
    state.inv.kristalEs -= 1;
    this.gain('serum', 1);
    this.say('erine', `Jadi! Serum Imun: ${state.inv.serum}.`);
  }

  async liftTitanium(t) {
    const me = state.active;
    if (me !== 'natanael') return this.say(me, 'Pecahan pod Vorrath dari titanium. Beratnya seperti gajah! Hanya Natanael yang sanggup.');
    if (state.battery < 8) return this.bus.emit('toast', 'Baterai tidak cukup (butuh 8).');
    const r = await this.playGame({ type: 'mash', title: 'ANGKAT TITANIUM', image: 'titanium', power: 9, time: 6 });
    if (!r.success) return r.cancelled || this.say('natanael', 'Berat sekali! Sekali lagi!');
    useBattery(8);
    state.daily.titanium[t.id] = state.day;
    this.gain('titanium', 1, t.x, t.y);
    t.img.destroy();
    this.titanium = this.titanium.filter((x) => x.it !== t);
    this.removeInteract(t);
  }

  async readShelf(t) {
    const me = state.active;
    if (state.shelvesRead.includes(t.id)) return this.say(me, 'Arsip di rak ini sudah kita salin.');
    if (me !== 'bayu') return this.say(me, 'Tulisan kuno yang sulit dibaca... Bayu pasti paham.');
    const sh = SHELF[t.id];
    const r = await this.playGame({ type: 'unscramble', title: 'BACA ARSIP KUNO', word: sh.word, clue: sh.clue });
    if (!r.success) return r.cancelled || this.say('bayu', 'Hurufnya terlalu pudar. Coba kubaca lagi.');
    state.shelvesRead.push(t.id);
    this.gain('arsip', 1);
    this.bus.emit('dialog', [{ who: 'bayu', text: sh.lore }, { who: 'bayu', text: `Aku salin arsip ini. (Arsip Kuno: ${state.inv.arsip})` }]);
  }

  async chopTree(t) {
    if (state.battery < 3) return this.bus.emit('toast', 'Baterai tidak cukup (butuh 3).');
    const strong = state.active === 'natanael';
    const r = await this.playGame({ type: 'timing', title: 'TEBANG POHON', hits: strong ? 1 : 3, sfx: 'chop', zone: 0.2, image: 'tree_chop' });
    if (!r.success) return;
    useBattery(3);
    state.daily.trees[t.id] = state.day;
    t.img.setTexture('stump');
    t.disabled = true;
    this.target = null;
    this.bus.emit('hint', null);
    this.gain('kayu', strong ? 3 : 2, t.x, t.y);
  }

  async goFishing() {
    if (state.battery < 2) return this.bus.emit('toast', 'Baterai tidak cukup (butuh 2).');
    const r = await this.playGame({ type: 'fishing', title: 'MEMANCING' });
    if (!r.success) return;
    useBattery(2);
    this.gain('ikan', 1);
    if (Math.random() < 0.15) this.gain('kerang', 1);
  }

  async playArcade(t) {
    const day = state.day;
    const fresh = state.daily.arcade[t.id] !== day;
    if (t.id === 'space' || t.id === 'space2') {
      const r = await this.playCutscene('Space', { mode: t.id === 'space2' ? 'arcadeHard' : 'arcade' });
      const score = r?.score || 0;
      if (score > state.arcadeBest) state.arcadeBest = score;
      const koin = fresh ? Math.min(t.id === 'space2' ? 60 : 40, Math.floor(score / 25)) : 0;
      if (koin > 0) {
        state.daily.arcade[t.id] = day;
        state.koin += koin;
        audio.sfx('coin');
      }
      saveGame();
      return this.bus.emit('toast', `Skor: ${score} (rekor ${state.arcadeBest})${koin ? ` · Hadiah ${koin} koin!` : fresh ? '' : ' · Hadiah hari ini sudah diambil'}`);
    }
    const cfg = this.playCfg(t.id, 'MESIN ARCADE');
    const r = await this.playGame(cfg);
    if (!r.success || r.cancelled) return;
    if (!fresh) return this.bus.emit('toast', 'Menang! (Hadiah mesin ini sudah diambil hari ini)');
    state.daily.arcade[t.id] = day;
    state.koin += 10;
    audio.sfx('coin');
    this.bus.emit('toast', 'Menang! +10 koin');
  }

  openEgg(t) {
    if (!state.eggs.includes(t.id)) {
      state.eggs.push(t.id);
      state.koin += 5;
      saveGame();
    }
    audio.sfx('alarm', 0.4);
    this.bus.emit('openEgg', t.id);
  }

  // ------------------------------------------------------------------ misi rahasia: Sayap Legendaris
  // warga yang berdekatan kadang mengobrol. Berdiri di dekat mereka untuk menguping petunjuk.
  tryGossip() {
    if (this.busy || this.sleeping || this.gossiping || controls.blocked) return;
    const byId = {};
    this.npcs.forEach((n) => (byId[n.npcId] = n));
    const near = (a, b, d) => Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y) < d;
    const ok = GOSSIP.filter((g) => {
      const A = byId[g.a];
      const B = byId[g.b];
      if (!A || !B || !A.visible || !B.visible) return false;
      if (roomAt(Math.floor(A.x / T), Math.floor(A.y / T) - 1) !== this.room) return false;
      return near(A, B, 11 * T) && (near(this.player, A, 7 * T) || near(this.player, B, 7 * T));
    });
    if (!ok.length) return;
    const fresh = ok.filter((g) => g.hint && !state.secret.hints.includes(g.hint));
    const g = fresh.length ? fresh[0] : Phaser.Utils.Array.GetRandom(ok);
    if (!fresh.length && Math.random() < 0.5) return;
    this.runGossip(g, byId);
  }

  runGossip(g, byId) {
    this.gossiping = true;
    const A = byId[g.a];
    const B = byId[g.b];
    [A, B].forEach((n) => (n.pauseUntil = this.time.now + g.lines.length * 2900 + 800));
    let i = 0;
    const next = () => {
      if (i >= g.lines.length || !A.active) {
        this.gossiping = false;
        if (g.hint && !state.secret.hints.includes(g.hint)) {
          state.secret.hints.push(g.hint);
          saveGame();
          audio.sfx('heart', 0.5);
          this.bus.emit('toast', `Kamu menguping sesuatu yang menarik... (JURNAL → RAHASIA: ${state.secret.hints.length}/5 petunjuk)`);
          this.refreshSecret();
        }
        return;
      }
      const [who, text] = g.lines[i];
      const spr = byId[who];
      const other = spr === A ? B : A;
      spr.anims.stop();
      spr.setFrame(DIR_FRAME[other.x < spr.x ? 'left' : 'right']);
      this.bubble(spr, text, 2700);
      i += 1;
      this.time.delayedCall(2900, next);
    };
    next();
  }

  bubble(spr, text, life) {
    const t = this.add
      .text(spr.x, spr.y - 36, text, { fontFamily: 'monospace', fontSize: '7px', color: '#1b1624', backgroundColor: '#ffffffee', padding: { x: 3, y: 2 }, wordWrap: { width: 120 }, resolution: 4, align: 'center' })
      .setOrigin(0.5, 1)
      .setDepth(9996);
    const ev = this.time.addEvent({ delay: 30, loop: true, callback: () => t.setPosition(spr.x, spr.y - 36) });
    this.time.delayedCall(life, () => {
      ev.remove();
      t.destroy();
    });
  }

  refreshSecret() {
    (this.secretObjs || []).forEach((o) => {
      o.img.destroy();
      o.glow?.destroy();
      this.removeInteract(o);
    });
    this.secretObjs = [];
    const sec = state.secret;
    if (sec.wings) return;
    FEATHERS.forEach((f) => {
      if (!sec.hints.includes(f.hint) || sec.feathers.includes(f.id)) return;
      const x = cx1(f);
      const y = f.y * T + 8;
      const glow = this.add.image(x, y, 'fx_soft').setScale(2.2).setBlendMode('ADD').setDepth(y - 1);
      this.tweens.add({ targets: glow, alpha: 0.3, duration: 700, yoyo: true, repeat: -1 });
      const img = this.add.image(x, y, 'feather').setDepth(y);
      this.tweens.add({ targets: img, y: y - 4, angle: 15, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.secretObjs.push(this.addInteract({ kind: 'feather', id: f.id, x, y, r: 14, label: 'Ambil Bulu Malaikat', img, glow }));
    });
    if (sec.hints.includes('h5')) {
      const x = (ALTAR.x + 1) * T;
      const y = (ALTAR.y + 1) * T;
      const img = this.add.circle(x, y, 14, 0xffffff, 0.08).setStrokeStyle(2, 0xfff2a8, 0.9).setDepth(2);
      this.tweens.add({ targets: img, scale: 1.4, alpha: 0.3, duration: 1200, yoyo: true, repeat: -1 });
      this.secretObjs.push(this.addInteract({ kind: 'altar', x, y, r: 18, label: 'Landasan yang bercahaya', img }));
    }
  }

  pickFeather(t) {
    state.secret.feathers.push(t.id);
    saveGame();
    audio.sfx('success');
    this.fx.burst('spark', t.x, t.y, 20);
    this.refreshSecret();
    const n = state.secret.feathers.length;
    this.bus.emit('dialog', [
      { who: state.active, text: `Bulu putih yang hangat dan bercahaya... BULU MALAIKAT ${n}/3!` },
      { who: state.active, text: n < 3 ? '(Masih ada bulu lain. Dengarkan obrolan warga untuk petunjuknya.)' : state.secret.hints.includes('h5') ? '(Ketiga bulu terkumpul! Bawa ke landasan bulat Bandara saat malam setelah 22:00.)' : '(Ketiga bulu terkumpul! Tapi ke mana membawanya? Mungkin para ilmuwan tahu sesuatu...)' },
    ]);
  }

  useAltar() {
    const me = state.active;
    const sec = state.secret;
    if (sec.feathers.length < 3) return this.say(me, `Landasan ini berdengung pelan... Sepertinya butuh tiga benda bercahaya. (Bulu: ${sec.feathers.length}/3)`);
    if (!(state.minutes >= 22 * 60 || state.minutes < 4 * 60)) return this.say(me, 'Bulu-bulunya bergetar, tapi tidak terjadi apa-apa. Mungkin harus MALAM, setelah jam 22:00.');
    sec.wings = true;
    saveGame();
    audio.sfx('portal');
    this.cameras.main.flash(1200, 255, 255, 255);
    const px = (ALTAR.x + 1) * T;
    const py = (ALTAR.y + 1) * T;
    const beam = this.add.rectangle(px, py, 24, 600, 0xfff2a8, 0.5).setOrigin(0.5, 1).setDepth(9000).setBlendMode('ADD');
    this.tweens.add({ targets: beam, alpha: 0, scaleX: 3, duration: 2500, onComplete: () => beam.destroy() });
    for (let i = 0; i < 6; i++) this.time.delayedCall(i * 200, () => this.fx.burst('spark', px + Phaser.Math.Between(-20, 20), py - Phaser.Math.Between(0, 60), 12));
    this.refreshSecret();
    this.bus.emit('dialog', [
      { who: me, text: 'Ketiga bulu melayang... menyatu... dan berubah menjadi sepasang SAYAP CAHAYA!' },
      { who: 'hana', text: 'SAYAP LEGENDARIS! Legenda malaikat itu nyata!' },
      { who: me, text: '(Kamu mendapat SAYAP LEGENDARIS! Tekan tombol SAYAP atau [G] untuk terbang: kecepatan +70%, melayang di atas air & pepohonan. Di pertarungan boss: gerak +30%.)' },
    ]);
    this.bus.emit('toast', 'SAYAP LEGENDARIS didapat! Tekan SAYAP / [G]');
  }

  toggleFly() {
    if (!state.secret.wings || this.busy || this.sleeping) return;
    if (state.flying) {
      const tx = Math.floor(this.player.x / T);
      const ty = Math.floor((this.player.y - 2) / T);
      if (SOLID_CHARS.includes(MAP[ty]?.[tx] || '~')) return this.bus.emit('toast', 'Tidak bisa mendarat di sini! Cari tanah yang lapang.');
      state.flying = false;
      audio.sfx('wind', 0.5);
    } else {
      state.flying = true;
      audio.sfx('shield', 0.6);
      this.fx.burst('spark', this.player.x, this.player.y - 16, 16);
    }
    saveGame();
  }

  // ------------------------------------------------------------------ kencan
  async startDate(t) {
    const def = DATES[t.type];
    if (state.active !== 'giri') return this.say(state.active, 'Penanda hati... Hana sedang menunggu Giri di sini. (Ganti ke Giri)');
    if (!def.when(state.minutes)) return this.say('giri', `Kencan "${def.title}" paling cocok ${def.whenText}. Aku datang lagi nanti.`);
    const good = await this.playCutscene('Date', { type: t.type });
    const before = state.date.hearts;
    state.date.hearts = Math.min(MAX_HEARTS, state.date.hearts + (good || 0));
    state.date.count += 1;
    state.date.lastDay = state.day;
    state.date.next = DATE_ORDER.indexOf(t.type) + 1;
    const msgs = [];
    Object.entries(HEART_REWARDS).forEach(([lv, msg]) => {
      lv = Number(lv);
      if (before < lv && state.date.hearts >= lv) {
        msgs.push({ who: 'hana', text: msg });
        if (lv === 3) state.outfitsOwned.push('formal_giri', 'formal_hana');
        if (lv === 6) {
          state.maxHp += 20;
          state.hp = state.maxHp;
        }
        if (lv === 9) state.flags.hana9 = true;
      }
    });
    saveGame();
    this.refreshDate();
    this.bus.emit('toast', `Hati Hana: ${state.date.hearts}/${MAX_HEARTS} ❤`);
    if (msgs.length) this.bus.emit('dialog', msgs);
  }

  // ------------------------------------------------------------------ ganti karakter
  cycleCharacter() {
    const team = CHARACTERS.filter((c) => isUnlocked(c.id));
    const i = team.findIndex((c) => c.id === state.active);
    this.switchCharacter(team[(i + 1) % team.length].id);
  }

  switchCharacter(id) {
    if (id === state.active || !isUnlocked(id)) return;
    state.active = id;
    this.player.setTexture(textureFor(id), DIR_FRAME[this.facing]);
    audio.sfx('zap', 0.4);
    this.fx.ring(this.player.x, this.player.y - 14, 20, 0x9aa8ff, 350);
    this.floatText(this.player.x, this.player.y - 34, SWITCH_LINES[id], getChar(id).color);
    if (id === 'erine' && state.daily.erineHeal !== state.day && (state.battery < state.maxBattery || state.hp < state.maxHp)) {
      state.daily.erineHeal = state.day;
      addBattery(30);
      state.hp = Math.min(state.maxHp, state.hp + 30);
      audio.sfx('heart');
      this.fx.burst('heal', this.player.x, this.player.y - 10, 20);
      this.bus.emit('toast', 'Pertolongan Pertama! Baterai +30, Nyawa +30.');
    }
    this.bus.emit('charChanged');
  }

  // ------------------------------------------------------------------ hari
  passOut() {
    this.bus.emit('dialog', [
      { who: state.active, text: 'Sudah tengah malam... mataku berat sekali... *pingsan*' },
      { who: 'hana', text: '(Kamu pingsan karena kelelahan dan dibawa ke Markas. Baterai besok hanya terisi setengah.)' },
    ]);
    this.sleep(true);
  }

  sleep(passedOut) {
    if (this.sleeping) return;
    this.sleeping = true;
    audio.sfx('door');
    const cam = this.cameras.main;
    cam.fadeOut(700, 0, 0, 0);
    cam.once('camerafadeoutcomplete', () => {
      state.day += 1;
      state.minutes = 7 * 60;
      state.battery = passedOut ? Math.floor(state.maxBattery / 2) : state.maxBattery;
      state.hp = state.maxHp;
      this.clockAcc = 0;
      this.placeAt(ROOMS.markas.spawn, 'up');
      assignDailyQuests();
      this.spawnDaily();
      this.spawnAliens();
      state.pos = { ...ROOMS.markas.spawn };
      saveGame();
      cam.fadeIn(700);
      this.bus.emit('toast', `Hari ${state.day} dimulai. Warga punya misi baru! Permainan tersimpan.`);
      this.sleeping = false;
    });
  }
}
