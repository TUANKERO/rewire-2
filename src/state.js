// Semua data permainan yang disimpan (save game) ada di sini.
const SAVE_KEY = 'rewire2_save_v1';
const ENDING_KEY = 'rewire2_endings'; // ending yang pernah dilihat (tetap ada walau main baru)

export const START_TEAM = ['giri', 'hana'];
export const GOOD_ENDING_SUPPORT = 70; // Dukungan Bumi minimal untuk ending "semua selamat"

const defaultState = () => ({
  day: 1,
  minutes: 8 * 60, // jam 08:00
  battery: 100, // energi tim (untuk memungut & skill)
  maxBattery: 100,
  hp: 100, // nyawa tim
  maxHp: 100,
  koin: 30,
  inv: {
    kabel: 0, besi: 0, chip: 0, baterai: 0, dongkrak: 0, dataVorrath: 0, plasma: 0, petaBintang: 0,
    herbal: 0, serum: 0, titanium: 0, arsip: 0, kayu: 0, kain: 0, ikan: 0, kopi: 0,
    kristalEs: 0, kerang: 0, baut: 0, bunga: 0, kue: 0, esKrim: 0, ramuanMerah: 1, ramuanBiru: 1,
    rekaman: 0, intiVorrath: 0,
  },
  carry: [], // barang misi yang sedang dibawa
  active: 'giri',
  unlocked: [...START_TEAM],
  pos: null, // posisi terakhir pemain (tile)
  flags: {
    introSeen: false, proofGiven: false, killMark: 0, scientistsTaken: false, scientistsRescued: false,
    garudaBuilt: false, perisaiActive: false, bossDefeated: false, finished: false, ending: 0, hana9: false,
  },
  gates: { pos: false, energi: false, hutan: false, es: false, bandara: false },
  daily: { terminals: {}, telescopes: {}, titanium: {}, erineHeal: 0, trees: {}, chat: {}, play: {}, gift: {}, arcade: {} },
  shelvesRead: [],
  supporters: [], // warga yang mendukung Proyek Perisai
  friends: {}, // poin pertemanan warga (0..10, 2 poin = 1 hati)
  modules: { intiKendali: false, komputasi: false, generator: false, rangka: false, serum: false, lensa: false, diplomasi: false },
  // gaya
  outfit: {}, // { giri: 'pilot' }
  outfitsOwned: ['default', 'gaya_giri', 'gaya_hana'], // 'misi' berlaku untuk semua; '<baju>_<id>' per karakter
  weaponsOwned: ['kunci', 'tongkat'],
  equipped: { m: 'kunci', f: 'tongkat' },
  // misi warga
  quests: {},
  questsDone: 0,
  kills: 0,
  // kisah cinta Giri & Hana (lanjutan dari REWIRE 1)
  date: { hearts: 0, count: 0, lastDay: 0, next: 0 },
  eggs: [],
  discovered: ['Taman Kota'],
  roomsVisited: [],
  arcadeBest: 0,
  // misi rahasia Sayap Legendaris
  secret: { hints: [], feathers: [], wings: false },
  flying: false,
});

export const state = defaultState();

export function hasSave() {
  try {
    return !!localStorage.getItem(SAVE_KEY);
  } catch (e) {
    return false;
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    const base = defaultState();
    Object.assign(state, base, data, {
      inv: { ...base.inv, ...(data.inv || {}) },
      flags: { ...base.flags, ...(data.flags || {}) },
      gates: { ...base.gates, ...(data.gates || {}) },
      daily: { ...base.daily, ...(data.daily || {}) },
      modules: { ...base.modules, ...(data.modules || {}) },
      equipped: { ...base.equipped, ...(data.equipped || {}) },
      date: { ...base.date, ...(data.date || {}) },
      friends: { ...(data.friends || {}) },
      secret: { ...base.secret, ...(data.secret || {}) },
    });
    return true;
  } catch (e) {
    return false;
  }
}

export function saveGame() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (e) {
    /* abaikan */
  }
}

export function newGame() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch (e) {
    /* abaikan */
  }
  Object.assign(state, defaultState());
}

// ---------------------------------------------------------------- ending yang sudah dilihat
export function endingsSeen() {
  try {
    return JSON.parse(localStorage.getItem(ENDING_KEY) || '[]');
  } catch (e) {
    return [];
  }
}

export function markEnding(n) {
  const list = endingsSeen();
  if (!list.includes(n)) list.push(n);
  try {
    localStorage.setItem(ENDING_KEY, JSON.stringify(list));
  } catch (e) {
    /* abaikan */
  }
}

export const isUnlocked = (id) => state.unlocked.includes(id);
export const isNight = () => state.minutes >= 19 * 60 || state.minutes < 5 * 60;
export const moduleCount = () => Object.values(state.modules).filter(Boolean).length;

// Dukungan Bumi (0-100%): menentukan apakah ending "semua selamat" bisa dipilih
export function supportParts() {
  return [
    ['Warga pendukung', state.supporters.length * 2.5],
    ['Misi warga selesai', state.questsDone * 1.5],
    ['Modul Perisai', moduleCount() * 3],
    ['Garuda-1 & penyelamatan', (state.flags.garudaBuilt ? 5 : 0) + (state.flags.scientistsRescued ? 5 : 0)],
    ['Hati Hana', Math.min(12, state.date.hearts)],
  ];
}
export function earthSupport() {
  return Math.min(100, Math.round(supportParts().reduce((a, [, v]) => a + v, 0)));
}

export function useBattery(amount) {
  if (state.battery < amount) return false;
  state.battery -= amount;
  return true;
}

export function addBattery(amount) {
  state.battery = Math.min(state.maxBattery, state.battery + amount);
}

export function timeText() {
  const h = Math.floor(state.minutes / 60) % 24;
  const m = state.minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// nama & nomor frame ikon di items.png
export const ITEMS = {
  kabel: { name: 'Kabel', frame: 0 },
  besi: { name: 'Besi', frame: 1 },
  chip: { name: 'Chip', frame: 2 },
  baterai: { name: 'Baterai Rakitan', frame: 3, use: 'Pakai: baterai tim +30' },
  dongkrak: { name: 'Dongkrak Hidrolik', frame: 4 },
  dataVorrath: { name: 'Data Vorrath', frame: 5 },
  plasma: { name: 'Sel Plasma', frame: 72 },
  petaBintang: { name: 'Peta Bintang', frame: 7 },
  herbal: { name: 'Tanaman Obat', frame: 8 },
  serum: { name: 'Serum Imun', frame: 59 },
  titanium: { name: 'Titanium', frame: 10 },
  arsip: { name: 'Arsip Kuno', frame: 11 },
  kayu: { name: 'Kayu', frame: 20 },
  kain: { name: 'Kain', frame: 21 },
  ikan: { name: 'Ikan', frame: 22 },
  kopi: { name: 'Kopi', frame: 23 },
  kristalEs: { name: 'Kristal Es', frame: 71 },
  kerang: { name: 'Kerang', frame: 45 },
  baut: { name: 'Baut', frame: 44 },
  bunga: { name: 'Buket Bunga', frame: 56 },
  kue: { name: 'Kue', frame: 57 },
  esKrim: { name: 'Es Krim', frame: 75 },
  ramuanMerah: { name: 'Ramuan Merah', frame: 76, use: 'Pakai: nyawa +50' },
  ramuanBiru: { name: 'Ramuan Biru', frame: 77, use: 'Pakai: baterai +50' },
  rekaman: { name: 'Rekaman Vorrath', frame: 58 },
  intiVorrath: { name: 'Inti Vorrath', frame: 78 },
};
// barang yang bisa dijadikan hadiah untuk warga
export const GIFTS = ['bunga', 'kue', 'esKrim', 'kopi', 'ikan', 'kerang', 'kristalEs', 'kain', 'kayu', 'baut'];
export const FRAME = { koin: 24, surat: 25, kucing: 26, kacamata: 27, layangan: 28, buku: 29, boneka: 30, keranjang: 31, lukisan: 7, heart: 40, heartEmpty: 41, kartu: 73, garuda: 74 };

// pakai barang habis pakai, kembalikan pesan (atau null jika tidak bisa)
export function useItem(key) {
  if (state.inv[key] <= 0) return null;
  if (key === 'ramuanMerah') {
    if (state.hp >= state.maxHp) return 'Nyawa sudah penuh.';
    state.inv[key] -= 1;
    state.hp = Math.min(state.maxHp, state.hp + 50);
    return 'Ramuan Merah diminum: nyawa +50!';
  }
  if (key === 'ramuanBiru' || key === 'baterai') {
    if (state.battery >= state.maxBattery) return 'Baterai sudah penuh.';
    state.inv[key] -= 1;
    addBattery(key === 'baterai' ? 30 : 50);
    return key === 'baterai' ? 'Baterai tim +30!' : 'Ramuan Biru diminum: baterai +50!';
  }
  return null;
}
