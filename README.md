# TINTA PRESS — Studio Komik & Webtoon Orisinal (`BLOK SELATAN`)

Platform baca & arsip komik vertikal bergaya *editorial manga zine* — dilengkapi serial perdana **BLOK SELATAN (Season 1: 5 Episode)** serta *pipeline* produksi webtoon terpisah (ilustrasi tanpa teks + *compositor* tipografi vektor).

## Fitur Website (`website/`)
- **Editorial Newsprint ↔ Sumi Dark Mode** — Tema kertas arsip hangat & mode tinta gelap tanpa estetika generik.
- **Cinema Reader v2.0** — Mode **Vertical Scroll (Webtoon)** & **Manga Flip**, Auto-Scroll (`1x`–`3x`), Dimmer kecerahan, 3 latar baca (`SUMI` / `KERTAS` / `MALAM`), suara hujan ambient opsional (Web Audio API), *bookmark*, riwayat **Lanjut Baca**, dan catatan kreator per episode (`localStorage`).
- **Peta Taktis 4 Sektor Interaktif** — Denah SVG interaktif kawasan Blok Selatan yang terhubung langsung ke tiap episode.
- **Tankōbon Character Databook** — Profil tokoh lengkap dengan kutipan, gaya tarung, dan bar statistik.
- **Galeri Key-Art Tanpa Teks + Lightbox Fullscreen**.
- **Baca Online** (`#komik`) — Direktori manga/manhwa/manhua bahasa Indonesia lengkap (update terbaru, rekomendasi, pencarian, daftar chapter) yang dibaca langsung di Cinema Reader. Datanya dari server `server/` (manga-api); atur alamatnya di `website/config.js`.
- **Studio Importer Lokal** — Tarik/pilih folder gambar (`.jpg`/`.png`/`.webp`) atau file `.pdf` komik lain langsung di browser untuk dibaca di Cinema Reader.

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
