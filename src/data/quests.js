import { state, isUnlocked, isNight, moduleCount, earthSupport, GOOD_ENDING_SUPPORT } from '../state.js';
import { SPOTS } from './map.js';
import { MODULES, GARUDA } from './recipes.js';

const n = (k) => state.inv[k];
const has = (cost) => Object.entries(cost).every(([k, v]) => n(k) >= v);
const bench = () => SPOTS.workbench;
const gate = (id) => SPOTS.gates.find((g) => g.id === id);
export const npcHome = (id) => {
  const v = SPOTS.villagers.find((x) => x.id === id);
  return v ? { x: v.x, y: v.y } : null;
};
export const POD_KILLS = 5;

// hint untuk setiap modul perisai: { text, target }
function moduleStep(m) {
  const c = m.cost;
  const prog = Object.entries(c).map(([k, v]) => `${LABEL[k] || k} ${Math.min(n(k), v)}/${v}`).join(' · ');
  if (has(c) && (!m.needSupport || state.supporters.length >= m.needSupport)) return { text: `Modul ${m.name}: bahan lengkap! Rakit di bengkel Markas.\n${prog}`, target: bench() };
  switch (m.id) {
    case 'intiKendali':
      return { text: `Modul Inti Kendali (Giri): kumpulkan bahan dari rongsokan di Pelabuhan, Pembangkit & Bukit Meteor.\n${prog}`, target: n('besi') < 8 ? { x: 140, y: 75 } : bench() };
    case 'komputasi': {
      const t = SPOTS.terminals.find((x) => state.daily.terminals[x.id] !== state.day) || SPOTS.terminals[0];
      return { text: `Modul Inti Komputasi (Nadiya): retas terminal Vorrath (Lab Riset, Reaktor, pod Bukit Meteor).\n${prog}`, target: n('dataVorrath') >= 3 ? bench() : t };
    }
    case 'generator':
      return { text: `Modul Generator Plasma (Fiony): ubah Baterai Rakitan jadi Sel Plasma di Reaktor Fusi.\n${prog}`, target: n('plasma') >= 3 ? bench() : SPOTS.generator };
    case 'rangka':
      return { text: `Modul Rangka Titanium (Natanael): angkat pecahan pod di Bukit Meteor.\n${prog}`, target: n('titanium') >= 4 ? bench() : SPOTS.titanium[0] };
    case 'serum':
      return { text: `Modul Penyebar Serum (Erine): racik Serum Imun di meja lab Rumah Sakit (3 Tanaman Obat + 1 Kristal Es).\n${prog}`, target: n('serum') >= 2 ? bench() : n('kristalEs') < 1 ? { x: 28, y: 26 } : SPOTS.labTable };
    case 'lensa':
      return {
        text: `Modul Lensa Orbit (Hana): baca bintang di Observatorium saat MALAM (setelah 19:00). Kristal Es ada di Puncak Es.\n${prog}`,
        target: n('petaBintang') >= 2 ? (n('kristalEs') >= 2 ? bench() : { x: 28, y: 26 }) : SPOTS.telescopes[0],
      };
    case 'diplomasi':
      return {
        text: `Modul Jaringan Suara Bumi (Bayu): baca Arsip Kuno di Perpustakaan & dapatkan dukungan warga (${state.supporters.length}/6).\n${prog}`,
        target: n('arsip') >= 3 ? npcHome('darto') : SPOTS.shelves[0],
      };
    default:
      return { text: prog, target: bench() };
  }
}
const LABEL = {
  besi: 'Besi', kabel: 'Kabel', chip: 'Chip', dataVorrath: 'Data Vorrath', plasma: 'Sel Plasma', titanium: 'Titanium', serum: 'Serum',
  petaBintang: 'Peta Bintang', kristalEs: 'Kristal Es', arsip: 'Arsip',
};

// Misi utama: langkah berikutnya { text, target } (target = posisi tile untuk penanda)
export function objective() {
  const F = state.flags;
  const G = state.gates;

  if (!isUnlocked('bayu')) return { text: 'Kita terpencar! Cari teman-teman. Mulai dari Balai Kota di Pusat Kota (utara taman).', target: SPOTS.recruits.bayu };
  if (!isUnlocked('nadiya')) return { text: 'Bayu dengar ada gadis yang meretas papan skor Game Center (Pusat Kota, timur laut). Itu pasti Nadiya!', target: SPOTS.recruits.nadiya };
  if (!G.pos) {
    return {
      text: `Walikota butuh BUKTI alien. Pos militer menutup jalan ke Bukit Meteor (lewat Observatorium, utara). ${state.active === 'bayu' ? 'Bujuk penjaganya!' : 'Ganti ke BAYU untuk membujuk penjaga.'}`,
      target: gate('pos'),
    };
  }
  if (!F.proofGiven && n('rekaman') < 1) {
    const k = Math.min(POD_KILLS, state.kills - F.killMark);
    return {
      text: k < POD_KILLS ? `Bukit Meteor: kalahkan alien penjaga pod (${k}/${POD_KILLS}).` : 'Penjaga kalah! Retas terminal pod Vorrath dengan NADIYA.',
      target: SPOTS.terminals.find((t) => t.id === 't3'),
    };
  }
  if (!F.proofGiven) return { text: 'Rekaman Vorrath didapat! Bawa ke Walikota Arjuna di Balai Kota.', target: npcHome('walikota') };
  if (!isUnlocked('fiony') || !isUnlocked('natanael')) {
    if (!G.energi) {
      return { text: `Teman kita mungkin di Distrik Industri (timur), tapi Gerbang Energi di jembatan terkunci. ${state.active === 'nadiya' ? 'Retas gerbangnya!' : 'Ganti ke NADIYA untuk meretas.'}`, target: gate('energi') };
    }
    if (!isUnlocked('fiony')) return { text: `Ada yang memperbaiki Reaktor Fusi sendirian. Bawa 4 Kabel (${n('kabel')}/4) ke dalam reaktor!`, target: SPOTS.recruits.fiony };
    if (n('dongkrak') < 1) {
      return {
        text: `Teriakan dari Pelabuhan Baru! Seseorang terjepit kontainer. Rakit Dongkrak Hidrolik di bengkel Markas.\nBesi ${n('besi')}/4 · Kabel ${n('kabel')}/2`,
        target: n('besi') >= 4 && n('kabel') >= 2 ? bench() : SPOTS.recruits.natanael,
      };
    }
    return { text: 'Bawa Dongkrak ke Pelabuhan Baru dan tolong orang yang terjepit kontainer!', target: SPOTS.recruits.natanael };
  }
  if (!isUnlocked('erine')) {
    if (!G.hutan) return { text: `Wabah Demam Ungu di Rumah Sakit! Butuh Tanaman Obat dari Hutan Kabut, tapi pohon tumbang menutup jalan. ${state.active === 'natanael' ? 'Angkat!' : 'Pakai NATANAEL.'}`, target: gate('hutan') };
    return { text: `Kumpulkan 5 Tanaman Obat di Hutan Kabut (${n('herbal')}/5), lalu bawa ke dokter di Rumah Sakit (Distrik Riset).`, target: n('herbal') >= 5 ? SPOTS.recruits.erine : { x: 62, y: 20 } };
  }
  // ---- modul perisai, garuda, penyelamatan
  if (F.scientistsTaken && !F.scientistsRescued) {
    if (!F.garudaBuilt) {
      const ok = has(GARUDA.cost);
      const prog = Object.entries(GARUDA.cost).map(([k, v]) => `${LABEL[k] || k} ${Math.min(n(k), v)}/${v}`).join(' · ');
      return { text: `Dr. Laras & Prof. Hadi DICULIK! Rakit pesawat Garuda-1 di Hangar Bandara Antariksa (selatan).\n${prog}`, target: ok ? SPOTS.garuda : { x: 140, y: 75 } };
    }
    return { text: 'Garuda-1 siap! Kejar kapal penculik Vorrath sebelum terlambat!', target: SPOTS.garuda };
  }
  const next = MODULES.find((m) => !state.modules[m.id]);
  if (next) return moduleStep(next);
  if (!F.scientistsRescued) return { text: 'Semua modul siap, tapi kita butuh Dr. Laras untuk menyalakannya!', target: SPOTS.garuda };
  if (!F.perisaiActive) {
    if (state.unlocked.length < 7) return { text: 'Kumpulkan ketujuh anggota tim dulu!', target: SPOTS.shieldTower };
    return { text: 'SEMUA MODUL SIAP! Aktifkan PERISAI BUMI di menara Pusat Kota!', target: SPOTS.shieldTower };
  }
  if (!F.bossDefeated) {
    const sup = earthSupport();
    const tip = sup < GOOD_ENDING_SUPPORT ? `\nDukungan Bumi ${sup}% (butuh ${GOOD_ENDING_SUPPORT}% agar semua bisa selamat: bantu warga & berteman!)` : `\nDukungan Bumi ${sup}% - dunia bersamamu!`;
    return { text: `Kapal Induk Vorrath di orbit! Siapkan senjata & ramuan, lalu terbang dengan Garuda-1 dari Hangar.${tip}`, target: SPOTS.garuda };
  }
  if (!F.finished) return { text: 'Raja Vorrath kalah... tapi kapal induk akan jatuh ke Bumi! Naik Garuda-1 dan tentukan takdir Bumi.', target: SPOTS.garuda };
  return { text: `TAMAT (Ending ${F.ending}). Bebas menjelajah! Naik Garuda-1 lagi untuk mencoba pilihan lain.`, target: SPOTS.garuda };
}

export const nightHint = () => isNight();
export const totalModules = () => moduleCount();
