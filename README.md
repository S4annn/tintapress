# TintaPress: komik orisinal & rak manga (`BLOK SELATAN`)

Website baca komik bergaya cetak manga: kertas putih, tinta hitam, panel berbingkai, screentone, dan satu stempel merah hanko. Berisi enam serial orisinal (termasuk **Blok Selatan, Season 1: 5 episode**), rak manga bahasa Indonesia dari server sendiri, serta *pipeline* produksi webtoon (ilustrasi tanpa teks + *compositor* tipografi vektor).

## Fitur website (`website/`)
- **Satu pembaca untuk semua**: komik orisinal dan manga dibaca di pembaca yang sama (gulir atau per halaman, gulir otomatis 1x sampai 3x, pengatur terang, 3 latar, suara hujan opsional, simpan episode, riwayat lanjut baca, komentar lokal).
- **Rak manga** (`#komik`): manga, manhwa, dan manhua bahasa Indonesia (baru update, rekomendasi, pencarian, daftar chapter) dari server `server/` (manga-api). Alamatnya diatur di `website/config.js`. Tidak ada lagi tautan ke situs baca luar.
- **Peta sektor interaktif**: denah SVG kawasan Blok Selatan, bisa dipakai dengan mouse atau keyboard, terhubung ke tiap episode.
- **Profil tokoh**: kutipan dalam balon kata, gaya bertarung, dan bar statistik.
- **Galeri tanpa teks** dengan lightbox layar penuh.
- **Mode terang dan malam**, font Dela Gothic One + Zen Kaku Gothic New di-host sendiri (`website/fonts/`, lisensi OFL).

## Struktur Folder
- `website/` — Aplikasi web statis (`index.html`, `styles.css`, `catalog.js`, `app.js`, `config.js`).
- `server/` — Server Node.js "Baca Online" (manga-api yang sudah diperbaiki). Lihat `server/README.md` untuk cara deploy.
- `vercel.json` — Meneruskan `/manga-api/*` ke server tersebut di VPS.
- `bible/` — Master Bible Season 1 (`SEASON_1_BIBLE.md`) & desain karakter terkunci (`CHARACTER_SHEETS.md`).
- `episodes/` — Storyboard deklaratif lengkap Episode 1–5 (`.json`).
- `engine/` — Mesin *compositor* vektor (`webtoon_composer.py`) & CLI builder (`build_episode.py`).
- `assets/` — Aset panel tanpa teks & referensi karakter terkunci.
- `output/` — Halaman webtoon vertikal (`.jpg`), file `.pdf` per episode, dan `reader.html`.

## Menjalankan Secara Lokal
```powershell
python -m http.server 8181
# Buka http://localhost:8181/website/
```

## Rebuild Episode (setelah menambah ilustrasi baru di `assets/epXX/`)
```powershell
python engine\build_episode.py --all
```

## Deploy ke GitHub Pages
Aktifkan **Settings → Pages → Deploy from a branch (`main`, folder `/ (root)`)** — file `index.html` di root otomatis mengarahkan pengunjung ke `/website/`.
