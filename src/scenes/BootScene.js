import Phaser from 'phaser';
import { CHARACTERS, VILLAGERS } from '../data/characters.js';
import { OUTFIT_ORDER } from '../data/gear.js';
import { audio, MUSIC, SFX } from '../audio.js';

export const DIRS = ['down', 'left', 'right', 'up'];
export const DIR_FRAME = { down: 0, left: 4, right: 8, up: 12 };

// semua tekstur karakter: 9 baju untuk tiap karakter utama + warga
export const SPRITE_KEYS = [
  ...CHARACTERS.flatMap((c) => OUTFIT_ORDER.map((o) => (o === 'default' ? c.id : `${c.id}_${o}`))),
  ...Object.keys(VILLAGERS),
];

const OBJECTS = [
  'logs', 'terminal', 'workbench', 'mesin_waktu', 'portal', 'generator_off', 'generator_on', 'telescope', 'shelf', 'labtable', 'titanium', 'debris',
  'tree_chop', 'stump', 'stall_weapon', 'stall_cloth', 'stall_ice', 'stall_potion', 'stall_food', 'machine', 'umbrella', 'ripple', 'spark',
  'egg_tv', 'egg_frame', 'egg_box', 'egg_rock', 'egg_pizza', 'egg_cassette', 'egg_duck', 'egg_poster', 'egg_phone',
  'meme_miring', 'meme_pizza', 'meme_rock', 'meme_box', 'meme_tv', 'meme_duck', 'meme_loading',
  'proj_yellow', 'proj_pink', 'proj_cyan', 'proj_ice', 'proj_star', 'proj_bomb', 'proj_bolt', 'proj_alien', 'proj_fire', 'proj_water', 'proj_wind',
  'proj_poison', 'proj_plasma', 'proj_boss',
  'garuda', 'tower_off', 'tower_on', 'pod', 'console_off', 'console_on', 'gate_pos', 'gate_energy', 'gate_ice', 'gate_bandara', 'ferris',
  'ship_player', 'ship_enemy', 'ship_kidnap', 'asteroid0', 'asteroid1', 'asteroid2', 'mine', 'cell', 'mothership',
];
export const ALIENS = ['alien_drone', 'alien_crawler', 'alien_brute', 'alien_sniper', 'alien_knight'];

// Memuat semua gambar, suara, dan membuat animasi
export default class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    const { width, height } = this.scale;
    this.add.rectangle(width / 2, height / 2, 204, 14).setStrokeStyle(2, 0xffffff);
    const bar = this.add.rectangle(width / 2 - 100, height / 2, 0, 10, 0x3fd47a).setOrigin(0, 0.5);
    this.add.text(width / 2, height / 2 - 28, 'Memuat REWIRE 2...', { fontFamily: 'monospace', fontSize: '16px', color: '#ffffff' }).setOrigin(0.5);
    this.add.text(width / 2, height / 2 + 28, 'made by FvLL', { fontFamily: 'monospace', fontSize: '12px', color: '#ffd166' }).setOrigin(0.5);
    this.load.on('progress', (p) => (bar.width = 200 * p));

    this.load.image('tiles', 'assets/tiles/tileset.png');
    this.load.spritesheet('items', 'assets/objects/items.png', { frameWidth: 16, frameHeight: 16 });
    OBJECTS.forEach((key) => this.load.image(key, `assets/objects/${key}.png`));
    ALIENS.forEach((key) => this.load.spritesheet(key, `assets/objects/${key}.png`, { frameWidth: 32, frameHeight: 32 }));
    this.load.spritesheet('boss', 'assets/objects/boss.png', { frameWidth: 96, frameHeight: 96 });
    this.load.spritesheet('dancer', 'assets/objects/dancer.png', { frameWidth: 32, frameHeight: 32 });
    SPRITE_KEYS.forEach((id) => {
      this.load.spritesheet(id, `assets/karakter/sprites/${id}.png`, { frameWidth: 32, frameHeight: 32 });
      this.load.image(`${id}_portrait`, `assets/karakter/portraits/${id}_portrait.png`);
    });
    MUSIC.forEach((m) => this.load.audio(`music_${m}`, `assets/audio/music_${m}.mp3`));
    SFX.forEach((s) => this.load.audio(`sfx_${s}`, `assets/audio/sfx_${s}.mp3`));
  }

  create() {
    audio.init(this.game);
    SPRITE_KEYS.forEach((id) => {
      DIRS.forEach((dir) => {
        const start = DIR_FRAME[dir];
        this.anims.create({ key: `${id}_walk_${dir}`, frames: this.anims.generateFrameNumbers(id, { start, end: start + 3 }), frameRate: 8, repeat: -1 });
      });
    });
    ALIENS.forEach((a) => this.anims.create({ key: `${a}_move`, frames: this.anims.generateFrameNumbers(a, { start: 0, end: 3 }), frameRate: 6, repeat: -1 }));
    this.anims.create({ key: 'boss_idle', frames: this.anims.generateFrameNumbers('boss', { start: 0, end: 3 }), frameRate: 5, repeat: -1 });
    this.anims.create({ key: 'dancer_dance', frames: this.anims.generateFrameNumbers('dancer', { start: 0, end: 3 }), frameRate: 6, repeat: -1 });
    // tekstur partikel untuk efek elemen
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xffffff, 1).fillCircle(4, 4, 4);
    g.generateTexture('fx_dot', 8, 8);
    g.clear().fillStyle(0xffffff, 1).fillRect(0, 0, 3, 3);
    g.generateTexture('fx_px', 3, 3);
    g.clear();
    for (let r = 8; r > 0; r--) g.fillStyle(0xffffff, (9 - r) / 12).fillCircle(8, 8, r);
    g.generateTexture('fx_soft', 16, 16);
    // sayap malaikat (48x26) dan bulu malaikat (10x14)
    g.clear();
    const wing = (dir) => {
      const cx = 24;
      for (let i = 0; i < 5; i++) {
        const len = 20 - i * 2.5;
        const y0 = 6 + i * 3.2;
        g.fillStyle(i % 2 ? 0xe8f0ff : 0xffffff, 1);
        g.fillTriangle(cx + dir * 3, y0, cx + dir * (3 + len), y0 - 4 + i * 0.5, cx + dir * 3, y0 + 4);
        g.lineStyle(1, 0xffc94a, 1).strokeTriangle(cx + dir * 3, y0, cx + dir * (3 + len), y0 - 4 + i * 0.5, cx + dir * 3, y0 + 4);
      }
      g.fillStyle(0xffffff, 1).fillEllipse(cx + dir * 9, 9, 14, 8);
      g.lineStyle(1, 0xffc94a, 1).strokeEllipse(cx + dir * 9, 9, 14, 8);
    };
    wing(-1);
    wing(1);
    g.generateTexture('wings', 48, 26);
    g.clear();
    g.fillStyle(0xffffff, 1).fillEllipse(5, 6, 6, 11);
    g.fillStyle(0xd8e8ff, 1).fillRect(4.5, 1, 1, 13);
    g.generateTexture('feather', 10, 14);
    g.destroy();
    this.scene.start('Title');
  }
}
