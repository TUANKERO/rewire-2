// ========================= KISAH GIRI & HANA (lanjutan) =========================
// Satu kencan per hari. Main sebagai Giri lalu datangi penanda hati di peta.
// Jawaban yang manis menambah hati (maksimal 12).
const opt = (t, good, r) => ({ t, good, r });

export const DATES = {
  kafe: {
    title: 'Kopi Pertama di 2089',
    when: (m) => m >= 8 * 60 && m < 22 * 60,
    whenText: 'jam 08:00-22:00',
    bg: { sky: ['#e8b070', '#ffe0b0'], ground: 0x8a6a48, indoor: true },
    interactive: { type: 'timing', title: 'LUKIS LATTE ART HATI', hits: 2, zone: 0.22 },
    intro: ['Kafe Senja. Aroma kopi dan lagu pelan dari pengeras suara.', 'Hana memesan dua gelas, lalu menantang Giri membuat latte art.'],
    choices: [
      { q: 'Hana: "Aneh, ya. Di masa depan kita, kopi hampir tidak ada. Sekarang kita bisa memesannya begitu saja."', options: [
        opt('"Yang lebih aneh: aku bisa duduk santai bersamamu tanpa dikejar alien."', true, 'Hana tertawa kecil dan menyenggol bahu Giri.'),
        opt('"Harganya mahal juga, ya."', false, '"Dasar perhitungan," kata Hana sambil tersenyum.'),
        opt('"Aku lebih suka teh."', false, '"Kenapa kamu pesan kopi, dong?" Hana bingung.'),
      ] },
      { q: 'Hana: "Kalau semua ini selesai... kamu mau tinggal di tahun 2089?"', options: [
        opt('"Aku mau tinggal di tahun mana pun yang ada kamunya."', true, 'Hana memalingkan wajah. Pipinya merah seperti cangkir kopinya.'),
        opt('"Mungkin. Teknologinya keren."', false, '"Teknologi lagi," gumam Hana.'),
        opt('"Belum kupikirkan."', false, '"Pikirkan baik-baik, ya," kata Hana pelan.'),
      ] },
    ],
  },
  taman: {
    title: 'Air Mancur Taman Kota',
    when: (m) => m >= 6 * 60 && m < 18 * 60,
    whenText: 'siang hari (06:00-18:00)',
    bg: { sky: ['#7ab8f0', '#d8f0ff'], ground: 0x5b7f3a, water: true },
    interactive: { type: 'catch', title: 'TANGKAP KELOPAK BUNGA', need: 8, theme: 'petal' },
    intro: ['Taman Kota, tempat mesin waktu kita mendarat.', 'Angin bertiup, kelopak bunga beterbangan di sekitar air mancur.'],
    choices: [
      { q: 'Hana: "Di sini kita mendarat. Aku masih ingat kamu langsung menarik tanganku saat mesinnya meledak."', options: [
        opt('"Aku akan selalu menarikmu keluar dari bahaya."', true, 'Hana menggenggam tangan Giri, kali ini dengan sengaja.'),
        opt('"Refleks saja, kok."', false, '"Oh... refleks," Hana mengulang pelan.'),
        opt('"Mesinnya rusak parah, sayang sekali."', false, '"Kamu lebih sedih soal mesinnya?" Hana cemberut.'),
      ] },
      { q: 'Hana: "Koin ini... kalau dilempar ke air mancur, katanya permintaan terkabul."', options: [
        opt('Lempar koin bersama Hana dan memohon dalam hati.', true, 'Dua koin jatuh bersamaan. Hana tersenyum, "Semoga permintaan kita sama."'),
        opt('"Itu cuma mitos statistik."', false, '"Aku yang matematikawan, lho," Hana tertawa.'),
        opt('Simpan koinnya untuk beli es krim.', false, 'Hana menggeleng, tapi tetap tertawa.'),
      ] },
    ],
  },
  atap: {
    title: 'Atap Observatorium',
    when: (m) => m >= 19 * 60 || m < 3 * 60,
    whenText: 'malam hari (setelah 19:00)',
    bg: { sky: ['#05081c', '#1d2550'], ground: 0x3a3530, stars: true },
    interactive: { type: 'stars', title: 'SAMBUNGKAN RASI BINTANG' },
    intro: ['Atap Observatorium Bintang. Langit tahun 2089 masih bersih dan jernih.', '"Lihat, rasi yang sama dengan yang kita lihat di masa depan," bisik Hana.'],
    choices: [
      { q: 'Hana: "Di masa depan, aku sendirian di observatorium setiap malam. Sampai kamu datang."', options: [
        opt('"Mulai sekarang, kamu tidak akan sendirian lagi."', true, 'Hana menyandarkan kepalanya di bahu Giri.'),
        opt('"Aku datang karena butuh Peta Bintang."', false, '"Jujur sekali," Hana mendengus, tapi tersenyum.'),
        opt('"Teleskopnya bagus, ya."', false, '"...Iya, teleskopnya," kata Hana datar.'),
      ] },
      { q: 'Hana: "Peluang kita mengalahkan Vorrath... kuhitung 38%."', options: [
        opt('"Kalau begitu, kita jadikan 100% bersama-sama."', true, '"Itu bukan cara kerja matematika," Hana tertawa. "Tapi aku percaya."'),
        opt('"Rendah sekali."', false, '"Makanya kita harus berusaha," kata Hana.'),
        opt('"Hitung ulang, deh."', false, 'Hana menyipitkan mata. "Kamu meragukan hitunganku lagi?"'),
      ] },
    ],
  },
  senja: {
    title: 'Senja di Pantai Selatan',
    when: (m) => m >= 16 * 60 && m < 19 * 60 + 30,
    whenText: 'sore hari (16:00-19:30)',
    bg: { sky: ['#f06a4a', '#ffd080'], ground: 0xf0dca0, water: true, sun: true },
    intro: ['Pantai Selatan. Matahari tenggelam perlahan ke laut.', 'Hana berjalan tanpa alas kaki di tepi ombak.'],
    choices: [
      { q: 'Hana: "Laut di masa depan kita penuh karat dan sampah kapal. Di sini... birunya sempurna."', options: [
        opt('"Kita akan menjaganya tetap seperti ini. Untuk kita."', true, 'Hana menciprati air ke arah Giri sambil tertawa lepas.'),
        opt('"Airnya asin, lho."', false, '"Aku tahu, Giri," Hana memutar mata.'),
        opt('"Ayo cari kerang untuk dijual."', false, '"Sekarang?" Hana mengangkat alis.'),
      ] },
      { q: 'Hana: "Giri... kalau aku harus memilih antara pulang ke masa depan atau tinggal di sini..."', options: [
        opt('"Pilih apa pun, asal kita memilihnya berdua."', true, 'Hana menggenggam tangan Giri erat sampai matahari hilang.'),
        opt('"Itu keputusanmu sendiri."', false, '"...Iya," jawab Hana, sedikit kecewa.'),
        opt('"Tinggal saja, makanannya enak."', false, 'Hana tertawa. "Alasanmu selalu perut."'),
      ] },
    ],
  },
  bianglala: {
    title: 'Puncak Bianglala',
    when: (m) => m >= 17 * 60 && m < 23 * 60,
    whenText: 'sore-malam (17:00-23:00)',
    bg: { sky: ['#1a1440', '#6a3a7a'], ground: 0x2a2f45, city: true, ferris: true },
    intro: ['Taman Hiburan. Lampu warna-warni menyala.', 'Bianglala berhenti tepat di puncak. Seluruh kota terlihat dari sini.'],
    choices: [
      { q: 'Hana: "Kata Mas Bianglala, banyak orang menyatakan perasaan di sini."', options: [
        opt('"Kalau begitu... Hana, aku suka kamu. Dari dulu sampai nanti."', true, 'Hana terdiam lama. Lalu ia tersenyum: "Aku juga, Giri. Sejak di observatorium itu."'),
        opt('"Oh ya? Pantas ramai."', false, 'Hana menghela napas panjang.'),
        opt('"Tingginya bikin pusing."', false, '"Pegang tanganku kalau takut," Hana tertawa.'),
      ] },
      { q: 'Hana: "Lihat lampu-lampu kota itu. Jutaan orang yang mau kita lindungi."', options: [
        opt('"Dan satu orang yang paling ingin kulindungi ada di sebelahku."', true, 'Hana menyandarkan dahinya ke dahi Giri.'),
        opt('"Banyak sekali. Berat juga tugas kita."', false, '"Kita kerjakan bersama," kata Hana.'),
        opt('"Lampunya boros listrik."', false, '"Bilang itu ke Fiony," Hana tertawa.'),
      ] },
    ],
  },
  salju: {
    title: 'Salju Pertama',
    when: (m) => m >= 6 * 60 && m < 18 * 60,
    whenText: 'siang hari (06:00-18:00)',
    bg: { sky: ['#a8c8e8', '#f0f6ff'], ground: 0xeef4fa, snow: true },
    interactive: { type: 'catch', title: 'TANGKAP BUTIRAN SALJU', need: 8, theme: 'snow' },
    intro: ['Puncak Es. Salju turun pelan-pelan.', 'Hana belum pernah melihat salju. Matanya berbinar seperti anak kecil.'],
    choices: [
      { q: 'Hana: "Brrr... dingin sekali. Tapi indah."', options: [
        opt('Lepas jaket dan pakaikan ke Hana.', true, '"Nanti kamu yang kedinginan..." Hana merapatkan jaketnya sambil tersenyum.'),
        opt('"Makanya pakai Jaket Musim Dingin."', false, '"Iya, iya, Pak Ahli," Hana manyun.'),
        opt('Lempar bola salju ke Hana.', false, 'Hana membalas dengan bola salju dua kali lebih besar!'),
      ] },
      { q: 'Hana: "Butiran salju tidak ada yang bentuknya sama. Seperti kita, ya?"', options: [
        opt('"Dan dari semua butiran salju, aku menemukan yang paling cantik."', true, 'Wajah Hana memerah, padahal suhunya minus.'),
        opt('"Secara ilmiah memang begitu."', false, '"Kamu kaku sekali hari ini," Hana tertawa.'),
        opt('"Salju itu cuma air beku."', false, 'Hana melempar salju ke wajah Giri.'),
      ] },
    ],
  },
  danau: {
    title: 'Perahu di Danau Cermin',
    when: (m) => m >= 6 * 60 && m < 18 * 60,
    whenText: 'siang hari (06:00-18:00)',
    bg: { sky: ['#8ac0f0', '#e0f4ff'], ground: 0x5b7f3a, water: true },
    interactive: { type: 'fishing', title: 'MEMANCING BERDUA' },
    intro: ['Danau Cermin. Airnya begitu jernih sampai langit terpantul sempurna.', 'Giri mendayung perahu kecil ke tengah danau.'],
    choices: [
      { q: 'Hana: "Kalau Vorrath menang... tempat seindah ini akan hilang."', options: [
        opt('"Tidak akan. Kita sudah pernah mengubah takdir sekali."', true, 'Hana mengangguk mantap. "Kita bisa melakukannya lagi."'),
        opt('"Jangan dipikirkan dulu."', false, '"Susah tidak memikirkannya," jawab Hana.'),
        opt('"Makanya kita mancing sekarang."', false, 'Hana tertawa. "Logikamu aneh."'),
      ] },
      { q: 'Hana: "Pantulan kita di air terlihat seperti foto lama, ya."', options: [
        opt('"Foto pertama dari banyak foto kita nanti."', true, 'Hana tersenyum dan menyentuh permukaan air pelan.'),
        opt('"Airnya kurang bersih buat foto."', false, '"Ini Danau CERMIN, Giri," Hana menunjuk papan nama.'),
        opt('"Aku kelihatan gendut."', false, '"Tidak, kok," Hana menahan tawa.'),
      ] },
    ],
  },
  garuda: {
    title: 'Terbang di Antara Bintang',
    when: (m) => m >= 19 * 60 || m < 3 * 60,
    whenText: 'malam hari, setelah Garuda-1 jadi',
    needGaruda: true,
    bg: { sky: ['#000008', '#0a0a2a'], ground: 0x101020, stars: true, space: true },
    intro: ['Garuda-1 lepas landas diam-diam untuk uji terbang malam.', 'Bumi terlihat biru di bawah. Hana menahan napas.'],
    choices: [
      { q: 'Hana: "Dari sini Bumi kelihatan kecil sekali. Dan rapuh."', options: [
        opt('"Kecil, tapi semua yang kucintai ada di sana. Termasuk yang sedang duduk di sebelahku."', true, 'Hana menggenggam tangan Giri di atas tuas kendali.'),
        opt('"Bahan bakarnya cukup tidak, ya?"', false, '"GIRI!" Hana panik setengah tertawa.'),
        opt('"Dari sini aku bisa lihat rumah Opa Ucok."', false, '"Tidak mungkin," Hana tertawa.'),
      ] },
      { q: 'Hana: "Apa pun yang terjadi melawan Raja Vorrath nanti... janji kita kembali bersama?"', options: [
        opt('"Janji. Melintasi waktu dan ruang angkasa sekalipun."', true, 'Hana mengaitkan jari kelingkingnya ke jari Giri. Janji terikat.'),
        opt('"Aku usahakan."', false, '"Jangan cuma diusahakan," bisik Hana.'),
        opt('"Kita lihat nanti."', false, 'Hana terdiam menatap bintang.'),
      ] },
    ],
  },
};

export const DATE_ORDER = ['kafe', 'taman', 'atap', 'senja', 'salju', 'bianglala', 'danau', 'garuda'];
export const MAX_HEARTS = 12;

export const HEART_REWARDS = {
  3: 'Baju Pesta untuk Giri & Hana terbuka! (ganti di menu TIM)',
  6: 'Hana memberimu Liontin Waktu. Nyawa maksimal +20!',
  9: 'Giri & Hana mengikat Janji di Bawah Bintang. Saat melawan boss, skill Hana juga menyembuhkan tim!',
  12: 'Giri & Hana: BELAHAN JIWA LINTAS WAKTU. ❤ (Ending akan sedikit berbeda...)',
};
