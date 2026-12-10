import Phaser from 'phaser';

// Efek visual elemen (partikel, tebasan, petir, cincin). Dipakai di WorldScene & BossScene.
const PRESET = {
  fire: { tex: 'fx_dot', tint: [0xff6a1f, 0xffa020, 0xffd23f], speed: [20, 70], gy: -90, life: 520, scale: 0.7 },
  water: { tex: 'fx_dot', tint: [0x3a9ae0, 0x6ab8f0, 0xd0f0ff], speed: [60, 150], gy: 220, life: 460, scale: 0.6 },
  thunder: { tex: 'fx_px', tint: [0xfff2a8, 0xffe14a, 0xffffff], speed: [90, 220], gy: 0, life: 220, scale: 1.2 },
  earth: { tex: 'fx_px', tint: [0xb08a4a, 0x8a6a3a, 0xd0a860], speed: [50, 140], gy: 320, life: 520, scale: 1.4 },
  wind: { tex: 'fx_dot', tint: [0xb0ffd8, 0xe0fff0], speed: [110, 220], gy: 0, life: 320, scale: 0.45 },
  ice: { tex: 'fx_px', tint: [0x9ad8ff, 0xd0f0ff, 0xffffff], speed: [20, 90], gy: 40, life: 650, scale: 1.3 },
  poison: { tex: 'fx_dot', tint: [0x7ad04a, 0xb0ff80, 0x3f8a35], speed: [10, 45], gy: -40, life: 750, scale: 0.55 },
  plasma: { tex: 'fx_dot', tint: [0xff5dc8, 0x6ad8f0, 0xffffff], speed: [60, 170], gy: 0, life: 480, scale: 0.6 },
  hit: { tex: 'fx_px', tint: [0xffffff, 0xfff2a8], speed: [60, 150], gy: 0, life: 200, scale: 1 },
  alien: { tex: 'fx_px', tint: [0xb060e0, 0x8a4ad0, 0xff5dc8], speed: [40, 130], gy: 60, life: 450, scale: 1.5 },
  heal: { tex: 'fx_dot', tint: [0x3fd47a, 0xb0ffb0, 0xffffff], speed: [10, 40], gy: -70, life: 800, scale: 0.6 },
  spark: { tex: 'fx_soft', tint: [0xffd166, 0xffffff], speed: [10, 40], gy: 0, life: 400, scale: 0.8 },
};

export class FX {
  constructor(scene, depth = 10006) {
    this.scene = scene;
    this.depth = depth;
    this.emitters = {};
    Object.entries(PRESET).forEach(([k, p]) => {
      this.emitters[k] = scene.add
        .particles(0, 0, p.tex, {
          lifespan: p.life,
          speed: { min: p.speed[0], max: p.speed[1] },
          gravityY: p.gy,
          scale: { start: p.scale, end: 0 },
          alpha: { start: 1, end: 0 },
          tint: p.tint,
          emitting: false,
          blendMode: k === 'earth' || k === 'alien' ? 'NORMAL' : 'ADD',
        })
        .setDepth(depth);
    });
  }

  burst(kind, x, y, n = 12) {
    const e = this.emitters[kind] || this.emitters.hit;
    e.explode(n, x, y);
  }

  // tebasan melengkung berwarna (untuk senjata jarak dekat)
  slash(x, y, angle, radius, color, wide = false) {
    const g = this.scene.add.graphics().setDepth(this.depth);
    const span = wide ? 1.5 : 1.1;
    g.lineStyle(5, color, 0.85).beginPath().arc(x, y, radius, angle - span, angle + span).strokePath();
    g.lineStyle(2, 0xffffff, 0.9).beginPath().arc(x, y, radius - 2, angle - span * 0.8, angle + span * 0.8).strokePath();
    this.scene.tweens.add({ targets: g, alpha: 0, duration: 220, onComplete: () => g.destroy() });
    return g;
  }

  ring(x, y, radius, color, duration = 320, thick = 3) {
    const r = this.scene.add.circle(x, y, 4, color, 0).setStrokeStyle(thick, color, 0.9).setDepth(this.depth);
    this.scene.tweens.add({ targets: r, radius, alpha: 0, duration, onComplete: () => r.destroy() });
    return r;
  }

  // petir zig-zag dari a ke b
  lightning(ax, ay, bx, by, color = 0xfff2a8) {
    const g = this.scene.add.graphics().setDepth(this.depth);
    const pts = [[ax, ay]];
    const n = 6;
    for (let i = 1; i < n; i++) {
      const t = i / n;
      pts.push([ax + (bx - ax) * t + Phaser.Math.Between(-6, 6), ay + (by - ay) * t + Phaser.Math.Between(-6, 6)]);
    }
    pts.push([bx, by]);
    g.lineStyle(3, color, 1);
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    pts.forEach((p) => g.lineTo(p[0], p[1]));
    g.strokePath();
    g.lineStyle(1, 0xffffff, 1);
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    pts.forEach((p) => g.lineTo(p[0], p[1]));
    g.strokePath();
    this.scene.tweens.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() });
  }

  // retakan tanah untuk palu bumi
  quake(x, y, radius) {
    const g = this.scene.add.graphics().setDepth(2);
    g.lineStyle(2, 0x5a4028, 0.9);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + Math.random() * 0.4;
      g.beginPath();
      g.moveTo(x, y);
      let cx = x;
      let cy = y;
      for (let k = 1; k <= 3; k++) {
        cx = x + Math.cos(a + Phaser.Math.FloatBetween(-0.3, 0.3)) * (radius * k) / 3;
        cy = y + Math.sin(a + Phaser.Math.FloatBetween(-0.3, 0.3)) * (radius * k) / 3;
        g.lineTo(cx, cy);
      }
      g.strokePath();
    }
    this.scene.tweens.add({ targets: g, alpha: 0, duration: 900, delay: 300, onComplete: () => g.destroy() });
    this.burst('earth', x, y, 20);
    this.ring(x, y, radius, 0xb08a4a, 380, 4);
  }

  // genangan api yang menyala sebentar (visual)
  flame(x, y, life = 1800) {
    const f = this.scene.add.image(x, y, 'fx_soft').setTint(0xff6a1f).setDepth(y).setScale(1.2).setBlendMode('ADD');
    const ev = this.scene.time.addEvent({ delay: 180, repeat: Math.floor(life / 180), callback: () => this.emitters.fire.explode(2, x + Phaser.Math.Between(-4, 4), y - 2) });
    this.scene.tweens.add({ targets: f, alpha: 0.2, scale: 0.6, duration: life, onComplete: () => { f.destroy(); ev.remove(); } });
  }
}

// warna tint status
export const STATUS_TINT = { freeze: 0x9ad8ff, burn: 0xffa060, poison: 0x9ae060, slow: 0x6ab8f0, stun: 0xd0a860 };
