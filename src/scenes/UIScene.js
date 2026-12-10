import Phaser from 'phaser';
import { state, timeText, ITEMS, FRAME, GIFTS, saveGame, isUnlocked, moduleCount, earthSupport, supportParts, GOOD_ENDING_SUPPORT, useItem } from '../state.js';
import { controls } from '../controls.js';
import { audio } from '../audio.js';
import { CHARACTERS, VILLAGERS, getChar } from '../data/characters.js';
import { RECIPES, MODULES, GARUDA, missingFor } from '../data/recipes.js';
import { MAP, OUT_W, OUT_H, MINIMAP_COLORS, REGIONS, SPOTS, ROOMS, regionAt, roomAt, outdoorPos, guideTarget } from '../data/map.js';
import { objective } from '../data/quests.js';
import { WEAPONS, ELEMENTS, currentWeapon, genderOf, outfitsFor, portraitFor, shopItems, outfitName, canAfford, costText } from '../data/gear.js';
import { QUESTS, QUEST_GIVERS, questOf, questProgress, rewardText, findSpot } from '../data/npcQuests.js';
import { DATES, DATE_ORDER, MAX_HEARTS } from '../data/dates.js';
import { EGGS, EGG_COUNT } from '../data/eggs.js';
import { GOODS } from '../data/shops.js';
import { HINT_TEXT } from '../data/dialog.js';

const FONT = 'monospace';
const INK = 0x1b1624;
const T = 16;

export default class UIScene extends Phaser.Scene {
  constructor() {
    super('UI');
  }

  create() {
    this.bus = this.game.events;
    this.modal = null; // null | dialog | craft | team | confirm | map | journal | shop | egg | settings | minigame | npc
    this.pages = [];
    this.joyId = null;
    this.pendingConfirm = null;
    this.indoor = null;
    controls.x = 0;
    controls.y = 0;
    controls.blocked = false;
    this.makeMinimapTexture();
    this.build();

    this.listen('dialog', (pages) => this.openDialog(pages));
    this.listen('toast', (msg) => this.toast(msg));
    this.listen('hint', (label) => this.setHint(label));
    this.listen('openCraft', () => this.openCraft(0));
    this.listen('openShop', (shop) => (GOODS[shop] ? this.openGoods(shop) : this.openShop(shop, 0)));
    this.listen('openEgg', (id) => this.openEgg(id));
    this.listen('openNpc', (npc) => this.openNpc(npc));
    this.listen('areaChanged', (room) => {
      this.indoor = room;
      this.refreshArea();
    });
    this.listen('confirm', (cfg) => (cfg.afterDialog && this.modal === 'dialog' ? (this.pendingConfirm = cfg) : this.openConfirm(cfg)));
    this.listen('charChanged', () => this.refreshPortrait());
    this.listen('uiModal', (m) => {
      if (m) {
        this.closePanel(true);
        this.setModal(m);
      } else if (this.modal === 'minigame') this.setModal(null);
    });

    const kb = this.input.keyboard;
    ['keydown-E', 'keydown-SPACE', 'keydown-ENTER'].forEach((k) => kb.on(k, () => this.pressAction()));
    kb.on('keydown-F', () => !this.modal && this.bus.emit('attack'));
    kb.on('keydown-K', () => !this.modal && this.bus.emit('attack'));
    kb.on('keydown-Q', () => !this.modal && this.bus.emit('cycleChar'));
    kb.on('keydown-T', () => !this.modal && this.openTeam());
    kb.on('keydown-R', () => !this.modal && this.quickUse('ramuanMerah'));
    kb.on('keydown-G', () => !this.modal && this.bus.emit('toggleFly'));
    kb.on('keydown-M', () => (this.modal === 'map' ? this.closePanel() : !this.modal && this.openMap()));
    kb.on('keydown-J', () => (this.modal === 'journal' ? this.closePanel() : !this.modal && this.openJournal('perisai')));
    kb.on('keydown-ESC', () => this.modal && !['dialog', 'minigame'].includes(this.modal) && this.closePanel());

    this.input.on('pointerdown', (p, over) => {
      if (over.length > 0) return;
      if (this.modal === 'dialog') return this.advanceDialog();
      if (this.modal) return;
      if (p.x < this.scale.width * 0.5 && this.joyId === null) {
        this.joyId = p.id;
        this.joyBase.setPosition(p.x, p.y).setAlpha(0.8);
        this.joyThumb.setPosition(p.x, p.y).setAlpha(0.9);
      }
    });
    this.input.on('pointermove', (p) => {
      if (p.id !== this.joyId) return;
      const R = this.joyR;
      let dx = p.x - this.joyBase.x;
      let dy = p.y - this.joyBase.y;
      const d = Math.hypot(dx, dy);
      if (d > R) {
        dx = (dx / d) * R;
        dy = (dy / d) * R;
      }
      this.joyThumb.setPosition(this.joyBase.x + dx, this.joyBase.y + dy);
      const nx = dx / R;
      const ny = dy / R;
      const dead = Math.hypot(nx, ny) < 0.2;
      controls.x = dead ? 0 : nx;
      controls.y = dead ? 0 : ny;
    });
    const release = (p) => p.id === this.joyId && this.resetJoystick();
    this.input.on('pointerup', release);
    this.input.on('pointerupoutside', release);
    this.scale.on('resize', this.onResize, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.onResize, this));
    this.events.on('wake', () => {
      this.resetJoystick();
      this.refreshPortrait();
    });
  }

  listen(event, fn) {
    this.bus.on(event, fn, this);
    this.events.once('shutdown', () => this.bus.off(event, fn, this));
  }

  txt(x, y, str, size, color = '#e9ecf5', extra = {}) {
    return this.add.text(x, y, str, { fontFamily: FONT, fontSize: `${Math.round(size * this.s)}px`, color, ...extra });
  }

  get world() {
    return this.scene.get('World');
  }

  makeMinimapTexture() {
    if (this.textures.exists('minimap2')) return;
    const tex = this.textures.createCanvas('minimap2', OUT_W, OUT_H);
    const ctx = tex.getContext();
    for (let y = 0; y < OUT_H; y++) {
      const row = MAP[y];
      for (let x = 0; x < OUT_W; x++) {
        ctx.fillStyle = MINIMAP_COLORS[row[x]] || '#000000';
        ctx.fillRect(x, y, 1, 1);
      }
    }
    tex.refresh();
  }

  // ------------------------------------------------------------------ tata letak
  build() {
    const { width: w, height: h } = this.scale;
    const s = (this.s = Phaser.Math.Clamp(Math.min(w, h) / 380, 1, 1.7));
    this.night = this.add.rectangle(0, 0, w, h, 0x0a0f2a, 0).setOrigin(0);

    // panel status kiri atas
    const pw = 230 * s;
    const ph = 94 * s;
    this.panelH = ph;
    const g = this.add.graphics();
    g.fillStyle(INK, 0.82).fillRoundedRect(8, 8, pw, ph, 10);
    g.lineStyle(2, 0x6c7bd6, 1).strokeRoundedRect(8, 8, pw, ph, 10);
    this.dayText = this.txt(18, 13, '', 13, '#ffffff', { fontStyle: 'bold' });
    this.koinText = this.txt(8 + pw - 10, 13, '', 12, '#ffd166', { fontStyle: 'bold' }).setOrigin(1, 0);
    this.barW = 128 * s;
    const bar = (y, icon, color) => {
      this.txt(18, y - 7 * s, icon, 11, color);
      this.add.rectangle(36 * s, y, this.barW, 8 * s, 0x2b2f3a).setOrigin(0, 0.5).setStrokeStyle(1, 0x000000);
      const fill = this.add.rectangle(36 * s, y, this.barW, 8 * s, 0x3fd47a).setOrigin(0, 0.5);
      const label = this.txt(36 * s + this.barW + 6, y - 7 * s, '', 10, '#c9cee0');
      return { fill, label };
    };
    this.batBar = bar(38 * s, '⚡', '#ffd166');
    this.hpBar = bar(54 * s, '♥', '#ff5d7a');
    this.invTexts = {};
    ['kabel', 'besi', 'chip', 'baterai', 'ramuanMerah'].forEach((key, i) => {
      const x = 22 * s + i * 43 * s;
      const y = 80 * s;
      const icon = this.add.image(x, y, 'items', ITEMS[key].frame).setScale(1.3 * s);
      this.invTexts[key] = this.txt(x + 11 * s, y - 7 * s, '0', 12, '#ffffff', { fontStyle: 'bold' });
      if (key === 'baterai' || key === 'ramuanMerah') {
        icon.setInteractive({ useHandCursor: true }).on('pointerdown', () => !this.modal && this.quickUse(key));
        this.add.circle(x + 6 * s, y - 7 * s, 3 * s, 0x3fd47a);
      }
    });

    // minimap (dunia luar saja)
    const mmScale = Math.max(0.5, Math.round(((84 * s) / OUT_H) * 2) / 2);
    this.mmScale = mmScale;
    const mmW = OUT_W * mmScale;
    const mmH = OUT_H * mmScale;
    this.mmX = w - 10 - mmW;
    this.mmY = 10;
    this.add.rectangle(this.mmX - 3, this.mmY - 3, mmW + 6, mmH + 6, INK).setOrigin(0).setStrokeStyle(2, 0x6c7bd6);
    this.add
      .image(this.mmX, this.mmY, 'minimap2')
      .setOrigin(0)
      .setScale(mmScale)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => !this.modal && this.openMap());
    this.mmOverlay = this.add.graphics();
    const bw3 = (mmW - 8) / 3;
    [['PETA', () => this.openMap()], ['JURNAL', () => this.openJournal('perisai')], ['⚙ ATUR', () => this.openSettings()]].forEach(([l, cb], i) => {
      this.btnSmall(this.mmX + bw3 / 2 + i * (bw3 + 4), this.mmY + mmH + 14 * s, bw3, l, () => !this.modal && cb());
    });
    this.areaText = this.txt(this.mmX + mmW / 2, this.mmY + mmH + 28 * s, '', 9, '#9aa8ff', { fontStyle: 'bold', stroke: '#1b1624', strokeThickness: 3 }).setOrigin(0.5, 0);

    // potret karakter
    const ps = 54 * s;
    const px = this.mmX - 14 - ps / 2;
    this.portraitX = px;
    this.add
      .rectangle(px, 10 + ps / 2, ps + 6, ps + 6, INK)
      .setStrokeStyle(2, 0xffd166)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => !this.modal && this.openTeam());
    this.portrait = this.add.image(px, 10 + ps / 2, portraitFor(state.active)).setDisplaySize(ps, ps);
    this.portraitName = this.txt(px, 18 + ps, '', 11, '#ffffff', { fontStyle: 'bold' }).setOrigin(0.5, 0);
    this.txt(px, 32 * s + ps, 'TIM [Q]', 10, '#ffd166').setOrigin(0.5, 0);

    this.objective = this.txt(12, ph + 14, '', 11, '#e9ecf5', {
      stroke: '#1b1624',
      strokeThickness: 4,
      wordWrap: { width: Math.max(180, Math.min(px - ps / 2 - 30, 380 * s)) },
      lineSpacing: 2,
    })
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => !this.modal && this.openJournal('perisai'));

    // tombol aksi & serang
    const br = 32 * s;
    this.btnA = this.add.circle(w - br - 20 * s, h - br - 20 * s, br, 0xffd166, 0.85).setStrokeStyle(3, INK).setInteractive({ useHandCursor: true });
    this.txt(this.btnA.x, this.btnA.y, 'AKSI', 13, '#1b1624', { fontStyle: 'bold' }).setOrigin(0.5);
    this.btnA.on('pointerdown', () => {
      this.btnA.setScale(0.9);
      this.pressAction();
    });
    this.btnA.on('pointerup', () => this.btnA.setScale(1));
    this.btnA.on('pointerout', () => this.btnA.setScale(1));
    const sr = 25 * s;
    this.btnB = this.add.circle(this.btnA.x - br - sr - 12 * s, this.btnA.y + 6 * s, sr, 0xff5d5d, 0.85).setStrokeStyle(3, INK).setInteractive({ useHandCursor: true });
    this.weaponIcon = this.add.image(this.btnB.x, this.btnB.y - 5 * s, 'items', currentWeapon().frame).setScale(1.4 * s);
    this.txt(this.btnB.x, this.btnB.y + 12 * s, 'SERANG', 8, '#1b1624', { fontStyle: 'bold' }).setOrigin(0.5);
    this.btnB.on('pointerdown', () => {
      this.btnB.setScale(0.9);
      if (!this.modal) this.bus.emit('attack');
    });
    this.btnB.on('pointerup', () => this.btnB.setScale(1));
    this.btnB.on('pointerout', () => this.btnB.setScale(1));

    // tombol sayap (muncul setelah misi rahasia selesai)
    const wr = 20 * s;
    this.btnW = this.add.circle(this.btnB.x - 6 * s, this.btnB.y - sr - wr - 12 * s, wr, 0xffffff, 0.85).setStrokeStyle(3, INK).setInteractive({ useHandCursor: true });
    this.btnWText = this.txt(this.btnW.x, this.btnW.y, 'SAYAP\n[G]', 7, '#1b1624', { fontStyle: 'bold', align: 'center' }).setOrigin(0.5);
    this.btnW.on('pointerdown', () => !this.modal && this.bus.emit('toggleFly'));

    this.joyR = 44 * s;
    this.joyHome = { x: 30 * s + this.joyR, y: h - 30 * s - this.joyR };
    this.joyBase = this.add.circle(this.joyHome.x, this.joyHome.y, this.joyR, 0xffffff, 0.12).setStrokeStyle(2, 0xffffff, 0.5);
    this.joyThumb = this.add.circle(this.joyHome.x, this.joyHome.y, 18 * s, 0xffffff, 0.5);
    this.resetJoystick();

    this.hint = this.txt(w / 2, h - 16 * s, '', 13, '#ffd166', { fontStyle: 'bold', backgroundColor: '#1b1624dd', padding: { x: 10, y: 5 } }).setOrigin(0.5, 1).setVisible(false);
    this.toastText = this.txt(w / 2, 110 * s, '', 13, '#ffffff', {
      fontStyle: 'bold',
      backgroundColor: '#3a2f6bee',
      padding: { x: 12, y: 6 },
      align: 'center',
      wordWrap: { width: Math.min(w - 40, 460 * s) },
    })
      .setOrigin(0.5, 0)
      .setDepth(2000)
      .setAlpha(0);
    // panah petunjuk arah tujuan misi
    this.guide = this.add.container(0, 0).setDepth(500);
    this.guideArrow = this.add.triangle(0, 0, 0, -11 * s, 9 * s, 8 * s, -9 * s, 8 * s, 0xffd166).setStrokeStyle(2, INK);
    this.guideText = this.txt(0, 0, '', 10, '#ffd166', { fontStyle: 'bold', stroke: '#1b1624', strokeThickness: 4, align: 'center' }).setOrigin(0.5, 0);
    this.guide.add([this.guideArrow, this.guideText]);
    this.refreshPortrait();
    this.refreshArea();
    if (this.lastHint) this.setHint(this.lastHint);
  }

  refreshArea() {
    if (!this.areaText) return;
    const w = this.world;
    if (this.indoor) return this.areaText.setText(`⌂ ${ROOMS[this.indoor].name}`);
    if (!w?.player) return this.areaText.setText('');
    const r = regionAt(Math.floor(w.player.x / T), Math.floor(w.player.y / T));
    this.areaText.setText(r ? r.name : '');
  }

  updateGuide(time) {
    const w = this.world;
    const tgt0 = this.obj?.target;
    if (!w?.player || !tgt0 || this.modal) return this.guide.setVisible(false);
    const ptx = Math.floor(w.player.x / T);
    const pty = Math.floor((w.player.y - 2) / T);
    const tgt = guideTarget(tgt0, ptx, pty);
    const cam = w.cameras.main;
    const wx = tgt.x * T + 8;
    const wy = tgt.y * T + 8;
    const sx = (wx - cam.worldView.x) * cam.zoom;
    const sy = (wy - cam.worldView.y) * cam.zoom;
    const { width: W, height: H } = this.scale;
    const op = outdoorPos(ptx, pty);
    const ot = outdoorPos(tgt0.x, tgt0.y);
    const dist = tgt.exit ? Math.round(Phaser.Math.Distance.Between(w.player.x, w.player.y, wx, wy) / T) : Math.round(Phaser.Math.Distance.Between(op.x, op.y, ot.x, ot.y)) + (tgt0.x >= OUT_W && !tgt.door ? 0 : 0);
    let label;
    if (tgt.exit) label = 'Keluar';
    else if (tgt.door) label = `Masuk ${ROOMS[tgt.door].name}`;
    else {
      const reg = regionAt(tgt.x, tgt.y);
      const rm = roomAt(tgt.x, tgt.y);
      label = rm ? ROOMS[rm].name : reg && state.discovered.includes(reg.name) ? reg.name : 'Tujuan';
    }
    label += ` · ${dist} m`;
    if (Phaser.Math.Distance.Between(w.player.x, w.player.y, wx, wy) < 2.5 * T) return this.guide.setVisible(false);
    this.guide.setVisible(true);
    const m = 34 * this.s;
    const inside = sx > m && sx < W - m && sy > m + 60 * this.s && sy < H - m;
    if (inside) {
      const bob = Math.sin(time / 180) * 4;
      this.guide.setPosition(sx, sy - 30 * this.s + bob);
      this.guideArrow.setRotation(Math.PI);
      this.guideText.setPosition(0, -34 * this.s);
    } else {
      const cx = W / 2;
      const cy = H / 2;
      const ang = Math.atan2(sy - cy, sx - cx);
      const rx = W / 2 - m;
      const ry = H / 2 - m;
      const k = Math.min(rx / Math.abs(Math.cos(ang) || 1e-6), ry / Math.abs(Math.sin(ang) || 1e-6));
      // jangan menutupi panel status & minimap di atas
      this.guide.setPosition(cx + Math.cos(ang) * k, Math.max(this.panelH + 40 * this.s, cy + Math.sin(ang) * k));
      this.guideArrow.setRotation(ang + Math.PI / 2);
      this.guideText.setPosition(-Math.cos(ang) * 30 * this.s, -Math.sin(ang) * 24 * this.s - 6 * this.s);
    }
    this.guideText.setText(label);
    this.guideArrow.setScale(1 + Math.sin(time / 200) * 0.08);
  }

  btnSmall(x, y, w, label, cb) {
    const s = this.s;
    const bg = this.add.rectangle(x, y, w, 20 * s, INK, 0.9).setStrokeStyle(1, 0x6c7bd6).setInteractive({ useHandCursor: true });
    this.txt(x, y, label, 9, '#ffd166', { fontStyle: 'bold' }).setOrigin(0.5);
    bg.on('pointerdown', cb);
    return bg;
  }

  onResize() {
    const reopenDialog = this.modal === 'dialog';
    this.closePanel(true);
    this.typeEvent?.remove();
    this.children.removeAll(true);
    this.build();
    if (reopenDialog) this.showPage();
  }

  resetJoystick() {
    this.joyId = null;
    controls.x = 0;
    controls.y = 0;
    this.joyBase?.setPosition(this.joyHome.x, this.joyHome.y).setAlpha(0.35);
    this.joyThumb?.setPosition(this.joyHome.x, this.joyHome.y).setAlpha(0.4);
  }

  quickUse(key) {
    const msg = useItem(key);
    if (!msg) return this.toast(`Tidak punya ${ITEMS[key].name}. ${key === 'ramuanMerah' ? 'Beli di Apotek atau rakit di bengkel.' : 'Rakit di bengkel.'}`);
    audio.sfx(msg.includes('penuh') ? 'fail' : 'heart', 0.6);
    this.toast(msg);
  }

  // ------------------------------------------------------------------ update HUD
  update(time) {
    this.dayText.setText(`Hari ${state.day} · ${timeText()}`);
    this.koinText.setText(`● ${state.koin}`);
    const setBar = (b, v, max, good) => {
      const r = Phaser.Math.Clamp(v / max, 0, 1);
      b.fill.width = this.barW * r;
      b.fill.fillColor = r > 0.5 ? good : r > 0.2 ? 0xffd166 : 0xff5d5d;
      b.label.setText(`${Math.round(v)}/${max}`);
    };
    setBar(this.batBar, state.battery, state.maxBattery, 0x3fd47a);
    setBar(this.hpBar, state.hp, state.maxHp, 0xff7aa8);
    Object.keys(this.invTexts).forEach((k) => this.invTexts[k].setText(String(state.inv[k])));
    this.weaponIcon.setFrame(currentWeapon().frame);
    const hasW = !!state.secret.wings;
    this.btnW.setVisible(hasW);
    this.btnWText.setVisible(hasW);
    if (hasW) this.btnW.setFillStyle(state.flying ? 0xfff2a8 : 0xffffff, 0.9);
    this.obj = objective();
    this.objective.setText(`MISI: ${this.obj.text}`);
    this.updateGuide(time);
    if (Math.floor(time / 500) !== this.lastAreaTick) {
      this.lastAreaTick = Math.floor(time / 500);
      this.refreshArea();
    }

    const m = state.minutes;
    let a = 0;
    if (m >= 18 * 60) a = Math.min(0.55, ((m - 18 * 60) / 180) * 0.55);
    else if (m < 6 * 60) a = 0.55;
    else if (m < 7 * 60) a = ((7 * 60 - m) / 60) * 0.25;
    this.night.fillAlpha = this.indoor ? Math.min(a, 0.12) : a;

    const g = this.mmOverlay;
    g.clear();
    const sc = this.mmScale;
    const w = this.world;
    if (!w?.player) return;
    if (!this.indoor) {
      w.aliens?.getChildren().forEach((al) => {
        if (al.x / T < OUT_W) g.fillStyle(0xff3b5d, 1).fillRect(this.mmX + (al.x / T) * sc - 1, this.mmY + (al.y / T) * sc - 1, 2, 2);
      });
    }
    if (this.obj.target && Math.floor(time / 350) % 2 === 0) {
      const t = outdoorPos(this.obj.target.x, this.obj.target.y);
      g.fillStyle(0xffd166, 1).fillRect(this.mmX + t.x * sc - sc * 1.5, this.mmY + t.y * sc - sc * 1.5, sc * 4, sc * 4);
    }
    if (w.dateMark) {
      const d = outdoorPos(Math.floor(w.dateMark.x / T), Math.floor(w.dateMark.y / T));
      g.fillStyle(0xff7aa8, 1).fillRect(this.mmX + d.x * sc - sc, this.mmY + d.y * sc - sc, sc * 3, sc * 3);
    }
    const pp = outdoorPos(Math.floor(w.player.x / T), Math.floor((w.player.y - 2) / T));
    g.fillStyle(0xffffff, 1).fillRect(this.mmX + pp.x * sc - sc * 1.5, this.mmY + pp.y * sc - sc * 1.5, sc * 3.5, sc * 3.5);
    g.lineStyle(1, 0x2b6bff, 1).strokeRect(this.mmX + pp.x * sc - sc * 1.5, this.mmY + pp.y * sc - sc * 1.5, sc * 3.5, sc * 3.5);
  }

  refreshPortrait() {
    if (!this.portrait) return;
    const c = getChar(state.active);
    const ps = 54 * this.s;
    this.portrait.setTexture(portraitFor(state.active)).setDisplaySize(ps, ps);
    this.portraitName.setText(c.name).setColor(c.color);
  }

  setHint(label) {
    this.lastHint = label;
    if (!label || this.modal) return this.hint.setVisible(false);
    this.hint.setText(`[E] ${label}`).setVisible(true);
  }

  toast(msg) {
    this.tweens.killTweensOf(this.toastText);
    this.toastText.setText(msg).setAlpha(1);
    this.tweens.add({ targets: this.toastText, alpha: 0, delay: 2600, duration: 500 });
  }

  pressAction() {
    if (this.modal === 'dialog') return this.advanceDialog();
    if (this.modal === 'map' || this.modal === 'egg') return this.closePanel();
    if (this.modal) return;
    if (this.time.now - (this.dialogClosedAt || 0) < 250) return;
    this.bus.emit('action');
  }

  setModal(m) {
    this.modal = m;
    controls.blocked = m !== null;
    if (m) {
      this.resetJoystick();
      this.hint.setVisible(false);
    } else this.setHint(this.lastHint);
  }

  // ------------------------------------------------------------------ dialog
  openDialog(pages) {
    if (this.modal === 'minigame') return;
    if (this.modal && this.modal !== 'dialog') this.closePanel(true);
    const wasOpen = this.modal === 'dialog';
    this.pages.push(...pages);
    if (!wasOpen) {
      this.setModal('dialog');
      this.showPage();
    }
  }

  showPage() {
    this.dialogBox?.destroy();
    const page = this.pages[0];
    if (!page) return;
    audio.sfx('blip', 0.5);
    const { width: w, height: h } = this.scale;
    const s = this.s;
    const bh = Math.min(110 * s, h * 0.4);
    const bx = 10;
    const by = h - bh - 10;
    const bw = w - 20;
    const c = getChar(page.who);
    const box = this.add.container(0, 0).setDepth(1000);
    const g = this.add.graphics();
    g.fillStyle(INK, 0.95).fillRoundedRect(bx, by, bw, bh, 12);
    g.lineStyle(3, Phaser.Display.Color.HexStringToColor(c.color).color, 1).strokeRoundedRect(bx, by, bw, bh, 12);
    const ps = bh - 20;
    const portrait = this.add.image(bx + 10 + ps / 2, by + bh / 2, portraitFor(page.who)).setDisplaySize(ps, ps);
    const name = this.txt(bx + ps + 24, by + 10, c.name, 14, c.color, { fontStyle: 'bold' });
    const body = this.txt(bx + ps + 24, by + 14 + 18 * s, '', 13, '#ffffff', { wordWrap: { width: bw - ps - 44 }, lineSpacing: 3 });
    const more = this.txt(bx + bw - 14, by + bh - 8, '▼', 12, '#ffd166').setOrigin(1, 1);
    this.tweens.add({ targets: more, alpha: 0.2, duration: 400, yoyo: true, repeat: -1 });
    box.add([g, portrait, name, body, more]);
    this.dialogBox = box;
    this.fullText = page.text;
    this.dialogBody = body;
    let i = 0;
    this.typing = true;
    this.typeEvent?.remove();
    this.typeEvent = this.time.addEvent({
      delay: 16,
      repeat: page.text.length - 1,
      callback: () => {
        i += 1;
        body.setText(page.text.slice(0, i));
        if (i >= page.text.length) this.typing = false;
      },
    });
  }

  advanceDialog() {
    if (this.typing) {
      this.typeEvent?.remove();
      this.dialogBody.setText(this.fullText);
      this.typing = false;
      return;
    }
    this.pages.shift();
    if (this.pages.length) return this.showPage();
    this.dialogBox?.destroy();
    this.dialogBox = null;
    this.dialogClosedAt = this.time.now;
    this.setModal(null);
    if (this.pendingConfirm) {
      const cfg = this.pendingConfirm;
      this.pendingConfirm = null;
      this.openConfirm(cfg);
    }
  }

  // ------------------------------------------------------------------ panel umum
  openPanel(kind, pw, ph) {
    this.closePanel(true);
    this.setModal(kind);
    audio.sfx('click', 0.5);
    const { width: w, height: h } = this.scale;
    pw = Math.min(pw, w - 20);
    ph = Math.min(ph, h - 16);
    const c = this.add.container(0, 0).setDepth(900);
    const dim = this.add.rectangle(0, 0, w, h, 0x000000, 0.6).setOrigin(0).setInteractive();
    const x0 = (w - pw) / 2;
    const y0 = (h - ph) / 2;
    const g = this.add.graphics();
    g.fillStyle(0x22263a, 1).fillRoundedRect(x0, y0, pw, ph, 14);
    g.lineStyle(3, 0x6c7bd6, 1).strokeRoundedRect(x0, y0, pw, ph, 14);
    c.add([dim, g]);
    this.panel = c;
    return { c, x0, y0, pw, ph, dim };
  }

  closePanel(silent = false) {
    if (this.panel) {
      this.panel.destroy();
      this.panel = null;
    }
    if (this.modal && !['dialog', 'minigame'].includes(this.modal)) this.setModal(null);
    if (!silent) this.setHint(this.lastHint);
  }

  button(c, x, y, w, h, label, color, enabled, cb, size = 12) {
    const bg = this.add.rectangle(x, y, w, h, enabled ? color : 0x4a4f62).setStrokeStyle(2, INK);
    const t = this.txt(x, y, label, size, enabled ? '#151823' : '#9aa0b0', { fontStyle: 'bold', align: 'center', wordWrap: { width: w - 6 } }).setOrigin(0.5);
    if (enabled) {
      bg.setInteractive({ useHandCursor: true });
      bg.on('pointerdown', () => {
        bg.setScale(0.95);
        audio.sfx('click', 0.6);
        this.time.delayedCall(80, cb);
      });
    }
    bg.label = t;
    c.add([bg, t]);
    return bg;
  }

  closeBtn(c, x0, y0, pw) {
    this.button(c, x0 + pw - 46 * this.s, y0 + 20 * this.s, 76 * this.s, 24 * this.s, 'TUTUP', 0xff8a8a, true, () => this.closePanel());
  }

  title(c, x0, y0, text) {
    c.add(this.txt(x0 + 16, y0 + 10, text, 16, '#ffd166', { fontStyle: 'bold' }));
  }

  pager(c, x0, by, page, pages, go) {
    const s = this.s;
    if (pages <= 1) return;
    this.button(c, x0 + 40 * s, by, 52 * s, 24 * s, '◀', 0x9aa8ff, page > 0, () => go(page - 1));
    c.add(this.txt(x0 + 110 * s, by, `${page + 1}/${pages}`, 12, '#c9cee0').setOrigin(0.5));
    this.button(c, x0 + 180 * s, by, 52 * s, 24 * s, '▶', 0x9aa8ff, page < pages - 1, () => go(page + 1));
  }

  // ------------------------------------------------------------------ peta besar
  openMap() {
    const { width: w, height: h } = this.scale;
    const s = this.s;
    const { c, x0, y0, pw, ph, dim } = this.openPanel('map', w - 16, h - 16);
    dim.on('pointerdown', () => this.closePanel());
    this.title(c, x0, y0, 'PETA NUSANTARA 2089');
    this.closeBtn(c, x0, y0, pw);
    const sc = Math.min((pw - 30) / OUT_W, (ph - 76 * s) / OUT_H);
    const mx = x0 + (pw - OUT_W * sc) / 2;
    const my = y0 + 38 * s;
    const img = this.add.image(mx, my, 'minimap2').setOrigin(0).setScale(sc).setInteractive();
    img.on('pointerdown', () => this.closePanel());
    c.add(img);
    const at = (p) => ({ x: mx + (p.x + 0.5) * sc, y: my + (p.y + 0.5) * sc });
    const mark = (p, t, color, size = 15) => {
      const q = at(outdoorPos(p.x, p.y));
      const m = this.txt(q.x, q.y, t, size, color, { fontStyle: 'bold', stroke: '#1b1624', strokeThickness: 4 }).setOrigin(0.5);
      c.add(m);
      return m;
    };
    REGIONS.forEach((r) => {
      const found = state.discovered.includes(r.name);
      mark({ x: (r.x0 + r.x1) / 2, y: (r.y0 + r.y1) / 2 }, found ? r.name : '???', found ? '#ffffff' : '#8a94b0', 10);
    });
    SPOTS.gates.forEach((gt) => !state.gates[gt.id] && mark({ x: gt.x + 0.5, y: gt.y + 0.5 }, '✖', '#ff8a8a', 12));
    mark({ x: ROOMS.markas.door.x, y: ROOMS.markas.door.y - 1 }, '⌂', '#3fd47a', 15);
    mark({ x: ROOMS.senjata.door.x - 2, y: ROOMS.senjata.door.y - 4 }, 'SENJATA', '#ffd166', 9);
    mark({ x: ROOMS.butik.door.x + 2, y: ROOMS.butik.door.y - 6 }, 'BUTIK', '#ff9cc2', 9);
    mark({ x: ROOMS.hangar.door.x, y: ROOMS.hangar.door.y - 3 }, state.gates.bandara ? '✈ GARUDA' : '✈ GARUDA (terkunci)', '#6ad8f0', 9);
    Object.entries(SPOTS.recruits).forEach(([id, p]) => !isUnlocked(id) && mark(p, '?', '#9aa8ff'));
    Object.values(state.quests).forEach((q) => {
      if (QUESTS[q.id] && QUESTS[q.id].type === 'find' && q.accepted && !q.done && !q.found) mark(findSpot(q), '★', '#ffd166', 14);
    });
    if (this.world.dateMark) mark({ x: Math.floor(this.world.dateMark.x / T), y: Math.floor(this.world.dateMark.y / T) }, '♥', '#ff7aa8', 16);
    const obj = objective();
    if (obj.target) {
      const ex = mark(obj.target, '!', '#ffd166', 18).setOrigin(0.5, 1);
      this.tweens.add({ targets: ex, y: ex.y - 5, duration: 400, yoyo: true, repeat: -1 });
    }
    const pl = this.world.player;
    const q = at(outdoorPos(Math.floor(pl.x / T), Math.floor((pl.y - 2) / T)));
    const me = this.add.image(q.x, q.y, portraitFor(state.active)).setDisplaySize(20 * s, 20 * s);
    const ring = this.add.circle(q.x, q.y, 12 * s).setStrokeStyle(2, 0xffffff);
    this.tweens.add({ targets: ring, scale: 1.5, alpha: 0, duration: 800, repeat: -1 });
    c.add([ring, me]);
    c.add(
      this.txt(x0 + pw / 2, y0 + ph - 10 * s, `Wajah = kamu · ! = misi utama · ⌂ = markas · SENJATA/BUTIK = toko · ✈ = hangar pesawat · ? = teman · ★ = barang hilang · ♥ = kencan · ✖ = gerbang tertutup · Wilayah: ${state.discovered.length}/${REGIONS.length} · Bangunan: ${state.roomsVisited.length}/${Object.keys(ROOMS).length}`, 9, '#c9cee0', {
        align: 'center',
        wordWrap: { width: pw - 20 },
      }).setOrigin(0.5, 1)
    );
  }

  // ------------------------------------------------------------------ jurnal
  openJournal(tab, page = 0) {
    const s = this.s;
    const { c, x0, y0, pw, ph } = this.openPanel('journal', 820 * s, 390 * s);
    this.title(c, x0, y0, 'JURNAL');
    this.closeBtn(c, x0, y0, pw);
    const tabs = [
      ['perisai', `PERISAI ${moduleCount()}/7`],
      ['tim', `TIM ${state.unlocked.length}/7`],
      ['warga', 'MISI WARGA'],
      ['teman', 'TEMAN'],
      ['tas', 'TAS'],
      ['kencan', '♥ HANA'],
      ['rahasia', '??? RAHASIA'],
    ];
    const tw = Math.min(104 * s, (pw - 190 * s) / tabs.length - 4);
    tabs.forEach(([id, label], i) => {
      this.button(c, x0 + 90 * s + i * (tw + 4) + tw / 2, y0 + 20 * s, tw, 22 * s, label, id === tab ? 0xffd166 : 0x9aa8ff, true, () => this.openJournal(id), 9);
    });
    const top = y0 + 40 * s;
    const area = ph - 48 * s;

    if (tab === 'perisai') {
      const sup = earthSupport();
      const col = sup >= GOOD_ENDING_SUPPORT ? '#3fd47a' : '#ffd166';
      c.add(this.txt(x0 + 16, top, `DUKUNGAN BUMI: ${sup}%  (butuh ${GOOD_ENDING_SUPPORT}% agar ending "semua selamat" bisa dipilih)`, 11, col, { fontStyle: 'bold' }));
      c.add(this.add.rectangle(x0 + 16, top + 18 * s, pw - 32, 7 * s, 0x2b2f3a).setOrigin(0, 0.5));
      c.add(this.add.rectangle(x0 + 16, top + 18 * s, (pw - 32) * (sup / 100), 7 * s, sup >= GOOD_ENDING_SUPPORT ? 0x3fd47a : 0xffd166).setOrigin(0, 0.5));
      c.add(this.add.rectangle(x0 + 16 + (pw - 32) * (GOOD_ENDING_SUPPORT / 100), top + 18 * s, 2, 12 * s, 0xffffff).setOrigin(0.5));
      c.add(this.txt(x0 + 16, top + 26 * s, supportParts().map(([n, v]) => `${n} +${Math.round(v)}`).join(' · '), 9, '#c9cee0', { wordWrap: { width: pw - 32 } }));
      if (!state.flags.proofGiven) {
        c.add(this.txt(x0 + 16, top + 60 * s, 'Proyek Perisai Bumi belum dimulai.\nBawa BUKTI alien kepada Walikota dulu!', 13, '#ffffff', { lineSpacing: 6 }));
        return;
      }
      const t2 = top + 50 * s;
      const rowH = (area - 56 * s) / 8;
      [...MODULES, GARUDA].forEach((comp, i) => {
        const y = t2 + i * rowH + rowH / 2;
        const isG = comp.id === 'garuda';
        const done = isG ? state.flags.garudaBuilt : state.modules[comp.id];
        const owner = getChar(comp.owner);
        const lack = missingFor(comp);
        let status;
        if (done) status = '✔ SELESAI';
        else if (isG && !state.flags.scientistsTaken) status = 'Belum diizinkan (menunggu kejadian penting...)';
        else if (lack.includes('owner')) status = `Butuh ${owner.name} bergabung`;
        else status = Object.entries(comp.cost).map(([k, v]) => `${ITEMS[k].name} ${Math.min(state.inv[k], v)}/${v}`).join(' · ') + (comp.needSupport ? ` · Dukungan ${state.supporters.length}/${comp.needSupport}` : '') + (isG ? ' · (rakit di Hangar)' : '');
        c.add([
          this.add.image(x0 + 26 * s, y, 'items', comp.frame).setScale(1.3 * s).setAlpha(done ? 1 : 0.6),
          this.txt(x0 + 44 * s, y - 7 * s, `${isG ? '✈' : i + 1}. ${comp.name} (${owner.name})`, 11, done ? '#3fd47a' : '#ffffff', { fontStyle: 'bold' }).setOrigin(0, 0.5),
          this.txt(x0 + 44 * s, y + 7 * s, status, 9, done ? '#3fd47a' : lack.length ? '#c9cee0' : '#ffd166', { wordWrap: { width: pw - 70 * s } }).setOrigin(0, 0.5),
        ]);
      });
    } else if (tab === 'tim') {
      const rowH = area / 7;
      CHARACTERS.forEach((ch, i) => {
        const y = top + i * rowH + rowH / 2;
        const on = isUnlocked(ch.id);
        const pic = this.add.image(x0 + 28 * s, y, portraitFor(ch.id)).setDisplaySize(rowH - 6, rowH - 6);
        if (!on) pic.setTint(0x202030);
        c.add([
          pic,
          this.txt(x0 + 28 * s + rowH / 2 + 8, y - 8 * s, on ? `${ch.name} · ${ch.role}` : '??? (belum ditemukan)', 12, on ? ch.color : '#9aa0b0', { fontStyle: 'bold' }).setOrigin(0, 0.5),
          this.txt(x0 + 28 * s + rowH / 2 + 8, y + 7 * s, on ? `${ch.skill}: ${ch.skillDesc}  ·  BOSS: ${ch.bossSkill}` : `Petunjuk: ${ch.unlockHint}`, 9, on ? '#c9cee0' : '#ffd166', { wordWrap: { width: pw - 90 * s } }).setOrigin(0, 0.5),
        ]);
      });
    } else if (tab === 'warga') {
      const list = QUEST_GIVERS.map((npc) => ({ npc, q: questOf(npc) })).filter((x) => x.q && (x.q.accepted || x.q.done));
      const offers = QUEST_GIVERS.filter((npc) => questOf(npc) && !questOf(npc).accepted).length;
      c.add(this.txt(x0 + 16, top, `Misi aktif: ${list.filter((x) => !x.q.done).length} · Tersedia (tanda ! di atas warga): ${offers} · Selesai total: ${state.questsDone}`, 10, '#c9cee0'));
      if (!list.length) c.add(this.txt(x0 + 16, top + 30 * s, 'Belum ada misi. Bicara dengan warga yang punya tanda "!" lalu pilih MISI.', 12, '#ffffff', { wordWrap: { width: pw - 40 } }));
      const per = 8;
      const pages = Math.max(1, Math.ceil(list.length / per));
      page = Phaser.Math.Clamp(page, 0, pages - 1);
      const rowH = Math.min(36 * s, (area - 50 * s) / per);
      list.slice(page * per, page * per + per).forEach(({ npc, q }, i) => {
        const y = top + 22 * s + i * rowH + rowH / 2;
        c.add([
          this.add.image(x0 + 26 * s, y, `${npc}_portrait`).setDisplaySize(rowH - 6, rowH - 6),
          this.txt(x0 + 26 * s + rowH / 2 + 8, y - 7 * s, `${q.title} · ${getChar(npc).name}`, 11, q.done ? '#3fd47a' : '#ffffff', { fontStyle: 'bold' }).setOrigin(0, 0.5),
          this.txt(x0 + 26 * s + rowH / 2 + 8, y + 7 * s, `${questProgress(npc)}  ·  Hadiah: ${rewardText(q.reward)}`, 9, q.done ? '#3fd47a' : '#ffd166').setOrigin(0, 0.5),
        ]);
      });
      this.pager(c, x0, y0 + ph - 18 * s, page, pages, (p) => this.openJournal('warga', p));
    } else if (tab === 'teman') {
      const ids = Object.keys(VILLAGERS).sort((a, b) => (state.friends[b] || 0) - (state.friends[a] || 0));
      c.add(this.txt(x0 + 16, top, `Pendukung Perisai Bumi: ${state.supporters.length} warga · 3 hati = pendukung · Ngobrol (+1/hari), Main (+2), Hadiah favorit (+3)`, 10, '#c9cee0', { wordWrap: { width: pw - 30 } }));
      const cols = 3;
      const per = 18;
      const pages = Math.ceil(ids.length / per);
      page = Phaser.Math.Clamp(page, 0, pages - 1);
      const cw = (pw - 30) / cols;
      const rh = Math.min(42 * s, (area - 60 * s) / (per / cols));
      ids.slice(page * per, page * per + per).forEach((id, i) => {
        const x = x0 + 15 + (i % cols) * cw;
        const y = top + 30 * s + Math.floor(i / cols) * rh;
        const ch = VILLAGERS[id];
        const hearts = Math.floor((state.friends[id] || 0) / 2);
        const sup = state.supporters.includes(id);
        c.add([
          this.add.image(x + 14 * s, y + 13 * s, `${id}_portrait`).setDisplaySize(26 * s, 26 * s),
          this.txt(x + 32 * s, y + 1 * s, `${ch.name}${sup ? ' ★' : ''}`, 9, sup ? '#3fd47a' : '#ffffff', { fontStyle: 'bold' }),
          this.txt(x + 32 * s, y + 14 * s, `${'♥'.repeat(hearts)}${'♡'.repeat(5 - hearts)}  suka: ${ch.likes.map((k) => ITEMS[k].name).join(', ')}`, 8, '#ff9cc2'),
        ]);
      });
      this.pager(c, x0, y0 + ph - 18 * s, page, pages, (p) => this.openJournal('teman', p));
    } else if (tab === 'rahasia') {
      const sec = state.secret;
      c.add(this.txt(x0 + 16, top + 4 * s, 'MISI RAHASIA: SAYAP LEGENDARIS', 15, '#fff2a8', { fontStyle: 'bold' }));
      if (!sec.hints.length) {
        c.add(this.txt(x0 + 16, top + 34 * s, 'Belum ada petunjuk...\nWarga kadang saling MENGOBROL kalau sedang berdekatan.\nBerdirilah di dekat mereka dan dengarkan baik-baik. Siapa tahu ada rahasia kota.', 12, '#ffffff', { lineSpacing: 6, wordWrap: { width: pw - 40 } }));
        return;
      }
      const lines = ['h1', 'h2', 'h3', 'h4', 'h5'].map((h) => (sec.hints.includes(h) ? `✦ ${HINT_TEXT[h]}` : '✧ ??? (petunjuk belum didengar)'));
      c.add(this.txt(x0 + 16, top + 32 * s, lines.join('\n'), 11, '#ffffff', { lineSpacing: 8, wordWrap: { width: pw - 40 } }));
      const st = sec.wings ? 'SAYAP LEGENDARIS DIMILIKI! Tekan SAYAP / [G] untuk terbang.' : `Bulu Malaikat: ${sec.feathers.length}/3`;
      c.add(this.txt(x0 + 16, y0 + ph - 30 * s, st, 13, sec.wings ? '#3fd47a' : '#ffd166', { fontStyle: 'bold' }));
      if (sec.wings) c.add(this.add.image(x0 + pw - 70 * s, y0 + ph - 60 * s, 'wings').setScale(2.5 * s));
    } else if (tab === 'kencan') {
      c.add(this.txt(x0 + 16, top + 4 * s, 'Giri ♥ Hana  —  Kisah Lintas Waktu', 16, '#ff9cc2', { fontStyle: 'bold' }));
      for (let i = 0; i < MAX_HEARTS; i++) c.add(this.add.image(x0 + 30 * s + i * 24 * s, top + 42 * s, 'items', i < state.date.hearts ? FRAME.heart : FRAME.heartEmpty).setScale(1.4 * s));
      const w = this.world;
      const type = w?.nextDateType ? w.nextDateType() : DATE_ORDER[0];
      const d = DATES[type];
      const today = state.date.lastDay === state.day;
      const lines = [
        `Kencan selesai: ${state.date.count}`,
        today ? 'Kalian sudah berkencan hari ini. Hana menunggu besok!' : `Kencan berikutnya: "${d.title}"`,
        today ? '' : `Waktu: ${d.whenText}. Main sebagai GIRI dan datangi penanda ♥ di peta.`,
        '',
        'Hadiah hati: 3 = Baju Pesta Giri & Hana · 6 = Liontin Waktu (+20 nyawa) · 9 = Janji di Bawah Bintang (bantuan saat melawan boss) · 12 = Belahan Jiwa (ending spesial)',
      ];
      c.add(this.txt(x0 + 16, top + 70 * s, lines.join('\n'), 11, '#ffffff', { wordWrap: { width: pw - 40 }, lineSpacing: 4 }));
    } else {
      const keys = Object.keys(ITEMS);
      const cols = 4;
      const cw = (pw - 30) / cols;
      const ch = Math.min(34 * s, (area - 78 * s) / Math.ceil(keys.length / cols));
      keys.forEach((k, i) => {
        const x = x0 + 15 + (i % cols) * cw;
        const y = top + 2 * s + Math.floor(i / cols) * ch;
        c.add([
          this.add.image(x + 12 * s, y + 11 * s, 'items', ITEMS[k].frame).setScale(1.3 * s),
          this.txt(x + 28 * s, y + 1 * s, ITEMS[k].name, 9, '#c9cee0'),
          this.txt(x + 28 * s, y + 12 * s, `x ${state.inv[k]}`, 11, '#ffffff', { fontStyle: 'bold' }),
        ]);
        if (ITEMS[k].use) {
          this.button(c, x + cw - 30 * s, y + 11 * s, 44 * s, 18 * s, 'PAKAI', 0x3fd47a, state.inv[k] > 0, () => {
            this.quickUse(k);
            this.openJournal('tas');
          }, 9);
        }
      });
      const y = top + 6 * s + Math.ceil(keys.length / cols) * ch;
      const carry = state.carry.length ? state.carry.join(', ') : '-';
      const wm = WEAPONS[state.equipped.m];
      const wf = WEAPONS[state.equipped.f];
      c.add(
        this.txt(
          x0 + 16,
          y,
          `● Koin: ${state.koin}   ★ Pendukung: ${state.supporters.length}   Alien: ${state.kills}   Easter egg: ${state.eggs.length}/${EGG_COUNT}   Wilayah: ${state.discovered.length}/${REGIONS.length}\nBarang misi dibawa: ${carry}\nSenjata cowok: ${wm.name}${wm.el ? ` (${ELEMENTS[wm.el].name})` : ''}   ·   Senjata cewek: ${wf.name}${wf.el ? ` (${ELEMENTS[wf.el].name})` : ''}`,
          10,
          '#ffd166',
          { lineSpacing: 4, wordWrap: { width: pw - 30 } }
        )
      );
    }
  }

  // ------------------------------------------------------------------ menu warga
  openNpc(npc) {
    const s = this.s;
    const ch = VILLAGERS[npc];
    if (!ch) return;
    const { c, x0, y0, pw, ph, dim } = this.openPanel('npc', 460 * s, 300 * s);
    dim.on('pointerdown', () => this.closePanel());
    const hearts = Math.floor((state.friends[npc] || 0) / 2);
    c.add(this.add.image(x0 + 44 * s, y0 + 48 * s, `${npc}_portrait`).setDisplaySize(64 * s, 64 * s));
    c.add(this.txt(x0 + 86 * s, y0 + 16 * s, ch.name, 15, ch.color, { fontStyle: 'bold' }));
    c.add(this.txt(x0 + 86 * s, y0 + 36 * s, ch.role, 10, '#c9cee0'));
    c.add(this.txt(x0 + 86 * s, y0 + 52 * s, `${'♥'.repeat(hearts)}${'♡'.repeat(5 - hearts)}${state.supporters.includes(npc) ? '  ★ Pendukung' : ''}`, 12, '#ff9cc2', { fontStyle: 'bold' }));
    this.closeBtn(c, x0, y0, pw);
    const q = questOf(npc);
    const day = state.day;
    const opts = [['» NGOBROL' + (state.daily.chat[npc] === day ? '' : ' (+♥)'), 'chat', true]];
    if (q) opts.push([q.done ? '✔ MISI SELESAI' : q.accepted ? `MISI: ${q.title}` : `! MISI BARU: ${q.title}`, 'quest', true]);
    const gameName = { rps: 'Suit', guess: 'Tebak Angka', reaction: 'Adu Refleks', catch: 'Tangkap', memory: 'Ingatan', timing: 'Tepat Waktu', fishing: 'Mancing' }[ch.game] || 'Main';
    opts.push([`» AJAK MAIN: ${gameName}${state.daily.play[npc] === day ? '' : ' (+koin)'}`, 'play', true]);
    const giftDone = state.daily.gift[npc] === day;
    opts.push([giftDone ? '» Hadiah sudah diberikan hari ini' : '» BERI HADIAH', 'gift', !giftDone && GIFTS.some((k) => state.inv[k] > 0)]);
    if (state.active === 'bayu' && !state.supporters.includes(npc)) opts.push(['» YAKINKAN (Bayu)', 'persuade', true]);
    const bh = 30 * s;
    const top = y0 + 92 * s;
    const gap = Math.min(bh + 6 * s, (ph - 100 * s) / opts.length);
    opts.forEach(([label, act, on], i) => {
      this.button(c, x0 + pw / 2, top + i * gap + bh / 2, pw - 40 * s, bh, label, act === 'quest' && q && !q.accepted ? 0xffd166 : 0x9aa8ff, on, () => {
        if (act === 'gift') return this.openGiftPicker(npc);
        this.closePanel();
        this.bus.emit('npcAction', { npc, act });
      }, 11);
    });
  }

  openGiftPicker(npc) {
    const s = this.s;
    const ch = VILLAGERS[npc];
    const { c, x0, y0, pw } = this.openPanel('npc', 480 * s, 260 * s);
    this.title(c, x0, y0, `HADIAH UNTUK ${ch.name.toUpperCase()}`);
    this.closeBtn(c, x0, y0, pw);
    c.add(this.txt(x0 + 16, y0 + 36 * s, `Kesukaan: ${ch.likes.map((k) => ITEMS[k].name).join(', ')} (♥ ekstra!)`, 10, '#ff9cc2'));
    const owned = GIFTS.filter((k) => state.inv[k] > 0);
    const cols = 4;
    const cw = (pw - 30) / cols;
    owned.forEach((k, i) => {
      const x = x0 + 15 + (i % cols) * cw + cw / 2;
      const y = y0 + 80 * s + Math.floor(i / cols) * 56 * s;
      const liked = ch.likes.includes(k);
      const b = this.button(c, x, y, cw - 10, 48 * s, `${ITEMS[k].name}\nx${state.inv[k]}${liked ? ' ♥' : ''}`, liked ? 0xff9cc2 : 0x9aa8ff, true, () => {
        this.closePanel();
        this.bus.emit('npcAction', { npc, act: 'gift', item: k });
      }, 9);
      b.label.setY(y + 6 * s);
      c.add(this.add.image(x, y - 12 * s, 'items', ITEMS[k].frame).setScale(1.2 * s));
    });
    if (!owned.length) c.add(this.txt(x0 + 16, y0 + 80 * s, 'Kamu tidak punya barang untuk dijadikan hadiah.\nBeli bunga, kue, atau es krim di toko!', 12, '#ffffff'));
  }

  // ------------------------------------------------------------------ bengkel
  openCraft(page = 0) {
    const s = this.s;
    const { c, x0, y0, pw, ph } = this.openPanel('craft', 640 * s, 360 * s);
    this.title(c, x0, y0, 'BENGKEL MARKAS REWIRE');
    this.closeBtn(c, x0, y0, pw);
    const list = RECIPES.filter((r) => r.show());
    const rowH = 54 * s;
    const perPage = Math.max(1, Math.floor((ph - 104 * s) / rowH));
    const pages = Math.ceil(list.length / perPage);
    page = Phaser.Math.Clamp(page, 0, pages - 1);
    list.slice(page * perPage, page * perPage + perPage).forEach((r, i) => {
      const ry = y0 + 42 * s + i * rowH;
      const done = r.module && state.modules[r.module];
      const lack = missingFor(r);
      const can = !done && lack.length === 0;
      let costStr = Object.entries(r.cost).map(([k, v]) => `${ITEMS[k].name} ${state.inv[k]}/${v}`).join(' · ');
      if (r.needSupport) costStr += ` · Dukungan ${state.supporters.length}/${r.needSupport}`;
      if (lack.includes('owner')) costStr = `Terkunci: butuh ${getChar(r.owner).name} bergabung`;
      c.add([
        this.add.image(x0 + 28 * s, ry + rowH / 2 - 4, 'items', r.frame).setScale(2 * s),
        this.txt(x0 + 54 * s, ry, r.module ? `${r.name}  (${getChar(r.owner).name})` : r.name, 13, '#ffffff', { fontStyle: 'bold' }),
        this.txt(x0 + 54 * s, ry + 17 * s, r.desc, 10, '#aab0c4', { wordWrap: { width: pw - 190 * s } }),
        this.txt(x0 + 54 * s, ry + 31 * s, costStr, 10, done || can ? '#3fd47a' : '#ff9a9a', { wordWrap: { width: pw - 190 * s } }),
      ]);
      this.button(c, x0 + pw - 62 * s, ry + rowH / 2 - 6, 100 * s, 30 * s, done ? 'TERPASANG' : 'RAKIT', 0x3fd47a, can, () => this.craft(r, page));
    });
    const by = y0 + ph - 22 * s;
    this.pager(c, x0, by, page, pages, (p) => this.openCraft(p));
    if (!state.flags.proofGiven) c.add(this.txt(x0 + pw - 16, by, 'Modul Perisai muncul setelah Walikota percaya', 9, '#8a94b0').setOrigin(1, 0.5));
  }

  async craft(r, page) {
    if (missingFor(r).length) return;
    if (r.give) {
      Object.entries(r.cost).forEach(([k, v]) => (state.inv[k] -= v));
      Object.entries(r.give).forEach(([k, v]) => {
        const amount = k === 'baterai' && state.active === 'giri' ? v * 2 : v;
        state.inv[k] += amount;
        audio.sfx('success', 0.6);
        this.toast(`Berhasil merakit ${amount} ${ITEMS[k].name}!${amount > v ? ' (Rakit Kilat Giri)' : ''}`);
      });
      saveGame();
      return this.openCraft(page);
    }
    // modul perisai: minigame merakit (Giri punya zona lebih lebar)
    this.closePanel(true);
    const res = await this.world.playGame({ type: 'timing', title: `RAKIT ${r.name.toUpperCase()}`, hits: 3, zone: state.active === 'giri' ? 0.28 : 0.16, sfx: 'zap', image: 'items', frame: r.frame });
    if (!res.success) return this.toast(res.cancelled ? 'Perakitan dibatalkan.' : 'Perakitan gagal! Bahan tidak hilang, coba lagi. (Giri lebih ahli merakit)');
    Object.entries(r.cost).forEach(([k, v]) => (state.inv[k] -= v));
    state.modules[r.module] = true;
    saveGame();
    this.bus.emit('moduleBuilt', r.module);
  }

  // ------------------------------------------------------------------ toko senjata & baju
  openShop(shop, page = 0) {
    const s = this.s;
    const { c, x0, y0, pw, ph } = this.openPanel('shop', 680 * s, 370 * s);
    this.title(c, x0, y0, shop === 'weapon' ? 'TOKO SENJATA ELEMEN OPA UCOK' : 'BUTIK TANTE MIRNA');
    this.closeBtn(c, x0, y0, pw);
    c.add(this.txt(x0 + pw - 100 * s, y0 + 12, `● ${state.koin} koin`, 12, '#ffd166', { fontStyle: 'bold' }).setOrigin(1, 0));
    const list = shopItems(shop);
    const rowH = 44 * s;
    const perPage = Math.max(1, Math.floor((ph - 90 * s) / rowH));
    const pages = Math.ceil(list.length / perPage);
    page = Phaser.Math.Clamp(page, 0, pages - 1);
    list.slice(page * perPage, page * perPage + perPage).forEach((it, i) => {
      const ry = y0 + 44 * s + i * rowH;
      const w = WEAPONS[it.id];
      const equipped = it.kind === 'weapon' && state.equipped[w.gender] === it.id;
      const el = w?.el ? ELEMENTS[w.el] : null;
      c.add([
        this.add.image(x0 + 28 * s, ry + rowH / 2 - 2, 'items', it.frame).setScale(2 * s),
        this.txt(x0 + 54 * s, ry + 2, `${it.name}${it.price ? `  ·  ${it.price} koin` : ''}${it.cost ? ` + ${costText(it.cost)}` : ''}`, 12, el ? el.hex : '#ffffff', { fontStyle: 'bold' }),
        this.txt(x0 + 54 * s, ry + 18 * s, it.desc, 9, '#aab0c4', { wordWrap: { width: pw - 200 * s } }),
      ]);
      if (it.owned) {
        if (it.kind === 'weapon') {
          this.button(c, x0 + pw - 62 * s, ry + rowH / 2 - 2, 104 * s, 28 * s, equipped ? 'DIPAKAI' : 'PAKAI', 0x9aa8ff, !equipped, () => {
            state.equipped[w.gender] = it.id;
            saveGame();
            this.toast(`${it.name} dipakai oleh semua karakter ${w.gender === 'm' ? 'cowok' : 'cewek'}.`);
            this.openShop(shop, page);
          });
        } else {
          this.button(c, x0 + pw - 62 * s, ry + rowH / 2 - 2, 104 * s, 28 * s, 'DIMILIKI', 0x9aa8ff, false, () => {});
        }
      } else {
        this.button(c, x0 + pw - 62 * s, ry + rowH / 2 - 2, 104 * s, 28 * s, 'BELI', 0x3fd47a, canAfford(it), () => {
          state.koin -= it.price;
          Object.entries(it.cost || {}).forEach(([k, v]) => (state.inv[k] -= v));
          if (it.kind === 'weapon') {
            state.weaponsOwned.push(it.id);
            state.equipped[w.gender] = it.id;
          } else state.outfitsOwned.push(it.id);
          audio.sfx('coin');
          saveGame();
          this.toast(it.kind === 'weapon' ? `${it.name} dibeli dan langsung dipakai!` : `${it.name} dibeli! Ganti baju di menu TIM.`);
          this.openShop(shop, page);
        });
      }
    });
    const by = y0 + ph - 20 * s;
    this.pager(c, x0, by, page, pages, (p) => this.openShop(shop, p));
    c.add(this.txt(x0 + pw - 16, by, 'Koin: misi warga, main bersama warga, arcade & alien', 9, '#8a94b0').setOrigin(1, 0.5));
  }

  // toko barang (kopi, kue, ramuan, es krim)
  openGoods(key) {
    const s = this.s;
    const shop = GOODS[key];
    const { c, x0, y0, pw, ph } = this.openPanel('shop', 480 * s, 260 * s);
    this.title(c, x0, y0, shop.title);
    this.closeBtn(c, x0, y0, pw);
    c.add(this.txt(x0 + 16, y0 + 36 * s, `● ${state.koin} koin`, 12, '#ffd166', { fontStyle: 'bold' }));
    const rowH = Math.min(48 * s, (ph - 80 * s) / shop.items.length);
    shop.items.forEach(([k, price], i) => {
      const y = y0 + 64 * s + i * rowH + rowH / 2;
      c.add([
        this.add.image(x0 + 30 * s, y, 'items', ITEMS[k].frame).setScale(2 * s),
        this.txt(x0 + 56 * s, y - 8 * s, `${ITEMS[k].name}  ·  ${price} koin`, 12, '#ffffff', { fontStyle: 'bold' }),
        this.txt(x0 + 56 * s, y + 7 * s, `Dimiliki: ${state.inv[k]}${ITEMS[k].use ? `  ·  ${ITEMS[k].use}` : GIFTS.includes(k) ? '  ·  bisa jadi hadiah warga' : ''}`, 9, '#aab0c4'),
      ]);
      this.button(c, x0 + pw - 60 * s, y, 96 * s, 28 * s, 'BELI', 0x3fd47a, state.koin >= price, () => {
        state.koin -= price;
        state.inv[k] += 1;
        audio.sfx('coin');
        saveGame();
        this.openGoods(key);
      });
    });
  }

  // ------------------------------------------------------------------ easter egg
  openEgg(id) {
    const s = this.s;
    const e = EGGS[id];
    const { c, x0, y0, pw, ph, dim } = this.openPanel('egg', 520 * s, 360 * s);
    dim.on('pointerdown', () => this.closePanel());
    this.title(c, x0, y0, `??? ${e.title}`);
    this.closeBtn(c, x0, y0, pw);
    const img = this.add.image(x0 + pw / 2, y0 + 44 * s, e.image, e.frame).setOrigin(0.5, 0);
    img.setScale(Math.min((pw - 60) / img.width, (ph * 0.45) / img.height, 4 * s));
    c.add(img);
    if (id === 'miring') this.tweens.add({ targets: img, angle: 2, duration: 2000, yoyo: true, repeat: -1 });
    c.add(this.txt(x0 + pw / 2, y0 + ph * 0.62, e.text, 11, '#ffffff', { align: 'center', wordWrap: { width: pw - 40 } }).setOrigin(0.5, 0));
    if (e.rickroll) {
      this.button(c, x0 + pw / 2, y0 + ph - 26 * s, 200 * s, 30 * s, '▶ PUTAR', 0xff5d5d, true, () => {
        this.closePanel();
        this.setModal('minigame');
        this.scene.launch('Rickroll', { onDone: () => this.setModal(null) });
        this.scene.bringToTop('Rickroll');
      });
    }
    c.add(this.txt(x0 + 16, y0 + ph - 12 * s, `Easter egg ditemukan: ${state.eggs.length}/${EGG_COUNT}`, 9, '#8a94b0').setOrigin(0, 0.5));
  }

  // ------------------------------------------------------------------ pengaturan
  openSettings() {
    const s = this.s;
    const { c, x0, y0, pw, ph } = this.openPanel('settings', 420 * s, 260 * s);
    this.title(c, x0, y0, 'PENGATURAN');
    this.closeBtn(c, x0, y0, pw);
    this.slider(c, x0 + 24 * s, y0 + 70 * s, pw - 48 * s, 'Volume Musik', audio.settings.music, (v) => audio.setMusicVolume(v));
    this.slider(c, x0 + 24 * s, y0 + 130 * s, pw - 48 * s, 'Volume Efek Suara', audio.settings.sfx, (v) => {
      audio.setSfxVolume(v);
      audio.sfx('blip');
    });
    this.button(c, x0 + pw / 2, y0 + ph - 30 * s, 220 * s, 30 * s, 'SIMPAN & KE JUDUL', 0xffd166, true, () => {
      saveGame();
      this.closePanel();
      this.scene.stop('World');
      this.scene.stop('UI');
      this.scene.start('Title');
    });
  }

  slider(c, x, y, w, label, value, onChange) {
    const s = this.s;
    const t = this.txt(x, y - 24 * s, '', 12, '#ffffff', { fontStyle: 'bold' });
    const track = this.add.rectangle(x, y, w, 8 * s, 0x3a3f4c).setOrigin(0, 0.5).setInteractive({ useHandCursor: true });
    const fill = this.add.rectangle(x, y, w * value, 8 * s, 0xffd166).setOrigin(0, 0.5);
    const knob = this.add.circle(x + w * value, y, 11 * s, 0xffffff).setStrokeStyle(2, INK).setInteractive({ useHandCursor: true, draggable: true });
    const set = (v) => {
      v = Phaser.Math.Clamp(v, 0, 1);
      fill.width = w * v;
      knob.x = x + w * v;
      t.setText(`${label}: ${Math.round(v * 100)}%`);
      return v;
    };
    set(value);
    track.on('pointerdown', (p) => onChange(set((p.x - x) / w)));
    knob.on('drag', (p) => onChange(set((p.x - x) / w)));
    c.add([t, track, fill, knob]);
  }

  // ------------------------------------------------------------------ menu tim (pilih karakter + ganti baju)
  openTeam() {
    const s = this.s;
    const { c, x0, y0, pw, ph } = this.openPanel('team', 680 * s, 350 * s);
    this.title(c, x0, y0, 'PILIH KARAKTER');
    this.closeBtn(c, x0, y0, pw);
    let selected = state.active;
    const n = CHARACTERS.length;
    const size = Math.min((pw - 40) / n - 8, 66 * s, ph - 220 * s);
    const gap = (pw - 32 - size * n) / (n - 1);
    const py = y0 + 48 * s + size / 2;
    const frames = {};
    const imgs = {};
    const detail = this.add.container(0, 0);
    c.add(detail);
    const select = (id) => {
      selected = id;
      detail.removeAll(true);
      const ch = getChar(id);
      const on = isUnlocked(id);
      Object.entries(frames).forEach(([fid, f]) => f.setStrokeStyle(3, fid === id ? 0xffd166 : 0x3a4060));
      const ty = py + size / 2 + 22 * s;
      detail.add(this.txt(x0 + 18, ty, on ? `${ch.name} · ${ch.role}` : '??? · Belum ditemukan', 14, on ? ch.color : '#9aa0b0', { fontStyle: 'bold' }));
      detail.add(this.txt(x0 + 18, ty + 20 * s, on ? `Skill: ${ch.skill} — ${ch.skillDesc}\nSkill BOSS: ${ch.bossSkill}` : `Petunjuk: ${ch.unlockHint}`, 10, '#e9ecf5', { wordWrap: { width: pw - 36 }, lineSpacing: 3 }));
      if (on) {
        const list = outfitsFor(id);
        const cur = state.outfit[id] || 'default';
        const oy = ty + 70 * s;
        detail.add(this.txt(x0 + 18, oy - 8 * s, `BAJU: ${outfitName(id, cur)}  (${list.length} dimiliki)`, 11, '#ffd166', { fontStyle: 'bold' }));
        const w = WEAPONS[state.equipped[genderOf(id)]];
        detail.add(this.txt(x0 + 18, oy + 10 * s, `SENJATA: ${w.name}${w.el ? ` [${ELEMENTS[w.el].name}]` : ''} (${w.type === 'melee' ? 'jarak dekat' : 'tembak'}, kekuatan ${w.dmg})`, 10, w.el ? ELEMENTS[w.el].hex : '#c9cee0'));
        if (list.length > 1) {
          const b = this.button(detail, x0 + pw - 110 * s, oy, 160 * s, 26 * s, 'GANTI BAJU ▶', 0xff9cc2, true, () => {
            const next = list[(list.indexOf(cur) + 1) % list.length];
            state.outfit[id] = next;
            saveGame();
            imgs[id].setTexture(portraitFor(id)).setDisplaySize(size, size);
            if (id === state.active) {
              this.bus.emit('outfitChanged');
              this.refreshPortrait();
            }
            select(id);
          });
          detail.add([b, b.label]);
        }
      }
      const pb = this.button(detail, x0 + pw / 2, y0 + ph - 22 * s, 140 * s, 28 * s, on ? 'PILIH' : 'TERKUNCI', 0x3fd47a, on, () => {
        this.closePanel();
        this.bus.emit('switchTo', selected);
      });
      detail.add([pb, pb.label]);
    };
    CHARACTERS.forEach((ch, i) => {
      const x = x0 + 16 + size / 2 + i * (size + gap);
      const on = isUnlocked(ch.id);
      const f = this.add.rectangle(x, py, size + 6, size + 6, INK).setInteractive({ useHandCursor: true });
      const img = this.add.image(x, py, portraitFor(ch.id)).setDisplaySize(size, size);
      imgs[ch.id] = img;
      if (!on) img.setTint(0x1a1a28);
      const items = [f, img];
      if (!on) items.push(this.txt(x, py, '?', 22, '#9aa8ff', { fontStyle: 'bold' }).setOrigin(0.5));
      if (ch.id === state.active) items.push(this.txt(x, py + size / 2 + 3, 'AKTIF', 9, '#3fd47a', { fontStyle: 'bold' }).setOrigin(0.5, 0));
      f.on('pointerdown', () => select(ch.id));
      frames[ch.id] = f;
      c.add(items);
    });
    select(selected);
  }

  // ------------------------------------------------------------------ konfirmasi
  openConfirm({ text, event, payload }) {
    const s = this.s;
    const { c, x0, y0, pw, ph } = this.openPanel('confirm', 400 * s, 170 * s);
    c.add(this.txt(x0 + pw / 2, y0 + 18 * s, text, 13, '#ffffff', { align: 'center', wordWrap: { width: pw - 30 } }).setOrigin(0.5, 0));
    this.button(c, x0 + pw / 2 - 74 * s, y0 + ph - 28 * s, 120 * s, 32 * s, 'YA', 0x3fd47a, true, () => {
      this.closePanel();
      this.bus.emit(event, payload);
    });
    this.button(c, x0 + pw / 2 + 74 * s, y0 + ph - 28 * s, 120 * s, 32 * s, 'TIDAK', 0xff8a8a, true, () => this.closePanel());
  }
}
