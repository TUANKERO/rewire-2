import { state, ITEMS } from '../state.js';
import { getChar } from './characters.js';
import { SPOTS, OUT_W, ROOMS, roomAt } from './map.js';

// ========================= MISI WARGA (REWIRE 2) =========================
// Setiap warga punya beberapa misi. Setiap kali tidur, warga yang misinya SUDAH selesai
// mendapat misi baru secara acak. Misi yang belum selesai tetap ada.
// type: bring (bawa barang) · kill (kalahkan alien) · game (minigame) · find (cari barang hilang) · deliver (antar barang)
export const QUESTS = {
  // Pusat Kota
  kopi_walikota: { giver: 'walikota', title: 'Kopi Rapat', type: 'bring', need: { kopi: 2 }, reward: { koin: 30, chip: 2 },
    offer: 'Rapat darurat sampai malam. Bisa belikan 2 Kopi di Kafe Senja?' },
  usir_walikota: { giver: 'walikota', title: 'Amankan Kota', type: 'kill', count: 4, reward: { koin: 40, ramuanMerah: 1 },
    offer: 'Laporan warga: makhluk aneh di pinggir kota. Kalahkan 4 alien.' },
  arsip_sekar: { giver: 'sekretaris', title: 'Berkas Hilang', type: 'find', item: 'buku', reward: { koin: 25, chip: 1 },
    offer: 'Buku agenda Pak Walikota jatuh entah di mana. Tolong cari, ya.' },
  surat_sekar: { giver: 'sekretaris', title: 'Undangan Rapat', type: 'deliver', item: 'surat', to: 'darto', reward: { koin: 20, kain: 1 },
    offer: 'Antarkan undangan rapat ini ke Pak Kades Darto di Desa Pelangi.' },
  reflek_joni: { giver: 'satpam', title: 'Latihan Refleks', type: 'game', game: { type: 'reaction', title: 'ADU REFLEKS PAK JONI', rounds: 3 }, reward: { koin: 20, kabel: 2 },
    offer: 'Satpam harus sigap! Temani saya latihan refleks.' },
  ikan_joni: { giver: 'satpam', title: 'Bekal Ronda', type: 'bring', need: { ikan: 2 }, reward: { koin: 22 },
    offer: 'Malam ini saya ronda. Bawakan 2 Ikan untuk bekal.' },
  seduh_arka: { giver: 'barista', title: 'Seduh Sempurna', type: 'game', game: { type: 'timing', title: 'SEDUH KOPI', hits: 3 }, reward: { koin: 20, kopi: 2 },
    offer: 'Bantu aku menyeduh kopi pesanan. Tuang tepat waktu!' },
  kerang_arka: { giver: 'barista', title: 'Hiasan Kafe', type: 'bring', need: { kerang: 3 }, reward: { koin: 30, kue: 1 },
    offer: 'Aku mau menghias kafe bertema laut. Bawakan 3 Kerang dari pantai.' },
  pesanan_dinda: { giver: 'pelayan', title: 'Antar Pesanan', type: 'deliver', item: 'keranjang', to: 'harun', reward: { koin: 18, kue: 1 },
    offer: 'Kakek Harun di taman pesan kue. Tolong antarkan, aku sibuk sekali!' },
  piring_dinda: { giver: 'pelayan', title: 'Tumpukan Piring', type: 'game', game: { type: 'catch', title: 'TANGKAP PIRING', need: 10 }, reward: { koin: 20, esKrim: 1 },
    offer: 'Piring-piring berjatuhan! Bantu aku menangkapnya!' },
  baut_ucok: { giver: 'opaucok', title: 'Bahan Tempa', type: 'bring', need: { baut: 3, besi: 2 }, reward: { koin: 40 },
    offer: 'Opa kehabisan baut untuk menempa pedang. Bawakan 3 Baut dan 2 Besi.' },
  tempa_ucok: { giver: 'opaucok', title: 'Tempa Besi', type: 'game', game: { type: 'mash', title: 'TEMPA BESI PANAS' }, reward: { koin: 30, besi: 3 },
    offer: 'Pukul besi panas ini sekuat tenaga! Ayo bantu Opa.' },
  kain_mirna: { giver: 'mirna', title: 'Kain Langka', type: 'bring', need: { kain: 3 }, reward: { koin: 35 },
    offer: 'Koleksi baruku butuh 3 Kain. Nenek Rumi di desa penenun terbaik.' },
  pola_mirna: { giver: 'mirna', title: 'Hafal Pola', type: 'game', game: { type: 'memory', title: 'HAFALKAN POLA JAHITAN', length: 5 }, reward: { koin: 25, kain: 2 },
    offer: 'Bantu aku mengingat pola jahitan rumit ini, Sayang.' },
  skor_rizky: { giver: 'rizky', title: 'Kalahkan Rizky', type: 'game', game: { type: 'reaction', title: 'DUEL REFLEKS RIZKY', rounds: 3 }, reward: { koin: 25, chip: 1 },
    offer: 'Kamu berani lawan juara arcade? Duel refleks sekarang!' },
  hp_rizky: { giver: 'rizky', title: 'HP Hilang', type: 'find', item: 'boneka', reward: { koin: 25 },
    offer: 'Gantungan HP keberuntunganku hilang! Bentuknya boneka kecil.' },
  bersih_tiara: { giver: 'tiara', title: 'Lantai Licin', type: 'game', game: { type: 'catch', title: 'TANGKAP KOIN JATUH', need: 10 }, reward: { koin: 25 },
    offer: 'Mesin koinnya rusak, koin berhamburan! Tangkap sebanyak mungkin!' },
  goreng_siti: { giver: 'busiti', title: 'Minyak Goreng', type: 'bring', need: { ikan: 2, kayu: 2 }, reward: { koin: 28, kue: 1 },
    offer: 'Bawakan 2 Ikan dan 2 Kayu bakar. Nanti Ibu gorengkan!' },
  tebak_siti: { giver: 'busiti', title: 'Tebak Harga', type: 'game', game: { type: 'guess', title: 'TEBAK HARGA GORENGAN', max: 50, tries: 6 }, reward: { koin: 20 },
    offer: 'Ibu sedang memikirkan harga gorengan baru. Coba tebak!' },
  // Taman Kota
  layang_dimas: { giver: 'dimas', title: 'Layangan Nyangkut', type: 'find', item: 'layangan', reward: { koin: 18 },
    offer: 'Layanganku terbang jauh! Tolong cari, Kak!' },
  suit_dimas: { giver: 'dimas', title: 'Juara Suit', type: 'game', game: { type: 'rps', title: 'SUIT LAWAN DIMAS', wins: 2 }, reward: { koin: 15, esKrim: 1 },
    offer: 'Aku belum pernah kalah suit! Ayo lawan aku!' },
  bintang_putri: { giver: 'putri', title: 'Hujan Bintang', type: 'game', game: { type: 'catch', title: 'TANGKAP BINTANG JATUH', need: 8 }, reward: { koin: 15, bunga: 1 },
    offer: 'Ayo tangkap bintang jatuh! Nanti aku kasih bunga.' },
  es_putri: { giver: 'putri', title: 'Es Krim Stroberi', type: 'bring', need: { esKrim: 1 }, reward: { koin: 18, bunga: 1 },
    offer: 'Aku mau es krim dari Taman Hiburan... tapi jauh. Belikan, ya?' },
  burung_harun: { giver: 'harun', title: 'Makan Burung', type: 'bring', need: { kayu: 1, herbal: 1 }, reward: { koin: 20, kopi: 1 },
    offer: 'Kakek mau membuat tempat makan burung. Bawakan 1 Kayu dan 1 Tanaman Obat.' },
  soal_harun: { giver: 'harun', title: 'Kuis Fisika', type: 'game', game: { type: 'choice', title: 'KUIS FISIKA KAKEK HARUN', quiz: 'fisika' }, reward: { koin: 25, chip: 1 },
    offer: 'Dulu kakek guru fisika. Coba jawab kuis kakek!' },
  lari_lia: { giver: 'lia', title: 'Lomba Lari', type: 'game', game: { type: 'mash', title: 'SPRINT BARENG MBAK LIA' }, reward: { koin: 20, ramuanBiru: 1 },
    offer: 'Ayo lomba sprint! Tekan secepat mungkin!' },
  minum_lia: { giver: 'lia', title: 'Haus Sekali', type: 'bring', need: { esKrim: 1 }, reward: { koin: 20 },
    offer: 'Hah... haus... Es krim boleh juga!' },
  kanvas_teguh: { giver: 'teguh', title: 'Kanvas Baru', type: 'bring', need: { kain: 2, kayu: 1 }, reward: { koin: 28, bunga: 1 },
    offer: 'Kanvasku habis. Bawakan 2 Kain dan 1 Kayu untuk bingkai.' },
  warna_teguh: { giver: 'teguh', title: 'Urutan Warna', type: 'game', game: { type: 'sequence', title: 'CAMPUR WARNA', length: 4 }, reward: { koin: 22 },
    offer: 'Bantu aku mencampur warna sesuai urutan!' },
  lagu_nisa: { giver: 'nisa', title: 'Irama Lagu', type: 'game', game: { type: 'timing', title: 'MAIN GITAR', hits: 4 }, reward: { koin: 22, kue: 1 },
    offer: 'Temani aku main musik! Petik tepat di ketukannya.' },
  bunga_nisa: { giver: 'nisa', title: 'Bunga Panggung', type: 'bring', need: { bunga: 2 }, reward: { koin: 25 },
    offer: 'Aku manggung nanti malam. Bawakan 2 Buket Bunga untuk dekorasi!' },
  paket_bambang: { giver: 'bambang', title: 'Paket Kilat', type: 'deliver', item: 'keranjang', to: 'rumi', reward: { koin: 25, kabel: 2 },
    offer: 'Motorku mogok! Antarkan paket ini ke Nenek Rumi di Desa Pelangi.' },
  paket2_bambang: { giver: 'bambang', title: 'Surat untuk Pelabuhan', type: 'deliver', item: 'surat', to: 'bonar', reward: { koin: 28 },
    offer: 'Surat penting untuk Mandor Bonar di Pelabuhan Baru. Tolong, ya!' },
  // Distrik Riset
  herbal_ratna: { giver: 'ratna', title: 'Stok Obat', type: 'bring', need: { herbal: 3 }, reward: { koin: 35, ramuanMerah: 1 },
    offer: 'Stok obat menipis. Bawakan 3 Tanaman Obat dari Hutan Kabut.' },
  diagnosa_ratna: { giver: 'ratna', title: 'Diagnosa Cepat', type: 'game', game: { type: 'choice', title: 'DIAGNOSA PASIEN', quiz: 'kesehatan' }, reward: { koin: 25, ramuanMerah: 1 },
    offer: 'Bantu saya menjawab pertanyaan kesehatan dasar untuk pasien.' },
  kue_ani: { giver: 'ani', title: 'Penyemangat', type: 'bring', need: { kue: 1 }, reward: { koin: 18, ramuanBiru: 1 },
    offer: 'Shift malam butuh kue penyemangat... boleh minta satu?' },
  laras_kristal: { giver: 'ilmuwan1', title: 'Sampel Kristal', type: 'bring', need: { kristalEs: 2 }, reward: { koin: 40, chip: 2 },
    offer: 'Aku perlu 2 Kristal Es dari Puncak Es untuk eksperimen.' },
  hadi_inti: { giver: 'ilmuwan2', title: 'Inti Vorrath', type: 'bring', need: { intiVorrath: 1 }, reward: { koin: 60, plasma: 1 },
    offer: 'Inti Vorrath jatuh dari alien yang kalah. Bawakan 1 untuk kuteliti!' },
  hadi_kill: { giver: 'ilmuwan2', title: 'Uji Lapangan', type: 'kill', count: 5, reward: { koin: 45, baut: 2 },
    offer: 'Uji senjata elemenmu! Kalahkan 5 alien.' },
  buku_wulan: { giver: 'wulan', title: 'Buku Terlambat', type: 'find', item: 'buku', reward: { koin: 22, arsip: 1 },
    offer: 'Ada buku langka yang tidak dikembalikan. Pasti tercecer di suatu tempat.' },
  kata_wulan: { giver: 'wulan', title: 'Teka-teki Kata', type: 'game', game: { type: 'unscramble', title: 'SUSUN KATA' }, reward: { koin: 22 },
    offer: 'Kata di sampul buku ini hurufnya teracak. Bisa susun kembali?' },
  kopi_andi: { giver: 'andi', title: 'Bahan Bakar Skripsi', type: 'bring', need: { kopi: 3 }, reward: { koin: 25, chip: 1 },
    offer: 'Aku begadang skripsi. Butuh 3 Kopi. Tolong...' },
  ketik_andi: { giver: 'andi', title: 'Ketik Cepat', type: 'game', game: { type: 'type', title: 'KETIK SKRIPSI', words: 2 }, reward: { koin: 25 },
    offer: 'Bantu aku mengetik bab terakhir sebelum deadline!' },
  baut_robo: { giver: 'robo1', title: 'BAUT LONGGAR', type: 'bring', need: { baut: 2 }, reward: { koin: 30, chip: 2 },
    offer: 'BIP. BAUT SAYA LONGGAR. MOHON 2 BAUT. BIP BOP.' },
  // Desa Pelangi
  panen_slamet: { giver: 'slamet', title: 'Panen Raya', type: 'game', game: { type: 'timing', title: 'PANEN PADI', hits: 3 }, reward: { koin: 22, kayu: 2 },
    offer: 'Bantu Bapak memanen padi! Ayunkan arit tepat waktu.' },
  pagar_slamet: { giver: 'slamet', title: 'Pagar Sawah', type: 'bring', need: { kayu: 3 }, reward: { koin: 25 },
    offer: 'Pagar sawahku rusak dimakan sapi. Bawakan 3 Kayu.' },
  sayur_sumi: { giver: 'sumi', title: 'Kirim Sayur', type: 'deliver', item: 'keranjang', to: 'busiti', reward: { koin: 22, herbal: 1 },
    offer: 'Antarkan sayur ini ke Bu Siti di Pusat Kota, ya, Nak.' },
  bunga_sumi: { giver: 'sumi', title: 'Bunga Halaman', type: 'bring', need: { bunga: 1 }, reward: { koin: 18, herbal: 2 },
    offer: 'Ibu ingin menanam bunga di halaman. Bawakan 1 Buket Bunga.' },
  sapi_joko: { giver: 'joko', title: 'Sapi Kabur', type: 'find', item: 'kucing', reward: { koin: 25, kain: 1 },
    offer: 'Anak sapiku... eh, kucing sapiku kabur! Kucing belang itu menjaga kandang.' },
  alien_joko: { giver: 'joko', title: 'Penjaga Kandang', type: 'kill', count: 3, reward: { koin: 30 },
    offer: 'Alien membuat ternakku takut. Kalahkan 3 alien!' },
  tenun_rumi: { giver: 'rumi', title: 'Benang Tenun', type: 'bring', need: { kain: 2 }, reward: { koin: 25, bunga: 1 },
    offer: 'Benang Nenek habis. Bawakan 2 Kain, nanti Nenek tenunkan sesuatu.' },
  cucu_rumi: { giver: 'rumi', title: 'Ingat Cucu', type: 'game', game: { type: 'memory', title: 'INGAT NAMA CUCU', labels: ['Ayu', 'Bagas', 'Citra', 'Dodo', 'Eka'], length: 4 }, reward: { koin: 22, kain: 2 },
    offer: 'Nenek lupa urutan nama cucu-cucu Nenek. Bantu ingat, ya.' },
  rapat_darto: { giver: 'darto', title: 'Rapat Desa', type: 'deliver', item: 'surat', to: 'walikota', reward: { koin: 30 },
    offer: 'Sampaikan surat dukungan desa ini kepada Walikota.' },
  kayu_darto: { giver: 'darto', title: 'Balai Desa', type: 'bring', need: { kayu: 4 }, reward: { koin: 35, besi: 2 },
    offer: 'Balai desa butuh perbaikan. Bawakan 4 Kayu.' },
  suit_bima: { giver: 'bima', title: 'Tantangan Bima', type: 'game', game: { type: 'rps', title: 'SUIT LAWAN BIMA', wins: 2 }, reward: { koin: 15 },
    offer: 'Suit! Kalau Kakak menang, aku kasih koin tabunganku!' },
  // Industri & Pelabuhan
  kontainer_bonar: { giver: 'bonar', title: 'Angkat Muatan', type: 'game', game: { type: 'mash', title: 'ANGKAT MUATAN' }, reward: { koin: 30, besi: 2 },
    offer: 'Crane-nya rusak! Angkat muatan ini secara manual!' },
  alien_bonar: { giver: 'bonar', title: 'Usir Penyusup', type: 'kill', count: 4, reward: { koin: 40, baut: 2 },
    offer: 'Makhluk aneh mencuri muatanku! Kalahkan 4 alien!' },
  kopi_udin: { giver: 'udin', title: 'Kopi Pagi', type: 'bring', need: { kopi: 1 }, reward: { koin: 15, besi: 1 },
    offer: 'Tanpa kopi aku tidak kuat angkat-angkat...' },
  kabel_vina: { giver: 'vina', title: 'Kabel Cadangan', type: 'bring', need: { kabel: 4 }, reward: { koin: 30, plasma: 1 },
    offer: 'Reaktor butuh 4 Kabel cadangan. Ada?' },
  sambung_vina: { giver: 'vina', title: 'Sambung Kabel', type: 'game', game: { type: 'wires', title: 'SAMBUNG PANEL REAKTOR' }, reward: { koin: 30, baut: 1 },
    offer: 'Panel cadangan korslet. Bantu sambung kabelnya sesuai warna!' },
  mancing_bahar: { giver: 'bahar', title: 'Lomba Mancing', type: 'bring', need: { ikan: 3 }, reward: { koin: 30, kerang: 2 },
    offer: 'Siapa dapat 3 ikan lebih dulu? Ayo!' },
  // Bandara
  refleks_rangga: { giver: 'rangga', title: 'Tes Pilot', type: 'game', game: { type: 'reaction', title: 'TES REFLEKS PILOT', rounds: 3 }, reward: { koin: 30, baut: 1 },
    offer: 'Calon pilot Garuda harus lulus tes refleks. Siap?' },
  drone_rangga: { giver: 'rangga', title: 'Drone Liar', type: 'kill', count: 4, reward: { koin: 40, plasma: 1 },
    offer: 'Drone alien mengganggu landasan. Kalahkan 4 alien.' },
  baut_sari: { giver: 'sari2', title: 'Baut Mesin', type: 'bring', need: { baut: 2, kabel: 2 }, reward: { koin: 35, titanium: 1 },
    offer: 'Mesin pendorong butuh 2 Baut dan 2 Kabel.' },
  kue_petugas: { giver: 'petugas', title: 'Lapar Jaga', type: 'bring', need: { kue: 1 }, reward: { koin: 20 },
    offer: 'Jaga gerbang dari pagi belum makan. Ada kue?' },
  // Taman Hiburan & Pantai
  ombak_kevin: { giver: 'kevin', title: 'Papan Selancar', type: 'bring', need: { kayu: 2, kerang: 1 }, reward: { koin: 25, esKrim: 1 },
    offer: 'Papan selancarku patah. Bawakan 2 Kayu dan 1 Kerang buat hiasan!' },
  kerang_yati: { giver: 'yati', title: 'Hiasan Gerobak', type: 'bring', need: { kerang: 2 }, reward: { koin: 22, esKrim: 2 },
    offer: 'Gerobak es krimku kurang menarik. Bawakan 2 Kerang!' },
  balon_koko: { giver: 'koko', title: 'Balon Terbang', type: 'game', game: { type: 'catch', title: 'TANGKAP BALON', need: 10 }, reward: { koin: 20, kue: 1 },
    offer: 'HONK! Balon-balonku terbang! Tangkap!' },
  suit_koko: { giver: 'koko', title: 'Suit Badut', type: 'game', game: { type: 'rps', title: 'SUIT LAWAN BADUT', wins: 2 }, reward: { koin: 20 },
    offer: 'Menangkan suit lawan badut, dapat hadiah!' },
  mesin_bianglala: { giver: 'mbianglala', title: 'Oli Bianglala', type: 'bring', need: { baut: 1, kabel: 2 }, reward: { koin: 30 },
    offer: 'Bianglala berderit. Bawakan 1 Baut dan 2 Kabel.' },
  // Utara
  kristal_gita: { giver: 'gita', title: 'Kristal Kenangan', type: 'bring', need: { kristalEs: 1 }, reward: { koin: 30, ramuanBiru: 1 },
    offer: 'Aku ingin kristal dari Gua Es sebagai kenang-kenangan.' },
  alien_gita: { giver: 'gita', title: 'Jalur Aman', type: 'kill', count: 3, reward: { koin: 35 },
    offer: 'Alien berkeliaran di jalur pendakian. Kalahkan 3!' },
  bibit_rimba: { giver: 'rimba', title: 'Tanam Bibit', type: 'game', game: { type: 'timing', title: 'TANAM BIBIT POHON', hits: 3 }, reward: { koin: 25, herbal: 2 },
    offer: 'Bantu menanam bibit pohon baru. Gali tepat waktu!' },
  teropong_pbintang: { giver: 'pbintang', title: 'Lensa Kotor', type: 'bring', need: { kain: 1, kristalEs: 1 }, reward: { koin: 35, petaBintang: 1 },
    offer: 'Lensa teleskop kecil berdebu. Bawakan 1 Kain dan 1 Kristal Es.' },
  kopi_dedi: { giver: 'dedi', title: 'Kopi Penjaga', type: 'bring', need: { kopi: 2 }, reward: { koin: 25, ramuanMerah: 1 },
    offer: 'Jaga semalaman bikin ngantuk. Bawakan 2 Kopi.' },
  // Cameo leluhur warga REWIRE 1
  ngopi_2089: { giver: 'warga5', title: 'Kopi Leluhur', type: 'game', game: { type: 'timing', title: 'SANGRAI KOPI', hits: 3 }, reward: { koin: 22, kopi: 2 },
    offer: 'Aku punya firasat keturunanku akan sangat suka kopi. Bantu aku menyangrai!' },
  ucok_besi: { giver: 'warga9', title: 'Modal Lapak', type: 'bring', need: { besi: 3 }, reward: { koin: 25 },
    offer: 'Aku menabung untuk buka lapak sendiri. Bawakan 3 Besi, Bro!' },
  baca_wati: { giver: 'warga12', title: 'Kelas Membaca', type: 'game', game: { type: 'reading', title: 'KELAS MEMBACA' }, reward: { koin: 20, buku: 0 },
    offer: 'Bantu Ibu mengajar anak-anak membaca!' },
  jago_mash: { giver: 'warga14', title: 'Adu Panco', type: 'game', game: { type: 'mash', title: 'ADU PANCO BANG JAGO' }, reward: { koin: 25, ramuanMerah: 1 },
    offer: 'Adu panco! Kalau kau menang, aku traktir!' },
  lagu_sinta: { giver: 'warga16', title: 'Tetangga Berisik', type: 'find', item: 'kacamata', reward: { koin: 22 },
    offer: 'Kacamataku hilang, jadi tidak bisa baca nomor kamar tetangga yang berisik!' },
};
export const CARRY_NAMES = { surat: 'Surat', kucing: 'Kucing Belang', kacamata: 'Kacamata', layangan: 'Layangan', buku: 'Buku', boneka: 'Boneka Kecil', keranjang: 'Keranjang', lukisan: 'Lukisan' };

// hilangkan hadiah bernilai 0 (contoh: buku: 0)
Object.values(QUESTS).forEach((q) => Object.keys(q.reward).forEach((k) => q.reward[k] === 0 && delete q.reward[k]));

const POOLS = {};
Object.entries(QUESTS).forEach(([id, q]) => {
  POOLS[q.giver] = POOLS[q.giver] || [];
  POOLS[q.giver].push(id);
});
export const QUEST_GIVERS = Object.keys(POOLS);

// syarat gerbang suatu titik peta ('' = bebas)
export function areaReq(x, y) {
  if (x >= OUT_W) {
    const r = roomAt(x, y);
    return r ? areaReq(ROOMS[r].door.x, ROOMS[r].door.y + 1) : '';
  }
  if (x >= 141 && y <= 37) return 'pos';
  if (x >= 124 && y >= 38 && y <= 92) return 'energi';
  if (x >= 119 && y >= 95) return 'energi';
  if (y <= 35 && x <= 104) return x <= 22 && y <= 15 ? 'es' : 'hutan';
  if (x >= 51 && x <= 118 && y >= 95) return 'bandara';
  return '';
}
export const reqOpen = (r) => !r || state.gates[r];
const ITEM_REQ = { herbal: 'hutan', kristalEs: 'hutan', titanium: 'pos', plasma: 'energi', baut: 'energi', kerang: 'energi', esKrim: 'energi', intiVorrath: 'hutan' };
const homeOf = (npc) => SPOTS.villagers.find((v) => v.id === npc);

// apakah misi bisa dikerjakan dengan gerbang yang sudah terbuka?
export function questAvailable(id) {
  const q = QUESTS[id];
  const home = homeOf(q.giver);
  if (!home || !reqOpen(areaReq(home.x, home.y))) return false;
  if ((q.giver === 'ilmuwan1' || q.giver === 'ilmuwan2') && state.flags.scientistsTaken && !state.flags.scientistsRescued) return false;
  if (q.type === 'deliver') {
    const to = homeOf(q.to);
    if (!to || !reqOpen(areaReq(to.x, to.y))) return false;
  }
  if (q.need && Object.keys(q.need).some((k) => !reqOpen(ITEM_REQ[k]))) return false;
  return true;
}

// dipanggil saat permainan baru dan setiap bangun tidur
export function assignDailyQuests() {
  QUEST_GIVERS.forEach((npc) => {
    const cur = state.quests[npc];
    if (cur && cur.id && QUESTS[cur.id] && !cur.done) return; // misi belum selesai tetap ada
    const pool = POOLS[npc].filter((id) => id !== cur?.id && questAvailable(id));
    if (!pool.length) {
      delete state.quests[npc];
      return;
    }
    const id = pool[Math.floor(Math.random() * pool.length)];
    state.quests[npc] = { id, accepted: false, done: false };
  });
}

// titik "cari barang" yang sudah bisa dijangkau
export function openFindSpots(exclude = []) {
  return SPOTS.finds.map((p, i) => ({ ...p, i })).filter((p) => !exclude.includes(p.i) && reqOpen(p.req));
}

export function questOf(npc) {
  const q = state.quests[npc];
  return q && QUESTS[q.id] ? { ...QUESTS[q.id], ...q } : null;
}

export function needText(def) {
  return Object.entries(def.need)
    .map(([k, v]) => `${ITEMS[k].name} ${Math.min(state.inv[k], v)}/${v}`)
    .join(', ');
}

export function questProgress(npc) {
  const q = questOf(npc);
  if (!q) return '';
  const giver = getChar(npc).name;
  if (q.done) return '✔ Selesai (misi baru setelah tidur)';
  if (!q.accepted) return 'Belum diterima';
  switch (q.type) {
    case 'bring':
      return `Bawa ke ${giver}: ${needText(q)}`;
    case 'kill':
      return `Kalahkan alien ${Math.min(state.kills - q.start, q.count)}/${q.count}`;
    case 'game':
      return `Kembali ke ${giver}: ${q.game.title.toLowerCase()}`;
    case 'find':
      return q.found ? `Bawa ${CARRY_NAMES[q.item]} kembali ke ${giver}` : `Cari ${CARRY_NAMES[q.item]} (tanda ★ di peta)`;
    case 'deliver':
      return `Antar ${CARRY_NAMES[q.item]} ke ${getChar(q.to).name}`;
    default:
      return '';
  }
}

export function rewardText(r) {
  return Object.entries(r)
    .map(([k, v]) => (k === 'koin' ? `${v} Koin` : k === 'battery' ? `+${v} Baterai` : `${v} ${ITEMS[k]?.name || k}`))
    .join(', ');
}

export function findSpot(q) {
  return SPOTS.finds[q.spot ?? 0];
}
