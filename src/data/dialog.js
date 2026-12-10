// Semua teks cerita & dialog REWIRE 2. Format halaman: { who: 'idKarakter', text: '...' }

export const INTRO = [
  { who: 'hana', text: 'Giri... kita berhasil? Langitnya biru. Kotanya utuh. Ini benar-benar tahun 2089!' },
  { who: 'giri', text: 'Tapi yang lain di mana?! Mesin waktunya rusak saat mendarat... mereka terlempar entah ke mana.' },
  { who: 'hana', text: 'Menurut hitunganku, mereka pasti masih di kota ini. Ayo cari, mulai dari Balai Kota di utara taman.' },
  { who: 'giri', text: 'Gedung kosong di pinggir taman bisa jadi markas kita. Ada kasur untuk tidur dan bengkel untuk merakit.' },
  { who: 'giri', text: '(Tip: masuk bangunan dengan menghadap pintu lalu tekan AKSI. Panah kuning selalu menunjuk tujuan misi.)' },
  { who: 'giri', text: '(Tip: TOKO SENJATA elemen & BUTIK baju ada di deretan gedung utara Pusat Kota, persis di kanan Kafe. Lihat papan nama di atas pintunya.)' },
  { who: 'hana', text: '(Tip: ajak warga NGOBROL, BERMAIN, dan beri HADIAH. Dukungan mereka menentukan akhir cerita!)' },
];

export const ARGUMENTS = {
  safety: 'Perisai Bumi akan melindungi keluarga Anda dari alien.',
  science: 'Ini proyek ilmiah terbesar dalam sejarah umat manusia!',
  future: 'Kami datang dari masa depan yang hancur. Bantu kami mengubahnya.',
  duty: 'Melindungi kota adalah tugas kita semua.',
  fun: 'Kalau dunia aman, festival dan konser bisa terus berjalan!',
  money: 'Proyek ini akan membuka banyak lapangan kerja.',
};
// alasan yang disukai: default berdasarkan peran warga
export const LIKES = {
  walikota: 'duty', sekretaris: 'duty', satpam: 'safety', barista: 'fun', pelayan: 'fun', opaucok: 'money', mirna: 'fun', rizky: 'fun', tiara: 'fun',
  busiti: 'money', dimas: 'future', putri: 'safety', harun: 'science', lia: 'safety', teguh: 'future', nisa: 'fun', bambang: 'money', ratna: 'safety',
  ani: 'safety', ilmuwan1: 'science', ilmuwan2: 'science', wulan: 'science', andi: 'science', slamet: 'safety', sumi: 'safety', joko: 'money', rumi: 'future',
  darto: 'duty', bima: 'future', bonar: 'money', udin: 'money', vina: 'science', bahar: 'safety', rangga: 'duty', sari2: 'science', petugas: 'duty', kevin: 'fun',
  yati: 'money', koko: 'fun', mbianglala: 'fun', gita: 'future', rimba: 'safety', pbintang: 'science', dedi: 'duty', robo1: 'science', warga5: 'future',
  warga9: 'money', warga12: 'future', warga14: 'duty', warga16: 'safety',
};
export const PERSUADE_OK = 'Kamu benar... Baiklah, aku dukung Proyek Perisai Bumi!';
export const PERSUADE_NO = 'Hmm... itu tidak terlalu penting buatku. Coba lagi lain kali.';

export const SHELF = {
  s1: { word: 'PERISAI', clue: 'Rancangan kuno: kubah energi bernama ...', lore: 'Arsip 1: "Rancangan PERISAI kubah energi dari tahun 2071. Ditolak karena biayanya mahal. Tapi rumusnya masih ada!"' },
  s2: { word: 'BERSATU', clue: 'Semua bangsa harus ... melawan ancaman', lore: 'Arsip 2: "Perjanjian Nusantara: jika ancaman datang dari langit, semua bangsa harus BERSATU."' },
  s3: { word: 'SINYAL', clue: 'Frekuensi darurat untuk mengirim ...', lore: 'Arsip 3: "Frekuensi darurat 7.7 GHz bisa mengirim SINYAL ke seluruh dunia secara bersamaan."' },
  s4: { word: 'VORRATH', clue: 'Nama makhluk dalam catatan lab: ...', lore: 'Catatan Lab: "Sinyal asing berulang kali menyebut satu kata: VORRATH. Kami belum tahu artinya."' },
};

export const HACK_WORDS = ['AKSES', 'BYPASS', 'ROOT', 'VORRATH', 'KODE', 'SANDI', 'BUKA', 'SISTEM', 'DEKRIP', 'GERBANG', 'SINYAL', 'DATA', 'PERISAI', 'GARUDA', 'KRONOS', 'ORBIT'];

export const SWITCH_LINES = {
  giri: 'Oke, aku yang pegang kendali!',
  nadiya: 'Sistem online. Siap meretas.',
  natanael: 'Ada yang perlu diangkat?',
  fiony: 'Energi penuh! Hemat baterai~',
  hana: 'Peluang sukses: sudah kuhitung.',
  erine: 'Semua sehat? Biar kuperiksa!',
  bayu: 'Biar aku yang bicara.',
};

export const RECRUIT = {
  bayu: {
    join: [
      { who: 'bayu', text: 'Giri! Hana! Syukurlah. Aku mendarat tepat di depan Balai Kota dan langsung mencoba memperingatkan Walikota.' },
      { who: 'walikota', text: 'Alien? Penculikan ilmuwan? Mesin waktu? Anak muda, kalian butuh istirahat... atau BUKTI.' },
      { who: 'bayu', text: 'Kami akan membawa bukti, Pak. Malam tadi ada benda jatuh di Bukit Meteor. Itu pasti pod pengintai Vorrath.' },
      { who: 'bayu', text: 'Oh, dan aku dengar ada yang meretas papan skor di Game Center. Kedengarannya seperti seseorang yang kita kenal...' },
      { who: 'giri', text: '(BAYU bergabung! Skill: Negosiasi. Ganti ke Bayu untuk membujuk warga & penjaga.)' },
    ],
  },
  nadiya: {
    need: [
      { who: 'nadiya', text: 'Jangan ganggu, aku sedang... GIRI? HANA?! Kalian selamat!' },
      { who: 'nadiya', text: 'Aku mendarat di sini dan... ya, aku meretas papan skor biar namaku nomor satu. Kebiasaan lama.' },
      { who: 'nadiya', text: 'Sistem keamanan mendeteksiku! Bantu aku mengetik kode untuk menghapus jejak, cepat!' },
    ],
    join: [
      { who: 'nadiya', text: 'Fiuh, bersih! Komputer tahun 2089 ini lambat sekali, tapi lumayan.' },
      { who: 'giri', text: '(NADIYA bergabung! Skill: Retas. Dia bisa meretas terminal Vorrath & gerbang elektronik.)' },
    ],
  },
  fiony: {
    need: [
      { who: 'fiony', text: 'Giri?! Bantu aku! Pendingin reaktor ini bocor dan aku harus menyambung ulang kabelnya!' },
      { who: 'fiony', text: 'Aku butuh 4 Kabel. Lalu sambungkan sesuai warnanya, aku pegang panelnya!' },
    ],
    join: [
      { who: 'vina', text: 'Reaktor stabil! Kalian siapa sebenarnya? Kalian baru saja menyelamatkan separuh negeri!' },
      { who: 'fiony', text: 'Hehe, cuma teknisi lewat. Aku bisa mengubah Baterai Rakitan jadi Sel Plasma di generator reaktor ini. Aku ikut!' },
      { who: 'giri', text: '(FIONY bergabung! Skill: Hemat Energi. Dia bisa mengisi Sel Plasma & mencairkan es.)' },
    ],
  },
  natanael: {
    need: [
      { who: 'natanael', text: 'TOLONG! Aku menahan kontainer ini supaya tidak menimpa buruh di bawahnya! Tanganku mulai licin!' },
      { who: 'giri', text: 'Tahan, Nat! Kita butuh Dongkrak Hidrolik. Aku rakit di bengkel Markas!' },
    ],
    join: [
      { who: 'bonar', text: 'Luar biasa! Kalian menyelamatkan anak buahku. Anak besar itu kuat sekali!' },
      { who: 'natanael', text: 'Haha, sejak mendarat aku kerja jadi kuli di sini. Lumayan buat makan. Tapi aku ikut kalian!' },
      { who: 'giri', text: '(NATANAEL bergabung! Skill: Angkat Berat. Dia bisa memindahkan pohon tumbang dan Titanium.)' },
    ],
  },
  erine: {
    need: [
      { who: 'erine', text: 'Giri! Hana! Aku senang kalian selamat, tapi aku sibuk sekali. Pasien Demam Ungu terus berdatangan!' },
      { who: 'erine', text: 'Ini spora Vorrath. Aku butuh 5 Tanaman Obat dari Hutan Kabut untuk membuat penawarnya.' },
    ],
    join: [
      { who: 'ratna', text: 'Penawarnya bekerja! Dokter muda ini jenius. Dari mana dia belajar?' },
      { who: 'erine', text: 'Dari masa depan, Dok. Hehe. Aku bisa meracik Serum Imun di meja lab ini. Aku ikut kalian!' },
      { who: 'giri', text: '(ERINE bergabung! Skill: Pertolongan Pertama. Kita bertujuh lagi!)' },
    ],
  },
};

export const READING = [
  { frame: 22, word: 'IKAN', wrong: ['IKAT', 'IKUT'] },
  { frame: 20, word: 'KAYU', wrong: ['KAIN', 'KUYU'] },
  { frame: 23, word: 'KOPI', wrong: ['KAPI', 'KOPA'] },
  { frame: 29, word: 'BUKU', wrong: ['BAKU', 'BUKA'] },
  { frame: 26, word: 'KUCING', wrong: ['KUNCI', 'KACANG'] },
  { frame: 24, word: 'KOIN', wrong: ['KAIN', 'KOIL'] },
  { frame: 56, word: 'BUNGA', wrong: ['BANGA', 'BUNGI'] },
  { frame: 57, word: 'KUE', wrong: ['KAU', 'KUA'] },
];

export const QUIZ = {
  fisika: [
    { q: 'Benda jatuh ke bawah karena...', options: ['Gravitasi', 'Magnet', 'Angin'], answer: 0 },
    { q: 'Cahaya paling cepat bergerak di...', options: ['Ruang hampa', 'Air', 'Kaca'], answer: 0 },
    { q: 'Satuan energi adalah...', options: ['Joule', 'Meter', 'Kilogram'], answer: 0 },
    { q: 'Planet terdekat dengan Matahari adalah...', options: ['Merkurius', 'Mars', 'Venus'], answer: 0 },
    { q: 'Air mendidih (di permukaan laut) pada suhu...', options: ['100 °C', '50 °C', '200 °C'], answer: 0 },
  ],
  kesehatan: [
    { q: 'Cara terbaik mencegah penyebaran kuman adalah...', options: ['Cuci tangan dengan sabun', 'Tidur siang', 'Makan permen'], answer: 0 },
    { q: 'Tubuh orang dewasa butuh tidur sekitar...', options: ['7-9 jam', '2 jam', '15 jam'], answer: 0 },
    { q: 'Saat demam, sebaiknya banyak...', options: ['Minum air', 'Lari jauh', 'Makan pedas'], answer: 0 },
    { q: 'Sayur dan buah kaya akan...', options: ['Vitamin', 'Plastik', 'Minyak'], answer: 0 },
    { q: 'Organ yang memompa darah adalah...', options: ['Jantung', 'Paru-paru', 'Lambung'], answer: 0 },
  ],
};

export const SUPPORT_THANKS = [
  'Aku percaya pada kalian. Aku akan mendukung Proyek Perisai Bumi!',
  'Kalian anak-anak baik. Kalau kalian butuh dukungan, aku ada!',
  'Teman kalian adalah temanku. Aku ikut berjuang!',
];

// ========================= OBROLAN ANTAR WARGA (bisa didengar kalau berdiri di dekat mereka) =========================
// hint = petunjuk misi rahasia Sayap Legendaris
export const GOSSIP = [
  { a: 'dimas', b: 'putri', hint: 'h1', lines: [
    ['dimas', 'Putri, kata nenekku dulu ada MALAIKAT jatuh di kota ini!'],
    ['putri', 'Bohong! Malaikat itu cuma di dongeng.'],
    ['dimas', 'Beneran! Bulu sayapnya tercecer di TIGA tempat. Kalau dikumpulkan, katanya orang bisa TERBANG!'],
  ] },
  { a: 'wulan', b: 'andi', hint: 'h2', lines: [
    ['andi', 'Bu Wulan, buku tua ini aneh. Ada bab tentang "bulu cahaya".'],
    ['wulan', 'Ah, legenda lama. Bulu pertama katanya membeku di DALAM GUA ES, di sisi barat gua.'],
    ['andi', 'Gua Es? Itu kan tertutup bongkahan es raksasa...'],
  ] },
  { a: 'bonar', b: 'udin', hint: 'h3', lines: [
    ['udin', 'Mandor, sopir truk militer cerita hal aneh semalam.'],
    ['bonar', 'Cerita apa? Cepat, kerja masih banyak!'],
    ['udin', 'Ada cahaya putih bersinar di POJOK TIMUR LAUT Bukit Meteor, dekat tebing paling ujung. Bukan alien, katanya.'],
  ] },
  { a: 'barista', b: 'pelayan', hint: 'h4', lines: [
    ['pelayan', 'Bang, peselancar tadi bilang nemu "bulu yang menyala" di pantai!'],
    ['barista', 'Di mana? Pantai Selatan kan luas.'],
    ['pelayan', 'Di UJUNG TIMUR Pantai Selatan, persis sebelum laut. Dia takut mengambilnya.'],
  ] },
  { a: 'ilmuwan1', b: 'ilmuwan2', hint: 'h5', lines: [
    ['ilmuwan1', 'Hadi, sensor kita menangkap energi aneh setiap MALAM di landasan bulat Bandara.'],
    ['ilmuwan2', 'Landasan bulat sebelah kanan atas? Seperti... menunggu sesuatu?'],
    ['ilmuwan1', 'Teoriku: kalau TIGA benda bercahaya dibawa ke sana setelah jam 22:00, sesuatu akan terjadi.'],
  ] },
  { a: 'ratna', b: 'ani', lines: [
    ['ani', 'Dok, pasien kamar tiga bilang dia lihat orang bersayap terbang di atas kota.'],
    ['ratna', 'Mungkin efek demam, Sus. Tapi... sudah tiga pasien yang bilang begitu.'],
  ] },
  { a: 'rizky', b: 'tiara', lines: [
    ['rizky', 'Kak, ada rumor game rahasia: "temukan bulu malaikat, dapat sayap legendaris".'],
    ['tiara', 'Itu bukan game, Riz. Itu legenda kota. Coba dengar obrolan orang-orang, siapa tahu ada petunjuk.'],
  ] },
  { a: 'slamet', b: 'sumi', lines: [
    ['sumi', 'Pak, sapi-sapi Mas Joko gelisah lagi.'],
    ['slamet', 'Sejak cahaya ungu di langit itu, Bu. Semoga anak-anak dari masa depan itu berhasil.'],
  ] },
  { a: 'walikota', b: 'sekretaris', lines: [
    ['sekretaris', 'Pak, warga yang mendukung Perisai Bumi terus bertambah.'],
    ['walikota', 'Bagus. Dukungan rakyat adalah perisai yang sebenarnya, Bu Sekar.'],
  ] },
  { a: 'yati', b: 'koko', lines: [
    ['koko', 'HONK! Bu Yati, kemarin ada bulu putih terbang dari arah pantai!'],
    ['yati', 'Bulu burung camar, Koko. ...Tapi kok bercahaya, ya?'],
  ] },
];
export const HINT_TEXT = {
  h1: 'Legenda: bulu malaikat tercecer di TIGA tempat. Kumpulkan untuk bisa terbang.',
  h2: 'Bulu 1: di dalam GUA ES, sisi barat gua.',
  h3: 'Bulu 2: pojok TIMUR LAUT Bukit Meteor, dekat tebing paling ujung.',
  h4: 'Bulu 3: ujung TIMUR Pantai Selatan, persis sebelum laut.',
  h5: 'Ritual: bawa 3 bulu ke landasan bulat kanan atas Bandara Antariksa, MALAM setelah jam 22:00.',
};
