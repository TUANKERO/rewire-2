# REWIRE 2: Perang Melintasi Waktu

Lanjutan dari **REWIRE: Before They Came**. RPG open world 2D bertema teknologi dan penjelajah waktu, dibuat dengan **Phaser 3** (JavaScript), dijalankan dengan **Vite**, lalu dibungkus menjadi aplikasi Android dengan **Capacitor**.

> Tahun 2089. Mesin waktu berhasil membawa ketujuh sahabat ke masa lalu, tapi kristal intinya retak.
> Giri dan Hana mendarat bersama, sementara lima teman lain terpencar di Kota Nusantara.
> Lebih buruk lagi, Raja Vorrath mendeteksi lompatan waktu itu dan **mempercepat invasi**.

made by **FvLL**

---

## 1. Menjalankan game dari awal (Windows + VSCode)

Software yang dibutuhkan (sekali saja): **VSCode**, **Node.js LTS** (nodejs.org), dan **Git** (untuk membuat APK lewat GitHub).

1. Ekstrak zip ini, misalnya ke `C:\Users\NAMAMU\Downloads\rewire-2`.
2. Di VSCode pilih **File → Open Folder**, lalu klik **1x** folder `rewire-2` dan tekan **Select Folder**.
   Di panel Explorer harus langsung terlihat `src`, `public`, dan `package.json`.
3. Buka terminal dengan **Ctrl + `** (atau **Terminal → New Terminal**). Pastikan tulisannya berakhir `\rewire-2>`.
4. Ketik **satu per satu**:

```powershell
node -v
npm -v
npm install
npm run dev
```

5. Buka `http://localhost:5173` di browser. Selesai!
   **Main di HP:** sambungkan HP & laptop ke Wi-Fi yang sama, lalu buka alamat `Network:` yang muncul di terminal (contoh `http://192.168.1.5:5173`).
6. Untuk berhenti, tekan **Ctrl + C** di terminal.

**Jika muncul `npm is not recognized`:** tutup VSCode, buka lagi, lalu coba lagi. Jika masih gagal, jalankan dulu:
```powershell
$env:Path += ";C:\Program Files\nodejs"
```
**Jika muncul error "running scripts is disabled":**
```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```
(tekan `Y` lalu Enter.)

---

## 2. Membuat APK (tanpa Android Studio, lewat GitHub)

Proyek ini sudah berisi `.github/workflows/build-apk.yml`. Setiap kali di-upload ke GitHub, APK dibuat otomatis.

```powershell
git init -b main
git add .
git commit -m "REWIRE 2 versi pertama"
```
Lalu di VSCode buka **Source Control (Ctrl + Shift + G)**, klik **Publish Branch**, dan pilih **public repository**.
Tunggu tanda centang hijau di tab **Actions** (sekitar 5-10 menit), lalu download **REWIRE2.apk** dari bagian **Releases**.

- REWIRE 2 memakai ID aplikasi `com.rewire.game2`, jadi bisa dipasang **bersamaan** dengan REWIRE 1.
- Setelah mengubah game: commit lalu **Sync Changes**. APK baru akan dibuat otomatis dan bisa dipasang menimpa yang lama, tanpa menghapus save game.

---

## 3. Cara bermain

| Aksi | HP | Keyboard |
|---|---|---|
| Jalan | Joystick (sentuh & geser di kiri layar) | W A S D / panah |
| Aksi / bicara / masuk pintu | Tombol **AKSI** | E / Spasi / Enter |
| Serang (senjata elemen) | Tombol **SERANG** | F / K |
| Ganti karakter | Ketuk potret | Q (menu tim: T) |
| Minum Ramuan Merah | Ketuk ikon ramuan di panel | R |
| Peta besar / Jurnal | Ketuk minimap / JURNAL | M / J |
| Terbang (jika punya Sayap Legendaris) | Tombol **SAYAP** | G |

**Masuk bangunan:** hadapkan karakter ke pintu lalu tekan AKSI (atau jalan terus ke pintu). **Keluar:** injak keset di bawah ruangan.

---

## 4. Fitur REWIRE 2

- **Dunia lebih luas:** 180 x 140 tile (sekitar 1,6x REWIRE 1) dengan **15 wilayah**. Setiap wilayah punya **cutscene penemuan**.
- **21 bangunan yang bisa dimasuki:** markas, Balai Kota, kafe, toko senjata, butik, Game Center, rumah sakit, lab, perpustakaan, hangar, observatorium, reaktor, rumah-rumah warga, dan lainnya.
- **50 warga** dengan aktivitas sesuai profesinya. Menu warga:
  **Ngobrol** (+pertemanan) · **Misi** (80 misi bergilir) · **Ajak Main** (suit, tebak angka, adu refleks, tangkap, ingatan, dll.) · **Beri Hadiah** (barang favorit = ekstra hati) · **Yakinkan** (khusus Bayu).
  Warga dengan 3 hati menjadi **pendukung Perisai Bumi**.
- **Misi utama:** cari 5 teman yang terpencar (masing-masing dengan cutscene reuni), cari bukti alien, bangun **7 modul Perisai Bumi**, rakit pesawat **Garuda-1**, kejar kapal penculik, lalu serbu kapal induk.
- **Minigame pesawat luar angkasa:** geser untuk terbang, tembakan otomatis, **BOOST** untuk mengejar, **PERISAI** untuk bertahan, sel energi, ranjau, asteroid, pesawat musuh, dan turret kapal induk. Peluru musuh lebih sedikit dan lebih lambat. Ambil **kotak hijau KUNCI PAS** untuk memperbaiki 1 kotak lambung (kotak ini muncul rutin saat kapalmu rusak, dan kadang jatuh dari pesawat musuh). Ada juga simulatornya di Game Center (hadiah koin).
- **Pertarungan boss** melawan **Raja Vorrath Zhar-Kael** (3 fase: hujan peluru, minion, laser, serudukan). Ketujuh karakter bisa diganti, dan masing-masing punya **skill boss** sendiri.
- **Senjata elemen** (16 senjata, cowok & cewek):
  Pedang Api 🔥 (terbakar + jejak api), Katana Air (gelombang memperlambat), Parang Listrik & Kipas Petir (petir berantai), Palu Bumi (gempa, alien pingsan), Tombak Angin (menembus & mendorong), Kapak Es & Tongkat Es (membeku), Cambuk Duri Racun, Busur Api, dan senjata **LEGENDA** Pedang Plasma Kronos & Busur Bintang Kronos.
- **Outfit baru:** Seragam Pilot Garuda, Zirah Elemen, Jaket Musim Dingin, Baju Pesta, ditambah outfit REWIRE 1 (9 outfit per karakter).
- **Kisah Giri ♥ Hana berlanjut:** 8 kencan baru (kafe, air mancur, atap observatorium, senja, salju pertama, puncak bianglala, perahu di danau, terbang dengan Garuda-1), 12 hati, dan hadiah tiap tahap. Hati penuh mengubah adegan akhir.
- **3 ending sesuai pilihan:**
  1. **Fajar Baru:** Bumi & ketujuh sahabat selamat. *Butuh Dukungan Bumi minimal 70%* (dari pendukung, misi warga, modul, dan hati Hana).
  2. **Sang Diplomat:** Bayu mengorbankan diri untuk menyelamatkan Bumi.
  3. **Malam Abadi:** menerima tawaran Raja Vorrath. Bumi dan ketujuh sahabat jatuh.
  Setelah tamat, naik Garuda-1 lagi untuk mencoba pilihan lain. Ending yang sudah dilihat ditandai ★ di layar judul.
- **Misi rahasia: Sayap Legendaris.** Tidak tercatat di jurnal sampai kamu menemukannya. Petunjuknya hanya didapat dengan **menguping warga yang sedang mengobrol berdua** (berdiri di dekat mereka). Hadiahnya: kecepatan +70%, terbang di atas air & pepohonan, efek sayap malaikat, dan gerak +30% di pertarungan boss. Petunjuk yang terkumpul ada di **JURNAL → ??? RAHASIA**.
- **Bersambung ke REWIRE 3:** setelah ending Fajar Baru, ada adegan tambahan yang menjadi pembuka game ketiga.
- **9 easter egg**, termasuk **Rickroll di dalam game** (tidak membuka aplikasi lain; memakai lagu pesta orisinal karena lagu aslinya berhak cipta), plus meme ragebait.
- Musik & efek suara orisinal, volume bisa diatur di **⚙ ATUR**. Save otomatis saat tidur, saat misi selesai, dan saat masuk menu judul.

---

## 5. Petunjuk jalan cerita (spoiler ringan)

1. Balai Kota (utara taman) → **Bayu**.
2. Game Center (Pusat Kota, timur laut) → **Nadiya** (duel ketik).
3. Pos militer di timur Observatorium → bujuk penjaga dengan **Bayu**.
4. Bukit Meteor: kalahkan 5 alien, retas pod dengan **Nadiya**, lalu bawa **Rekaman Vorrath** ke Walikota.
5. Gerbang Energi di jembatan timur → retas dengan Nadiya → **Fiony** (Reaktor Fusi, bawa 4 Kabel) & **Natanael** (Pelabuhan, butuh Dongkrak).
6. Pohon tumbang di utara kota → angkat dengan Natanael → kumpulkan 5 Tanaman Obat → **Erine** (Rumah Sakit).
7. Rakit 7 modul di Markas. Setelah modul ke-3, para ilmuwan diculik: rakit **Garuda-1** di hangar bandara, lalu kejar kapal penculik.
8. Aktifkan **Menara Perisai** → serbu kapal induk dengan Garuda-1 → kalahkan Raja Vorrath → pilih takdir Bumi.

---

## 6. Mode debug (untuk belajar)

Buka `http://localhost:5173/?debug`, tekan **F12 → Console**, lalu coba:
```js
__state.koin = 999
__state.inv.ramuanMerah = 10
__state.supporters.push('a','b','c','d','e','f')   // tambah pendukung
```

---

## 7. Struktur folder

```
src/
  main.js            daftar semua scene
  state.js           data save game, item, Dukungan Bumi
  audio.js           musik & efek suara
  fx.js              efek visual elemen (api, air, petir, es, ...)
  data/
    map.js           peta + interior + rute NPC (dibuat otomatis)
    characters.js    7 karakter + 50 warga (dialog, hadiah favorit, permainan)
    gear.js          senjata elemen & outfit
    recipes.js       7 modul Perisai Bumi, Garuda-1, resep bengkel
    quests.js        misi utama
    npcQuests.js     80 misi warga
    dates.js         8 kencan Giri & Hana
    dialog.js        dialog cerita, arsip, kuis
    eggs.js, shops.js
  scenes/
    WorldScene.js    dunia, interior, NPC, alien, alur cerita
    UIScene.js       HUD, minimap, jurnal, menu warga, toko
    SpaceScene.js    minigame pesawat luar angkasa
    BossScene.js     pertarungan Raja Vorrath
    StoryScene.js    cutscene cerita & pilihan ending
    EndingScene.js   3 ending + kredit
    IntroScene.js, RecruitScene.js, DateScene.js, DiscoverScene.js,
    MiniGameScene.js, RickrollScene.js, TitleScene.js, BootScene.js
public/assets/       gambar, sprite, musik (semua dibuat orisinal)
```

made by **FvLL**
