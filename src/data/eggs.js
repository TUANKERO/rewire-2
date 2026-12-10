// ========================= EASTER EGG =========================
// rickroll: true -> memutar "Rickroll" versi REWIRE di dalam game (tidak membuka aplikasi lain)
export const EGGS = {
  tv: {
    title: 'TV Tua yang Menyala Sendiri',
    image: 'meme_tv',
    text: 'Layar TV menampilkan tulisan: "VIDEO PALING PENTING UNTUK MASA DEPAN UMAT MANUSIA. TEKAN PUTAR."',
    rickroll: true,
  },
  kaset: {
    title: 'Kaset "Rahasia Vorrath"',
    image: 'egg_cassette',
    text: 'Labelnya: "STRATEGI INVASI VORRATH - SANGAT RAHASIA - JANGAN DIPUTAR". Tentu saja kamu memutarnya.',
    rickroll: true,
  },
  bebek: {
    title: 'Bebek Karet Debugging',
    image: 'meme_duck',
    text: 'Catatan di sebelahnya: "Kalau programmu error, jelaskan ke bebek ini." Bebeknya sudah mendengar 4.000 error. Bebeknya lelah.',
  },
  loading: {
    title: 'Laptop Kantor Berita',
    image: 'meme_loading',
    text: 'Pembaruan sistem: 99%... Sisa waktu: 3 menit. Sudah begitu sejak tahun 2087.',
  },
  poster: {
    title: 'Poster Buronan',
    image: 'boss',
    frame: 0,
    text: '"DICARI: Alien ungu bermahkota. Ciri-ciri: sombong, banyak mata. Hadiah: 10 koin." ...Murah sekali untuk seorang raja.',
  },
  pizza: {
    title: 'Pizza Nanas Edisi 2089',
    image: 'meme_pizza',
    text: 'Bahkan 57 tahun sebelum invasi, perdebatan pizza nanas sudah ada. Beberapa perang memang abadi.',
  },
  miring: {
    title: 'Lukisan Miring (Lagi)',
    image: 'meme_miring',
    text: 'Lukisan yang sama persis dengan di REWIRE 1. Masih miring. Ternyata dari dulu memang miring.',
  },
  batu: {
    title: 'Batu Biasa 2: Kembali',
    image: 'meme_rock',
    text: 'Batu ini kembali. Masih biasa. Masih tanpa rahasia. Sekuelnya bahkan lebih membosankan dari yang pertama.',
  },
  kotak: {
    title: 'Kotak di Gudang',
    image: 'meme_box',
    text: 'Kotak berisi kotak berisi kotak... Di kotak terakhir ada catatan: "Coba cek kotak di REWIRE 3."',
  },
};
export const EGG_COUNT = Object.keys(EGGS).length;
