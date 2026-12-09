# TintaPress — Server "Baca Online" (manga-api)

Salinan [febryardiansyah/manga-api](https://github.com/febryardiansyah/manga-api) (lisensi MIT) yang sudah diperbaiki untuk struktur Komiku saat ini:

- Halaman detail & chapter sekarang diambil dari `komiku.org` (domain lama `mangaku.guru` sudah mati).
- Info detail (tipe, author, status, genre, sinopsis) dibaca berdasarkan label tabel, bukan posisi.
- Banner pembuka di tiap chapter dilewati, gambar lazy-load (`data-src`) ikut terbaca.
- `endpoint` selalu berupa slug bersih (`maou-sama-retry-r`), tanpa domain/garis miring.
- Cache HTML 5 menit, User-Agent seperti browser, pesan error tanpa stack trace.

Website (`website/`) memanggil server ini lewat alamat di `website/config.js`.

## Jalankan lokal

```bash
cd server
npm install
npm run dev          # http://localhost:3000/api
```

Lalu buka website dengan `?api=http://localhost:3000/api`, contoh:
`http://localhost:8181/website/?api=http://localhost:3000/api#komik`

## Deploy ke VPS + Vercel (cara yang dipakai TintaPress)

1. Di VPS: `cd server && docker build -t tintapress-api . && docker run -d --name tintapress-api --restart unless-stopped -p 3010:3000 -v tintapress-data:/app/data tintapress-api` (volume `tintapress-data` menyimpan angka pengunjung supaya tidak hilang saat container dibuat ulang)
2. Buka port 3010 di firewall/security group VPS.
3. Ganti `IP_VPS` di `vercel.json` (root repo) dengan IP publik VPS.
4. `website/config.js` sudah berisi `"/manga-api"`. Vercel meneruskan `/manga-api/*` ke `http://IP_VPS:3010/api/*`, jadi browser tetap memakai HTTPS dari Vercel.

## Deploy ke VPS (Docker) dengan domain sendiri

```bash
cd server
docker build -t tintapress-api .
docker run -d --name tintapress-api --restart unless-stopped -p 3000:3000 tintapress-api
```

GitHub Pages memakai HTTPS, jadi API juga **harus HTTPS** (kalau tidak, browser memblokirnya). Paling mudah pakai Caddy di depan container:

```
# /etc/caddy/Caddyfile
api.domainkamu.my.id {
    reverse_proxy localhost:3000
}
```

Setelah itu isi `website/config.js`:

```js
window.TINTA_MANGA_API = "https://api.domainkamu.my.id/api";
```

## Deploy ke Render / Railway

Root directory: `server` · Build: `npm ci && npm run build` · Start: `npm start`.
Ambil URL HTTPS yang diberikan, tambahkan `/api`, isi ke `website/config.js`.

## Endpoint

| Path | Isi |
|---|---|
| `/api/manga/page/:n` | Update terbaru |
| `/api/manga/popular/:n` | Rekomendasi |
| `/api/manhwa/page/:n`, `/api/manhua/page/:n` | Manhwa / manhua |
| `/api/search/?q=judul` | Pencarian |
| `/api/genres`, `/api/genres/:slug/:n` | Genre |
| `/api/manga/detail/:slug` | Detail + daftar chapter |
| `/api/chapter/:slug` | Gambar halaman chapter |
| `/api/search/?q=judul` | Juga mencoba halaman 2-3 dan judul mirip (salah ketik); `fuzzy: true` kalau hasilnya hasil mirip |
| `/api/presence?id=<id acak>` | Penghitung pembaca: `online` (90 detik terakhir), `today` (sejak 00.00 WIB), `total`. Hanya id acak yang disimpan ke `data/presence.json`, IP tidak disimpan |

Catatan: ini scraper. Kalau Komiku mengganti tampilan atau memasang proteksi, selector di `routers/` perlu disesuaikan lagi.
