import { state } from '../state.js';
import { CHARACTERS } from './characters.js';

// ========================= ELEMEN =========================
// burn = terbakar (damage terus) · slow = melambat · chain = petir menyambar · stun = pingsan
// push = terdorong angin · freeze = membeku · poison = racun · plasma = semua efek
export const ELEMENTS = {
  fire: { name: 'Api', color: 0xff6a1f, hex: '#ff8a3a', sfx: 'fire' },
  water: { name: 'Air', color: 0x3a9ae0, hex: '#6ab8f0', sfx: 'water' },
  thunder: { name: 'Listrik', color: 0xffe14a, hex: '#ffe14a', sfx: 'zap' },
  earth: { name: 'Tanah', color: 0xb08a4a, hex: '#d0a860', sfx: 'quake' },
  wind: { name: 'Angin', color: 0xb0ffd8, hex: '#b0ffd8', sfx: 'wind' },
  ice: { name: 'Es', color: 0x9ad8ff, hex: '#9ad8ff', sfx: 'ice' },
  poison: { name: 'Racun', color: 0x7ad04a, hex: '#9ae060', sfx: 'splash' },
  plasma: { name: 'Plasma', color: 0xff5dc8, hex: '#ff7ad8', sfx: 'laser' },
};

// ========================= SENJATA =========================
// gender: m = khusus cowok, f = khusus cewek. type: melee (dekat) / ranged (tembak)
// el = elemen. spin = serang memutar. wave = mengeluarkan gelombang. pierce = peluru menembus.
// legend = senjata legenda (muncul setelah Prof. Hadi diselamatkan)
export const WEAPONS = {
  kunci: { name: 'Kunci Pas', gender: 'm', type: 'melee', dmg: 1, cd: 380, range: 22, frame: 32, price: 0, desc: 'Senjata awal. Ringan dan cepat.' },
  blaster: { name: 'Blaster Rakitan', gender: 'm', type: 'ranged', dmg: 1, cd: 420, frame: 34, proj: 'proj_yellow', price: 40, desc: 'Menembak peluru energi dari jauh.' },
  pedangApi: { name: 'Pedang Api', gender: 'm', type: 'melee', dmg: 2, cd: 420, range: 28, frame: 60, el: 'fire', price: 110, cost: { plasma: 1 },
    desc: 'API: alien TERBAKAR 3 detik & meninggalkan jejak api.' },
  parangListrik: { name: 'Parang Listrik', gender: 'm', type: 'melee', dmg: 2, cd: 440, range: 28, frame: 61, el: 'thunder', price: 140, cost: { baut: 2 },
    desc: 'LISTRIK: petir menyambar ke 3 alien terdekat.' },
  tombakAngin: { name: 'Tombak Angin', gender: 'm', type: 'ranged', dmg: 2, cd: 520, frame: 63, proj: 'proj_wind', el: 'wind', pierce: true, price: 130, cost: { kristalEs: 1 },
    desc: 'ANGIN: lemparan menembus & mendorong alien jauh.' },
  kapakEs: { name: 'Kapak Es', gender: 'm', type: 'melee', dmg: 2, cd: 650, range: 34, frame: 64, el: 'ice', spin: true, price: 160, cost: { kristalEs: 3 },
    desc: 'ES: berputar & MEMBEKUKAN semua alien di sekeliling.' },
  paluBumi: { name: 'Palu Bumi', gender: 'm', type: 'melee', dmg: 4, cd: 800, range: 30, frame: 62, el: 'earth', price: 200, cost: { titanium: 1, baut: 2 },
    desc: 'TANAH: gempa! Alien di sekitar pingsan 2 detik.' },
  pedangPlasma: { name: 'Pedang Plasma Kronos', gender: 'm', type: 'melee', dmg: 5, cd: 400, range: 32, frame: 65, el: 'plasma', wave: true, legend: true, price: 250, cost: { intiVorrath: 3, plasma: 2 },
    desc: 'LEGENDA: tebasan + gelombang plasma yang membakar, membekukan & menyetrum.' },
  tongkat: { name: 'Tongkat Setrum', gender: 'f', type: 'melee', dmg: 1, cd: 380, range: 22, frame: 36, price: 0, desc: 'Senjata awal. Menyetrum alien.' },
  ketapel: { name: 'Ketapel Plasma', gender: 'f', type: 'ranged', dmg: 1, cd: 440, frame: 37, proj: 'proj_pink', price: 40, desc: 'Menembak bola plasma dari jauh.' },
  katanaAir: { name: 'Katana Air', gender: 'f', type: 'melee', dmg: 2, cd: 360, range: 30, frame: 66, el: 'water', wave: true, price: 120, cost: { kerang: 2 },
    desc: 'AIR: tebasan cepat + gelombang air yang MEMPERLAMBAT alien.' },
  busurApi: { name: 'Busur Api', gender: 'f', type: 'ranged', dmg: 2, cd: 480, frame: 67, proj: 'proj_fire', el: 'fire', price: 130, cost: { plasma: 1 },
    desc: 'API: panah membakar alien 3 detik.' },
  kipasPetir: { name: 'Kipas Petir', gender: 'f', type: 'melee', dmg: 2, cd: 450, range: 34, frame: 68, el: 'thunder', wide: true, price: 150, cost: { baut: 2 },
    desc: 'LISTRIK: kibasan lebar, petir menyambar 3 alien.' },
  tongkatEs: { name: 'Tongkat Es', gender: 'f', type: 'ranged', dmg: 1, cd: 460, frame: 53, proj: 'proj_ice', el: 'ice', price: 100, cost: { kristalEs: 2 },
    desc: 'ES: alien yang kena MEMBEKU sejenak.' },
  cambukDuri: { name: 'Cambuk Duri Racun', gender: 'f', type: 'melee', dmg: 2, cd: 520, range: 42, frame: 69, el: 'poison', price: 150, cost: { herbal: 3 },
    desc: 'RACUN: jangkauan panjang, alien keracunan 4 detik.' },
  busurKronos: { name: 'Busur Bintang Kronos', gender: 'f', type: 'ranged', dmg: 4, cd: 380, frame: 70, proj: 'proj_plasma', el: 'plasma', pierce: true, triple: true, legend: true, price: 250, cost: { intiVorrath: 3, plasma: 2 },
    desc: 'LEGENDA: 3 panah plasma menembus yang membakar, membekukan & menyetrum.' },
};

// ========================= OUTFIT =========================
export const OUTFIT_ORDER = ['default', 'misi', 'gaya', 'pilot', 'zirah', 'musim', 'pantai', 'astro', 'formal'];
export const OUTFIT_NAMES = {
  default: 'Baju Asli', misi: 'Seragam Misi', pilot: 'Seragam Pilot Garuda', zirah: 'Zirah Elemen', musim: 'Jaket Musim Dingin',
  pantai: 'Baju Pantai', astro: 'Baju Astronot', formal: 'Baju Pesta',
};
const OUTFIT_SHOP = {
  pilot: { price: 80, cost: { baut: 1 }, desc: 'Seragam oranye pilot Garuda-1.' },
  zirah: { price: 130, cost: { kristalEs: 1 }, desc: 'Zirah gelap dengan aksen warna khas pemakainya.' },
  musim: { price: 70, cost: { kain: 2 }, desc: 'Hangat untuk menjelajah Puncak Es.' },
  pantai: { price: 50, cost: { kerang: 2 }, desc: 'Santai di Pantai Selatan.' },
  astro: { price: 90, cost: { baut: 2 }, desc: 'Siap ke luar angkasa.' },
  formal: { price: 100, cost: { kain: 1 }, desc: 'Untuk acara spesial.' },
  gaya: { price: 60, desc: 'Gaya khas sehari-hari.' },
};

export function genderOf(id) {
  return CHARACTERS.find((c) => c.id === id)?.gender || 'm';
}

export function currentWeapon(id = state.active) {
  return WEAPONS[state.equipped[genderOf(id)]] || WEAPONS.kunci;
}

export function outfitName(id, o) {
  return o === 'gaya' ? CHARACTERS.find((c) => c.id === id)?.gaya : OUTFIT_NAMES[o];
}

// outfit yang dimiliki karakter
export function outfitsFor(id) {
  return OUTFIT_ORDER.filter((o) => o === 'default' || (o === 'misi' ? state.outfitsOwned.includes('misi') : state.outfitsOwned.includes(`${o}_${id}`)));
}

export function textureFor(id) {
  const o = state.outfit[id] || 'default';
  return o === 'default' ? id : `${id}_${o}`;
}

export function portraitFor(id) {
  if (!CHARACTERS.find((c) => c.id === id)) return `${id}_portrait`;
  return `${textureFor(id)}_portrait`;
}

const COST_NAMES = { baut: 'Baut', kristalEs: 'Kristal Es', plasma: 'Sel Plasma', kerang: 'Kerang', titanium: 'Titanium', herbal: 'Tanaman Obat', intiVorrath: 'Inti Vorrath', kain: 'Kain' };
export function costText(cost) {
  return cost ? Object.entries(cost).map(([k, v]) => `${v} ${COST_NAMES[k] || k}`).join(' + ') : '';
}

// barang di toko senjata & butik
export function shopItems(shop) {
  if (shop === 'weapon') {
    return Object.entries(WEAPONS)
      .filter(([, w]) => !w.legend || state.flags.scientistsRescued)
      .map(([id, w]) => ({
        id,
        kind: 'weapon',
        name: w.name,
        price: w.price,
        cost: w.cost,
        frame: w.frame,
        desc: `${w.gender === 'm' ? 'COWOK' : 'CEWEK'} · ${w.type === 'melee' ? 'Dekat' : 'Tembak'} · Kuat ${w.dmg} · ${w.desc}`,
        owned: state.weaponsOwned.includes(id),
      }));
  }
  const list = [{ id: 'misi', kind: 'outfit', name: 'Seragam Misi (semua karakter)', price: 50, frame: 21, desc: 'Seragam biru tim REWIRE untuk ketujuh anggota.', owned: state.outfitsOwned.includes('misi') }];
  ['pilot', 'zirah', 'musim', 'gaya', 'pantai', 'astro', 'formal'].forEach((o) => {
    CHARACTERS.forEach((c) => {
      if (o === 'formal' && (c.id === 'giri' || c.id === 'hana')) return; // hadiah kisah cinta
      if (o === 'gaya' && (c.id === 'giri' || c.id === 'hana')) return;
      const sh = OUTFIT_SHOP[o];
      list.push({
        id: `${o}_${c.id}`, kind: 'outfit', name: `${outfitName(c.id, o)} (${c.name})`, price: sh.price, cost: sh.cost, frame: o === 'zirah' ? 64 : o === 'pilot' ? 74 : 21,
        desc: `${sh.desc} Untuk ${c.name}.`, owned: state.outfitsOwned.includes(`${o}_${c.id}`),
      });
    });
  });
  return list;
}

export function canAfford(it) {
  return state.koin >= it.price && Object.entries(it.cost || {}).every(([k, v]) => state.inv[k] >= v);
}
