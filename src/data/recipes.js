import { state, isUnlocked } from '../state.js';

// 7 modul PERISAI BUMI. owner = karakter yang harus sudah bergabung.
export const MODULES = [
  { id: 'intiKendali', name: 'Inti Kendali', owner: 'giri', frame: 12, color: 0xffa94d, cost: { besi: 8, kabel: 6, chip: 4 }, desc: 'Otak yang mengatur seluruh perisai.' },
  { id: 'komputasi', name: 'Inti Komputasi', owner: 'nadiya', frame: 13, color: 0xb060e0, cost: { dataVorrath: 3, chip: 4, kabel: 4 }, desc: 'Membaca pola serangan Vorrath.' },
  { id: 'generator', name: 'Generator Plasma', owner: 'fiony', frame: 15, color: 0x3fd47a, cost: { plasma: 3, besi: 6, kabel: 4 }, desc: 'Sumber energi raksasa untuk perisai.' },
  { id: 'rangka', name: 'Rangka Titanium', owner: 'natanael', frame: 14, color: 0xd8e4f0, cost: { titanium: 4, besi: 10 }, desc: 'Kerangka menara yang tahan ledakan.' },
  { id: 'serum', name: 'Penyebar Serum', owner: 'erine', frame: 17, color: 0x6ad8f0, cost: { serum: 2, besi: 4, kabel: 2 }, desc: 'Melindungi manusia dari spora & gas Vorrath.' },
  { id: 'lensa', name: 'Lensa Orbit', owner: 'hana', frame: 16, color: 0x9aa8ff, cost: { petaBintang: 2, kristalEs: 2, chip: 3 }, desc: 'Membidik perisai tepat di orbit Bumi.' },
  { id: 'diplomasi', name: 'Jaringan Suara Bumi', owner: 'bayu', frame: 18, color: 0xffd166, cost: { arsip: 3, chip: 4, kabel: 6 }, needSupport: 6, desc: 'Menyatukan seluruh dunia. Butuh dukungan 6 warga.' },
];

export const GARUDA = { id: 'garuda', name: 'Pesawat Garuda-1', owner: 'giri', frame: 74, cost: { besi: 10, kabel: 8, chip: 5, titanium: 2, plasma: 1 }, desc: 'Pesawat antariksa untuk mengejar kapal Vorrath.' };

// Resep di bengkel Markas. `show` menentukan kapan resep terlihat.
export const RECIPES = [
  { id: 'dongkrak', name: 'Dongkrak Hidrolik', frame: 4, desc: 'Untuk mengangkat kontainer yang menjepit seseorang.', cost: { besi: 4, kabel: 2 }, give: { dongkrak: 1 },
    show: () => !isUnlocked('natanael') && state.inv.dongkrak === 0 },
  { id: 'baterai', name: 'Baterai Rakitan', frame: 3, desc: 'Isi 30 baterai tim, atau diubah Fiony menjadi Sel Plasma.', cost: { kabel: 2, besi: 1 }, give: { baterai: 1 }, show: () => true },
  { id: 'ramuan', name: 'Ramuan Merah', frame: 76, desc: 'Nyawa +50. Penting untuk melawan boss!', cost: { herbal: 2 }, give: { ramuanMerah: 1 }, show: () => true },
  { id: 'ramuanB', name: 'Ramuan Biru', frame: 77, desc: 'Baterai +50.', cost: { kopi: 2 }, give: { ramuanBiru: 1 }, show: () => true },
  ...MODULES.map((c) => ({ ...c, module: c.id, show: () => state.flags.proofGiven })),
];

export function missingFor(recipe) {
  const lack = [];
  if (recipe.owner && !isUnlocked(recipe.owner)) lack.push('owner');
  if (recipe.needSupport && state.supporters.length < recipe.needSupport) lack.push('support');
  Object.entries(recipe.cost).forEach(([k, v]) => {
    if (state.inv[k] < v) lack.push(k);
  });
  return lack;
}
