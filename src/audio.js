// Pengelola musik & efek suara. Volume disimpan di localStorage dan bisa diatur dari menu PENGATURAN.
// Catatan: musik TIDAK memakai tween milik scene (scene bisa dijeda saat minigame), jadi
// pergantian lagu langsung mematikan semua musik lama agar tidak ada suara "nyangkut".
const KEY = 'rewire2_settings';

export const MUSIC = ['title', 'title2', 'village', 'city', 'night', 'battle', 'hope', 'dark', 'friend', 'date', 'ending', 'minigame', 'boss', 'space', 'sad', 'party', 'snow'];
export const SFX = [
  'pickup', 'coin', 'click', 'blip', 'key', 'success', 'fail', 'hit', 'hurt', 'swing', 'laser', 'alien_die',
  'lift', 'rumble', 'portal', 'explosion', 'heart', 'alarm', 'zap', 'splash', 'chop', 'door',
  'fire', 'water', 'wind', 'ice', 'boost', 'roar', 'shield', 'quake',
];

export const audio = {
  game: null,
  music: null,
  musicKey: null, // lagu yang SEHARUSNYA diputar (tetap diingat walau volume 0)
  settings: { music: 0.6, sfx: 0.8 },

  init(game) {
    this.game = game;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) Object.assign(this.settings, JSON.parse(raw));
    } catch (e) {
      /* abaikan */
    }
  },

  save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.settings));
    } catch (e) {
      /* abaikan */
    }
  },

  // matikan SEMUA musik yang sedang berbunyi (kecuali `keep`)
  killMusic(keep = null) {
    if (!this.game) return;
    this.game.sound.sounds
      .filter((s) => s.key && s.key.startsWith('music_') && s !== keep)
      .forEach((s) => {
        s.stop();
        s.destroy();
      });
  },

  playMusic(key) {
    if (!this.game) return;
    if (this.musicKey === key && (this.music?.isPlaying || this.settings.music <= 0)) return;
    this.musicKey = key;
    this.killMusic();
    this.music = null;
    if (!key || this.settings.music <= 0 || !this.game.cache.audio.exists(`music_${key}`)) return;
    const m = this.game.sound.add(`music_${key}`, { loop: true, volume: this.settings.music });
    m.play();
    this.music = m;
  },

  stopMusic() {
    this.musicKey = null;
    this.killMusic();
    this.music = null;
  },

  sfx(key, vol = 1) {
    if (!this.game || this.settings.sfx <= 0) return;
    if (!this.game.cache.audio.exists(`sfx_${key}`)) return;
    this.game.sound.play(`sfx_${key}`, { volume: Math.min(1, this.settings.sfx * vol) });
  },

  setMusicVolume(v) {
    this.settings.music = Math.max(0, Math.min(1, v));
    this.save();
    if (this.settings.music <= 0) {
      // bisu total: hentikan semua musik
      this.killMusic();
      this.music = null;
      return;
    }
    if (this.music) this.music.setVolume(this.settings.music);
    else if (this.musicKey) {
      const k = this.musicKey;
      this.musicKey = null;
      this.playMusic(k);
    }
  },

  setSfxVolume(v) {
    this.settings.sfx = Math.max(0, Math.min(1, v));
    this.save();
  },
};
