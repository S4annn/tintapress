// ============================================================================
// TINTA PRESS — Master Comic Catalog & Editorial Data
// Episode counts & pages auto-sync via `python engine/build_episode.py --all`
// ============================================================================

window.COMIC_CATALOG = {
  imprint: "TINTA PRESS",
  creator: {
    name: "STUDIO INDEPENDEN",
    role: "Kreator · Naskah · Arahan Visual",
    bio: "Arsip resmi serial webtoon dan komik orisinal. Setiap episode disusun melalui pipeline panel terpisah tanpa teks, referensi karakter terkunci, dan tipografi vektor bersih.",
    roadmap: [
      { label: "FASE 01", title: "Master Bible, 5 Episode Storyboard & 5 PDF", status: "SELESAI" },
      { label: "FASE 02", title: "Render Full-Color Episode 01 (6/12 Panel Selesai)", status: "BERJALAN" },
      { label: "FASE 03", title: "Render Episode 02–05 & Rilis Season 1 Lengkap", status: "ANTRIAN" },
      { label: "FASE 04", title: "Pengembangan Arc Season 2 — Dewan Pusat", status: "KONSEP" }
    ]
  },
  series: [
    {
      id: "blok-selatan",
      title: "BLOK SELATAN",
      tagline: "KEMBALINYA HANTU SELATAN",
      season: "SEASON 1",
      genre: "Action · Urban Drama",
      tags: ["action", "drama"],
      status: "SEASON 1 AKTIF",
      cover: "../assets/ep01/p02_damar_entrance.jpg",
      banner: "../assets/ep01/p01_establishing.jpg",
      synopsis:
        "Di ujung kota industri yang ditinggalkan aparat, hukum hanya milik yang terkuat. Dua tahun setelah menanggung kesalahan di Peron 4, Damar kembali saat senja turun—bukan untuk merebut takhta besi, melainkan karena mereka berani menyentuh adiknya.",
      episodes: [
        {
          id: "ep01",
          number: 1,
          title: "HUTANG LAMA",
          time_of_day: "Senja (18:00)",
          palette: ["#1a1e38", "#4d4c7d", "#c98ca7", "#f2b880"],
          summary: "Damar kembali ke gerbang beton Blok Selatan saat senja dan langsung disambut pipa besi Bima.",
          thumb: "../assets/ep01/p04_pipe_dodge.jpg",
          pages: [
            "../output/ep01/ep01_page01.jpg",
            "../output/ep01/ep01_page02.jpg",
            "../output/ep01/ep01_page03.jpg"
          ],
          pdf: "../output/ep01/blok_selatan_ep01.pdf",
          art_done: 6,
          art_total: 12
        },
        {
          id: "ep02",
          number: 2,
          title: "TARING UTARA",
          time_of_day: "Malam Hujan (21:30)",
          palette: ["#0f1529", "#1d2d50", "#e88c3a", "#f7c873"],
          summary: "Reuni tegang Damar dan Naya di bengkel tua pecah ketika Bima datang dengan 20 orang dan rantai besi.",
          thumb: "../assets/ep01/p03_bima_intro.jpg",
          pages: [
            "../output/ep02/ep02_page01.jpg",
            "../output/ep02/ep02_page02.jpg",
            "../output/ep02/ep02_page03.jpg"
          ],
          pdf: "../output/ep02/blok_selatan_ep02.pdf",
          art_done: 0,
          art_total: 12
        },
        {
          id: "ep03",
          number: 3,
          title: "PERON TERLARANG",
          time_of_day: "Tengah Malam Berkabut (00:30)",
          palette: ["#0d1824", "#243b53", "#5c8aa8", "#cfe0ec"],
          summary: "Kabut Peron 4 menyingkap tembok raksasa Guntur dan pengkhianatan tak terduga dari sahabat lama Damar.",
          thumb: "../assets/ep01/p01_establishing.jpg",
          pages: [
            "../output/ep03/ep03_page01.jpg",
            "../output/ep03/ep03_page02.jpg",
            "../output/ep03/ep03_page03.jpg"
          ],
          pdf: "../output/ep03/blok_selatan_ep03.pdf",
          art_done: 0,
          art_total: 12
        },
        {
          id: "ep04",
          number: 4,
          title: "PENGKHIANATAN BAJA",
          time_of_day: "Dini Hari di Gerbong Karat (03:00)",
          palette: ["#141320", "#3a2d34", "#c76b30", "#f4b97c"],
          summary: "Rahasia malam dua tahun lalu terbongkar di sela duel brutal melawan Guntur di antara gerbong kereta karat.",
          thumb: "../assets/ep01/p06b_damar_glare.jpg",
          pages: [
            "../output/ep04/ep04_page01.jpg",
            "../output/ep04/ep04_page02.jpg",
            "../output/ep04/ep04_page03.jpg"
          ],
          pdf: "../output/ep04/blok_selatan_ep04.pdf",
          art_done: 0,
          art_total: 12
        },
        {
          id: "ep05",
          number: 5,
          title: "TAKHTA BLOK SELATAN",
          time_of_day: "Fajar Menyingsing (05:30)",
          palette: ["#1a1b32", "#7a2e4d", "#f26b3a", "#ffd166"],
          summary: "Duel puncak di atap Menara Baja saat fajar pecah—Damar menghadapi Mahendra untuk mengakhiri malam panjang.",
          thumb: "../assets/ep01/p05_damar_eyes.jpg",
          pages: [
            "../output/ep05/ep05_page01.jpg",
            "../output/ep05/ep05_page02.jpg",
            "../output/ep05/ep05_page03.jpg",
            "../output/ep05/ep05_page04.jpg"
          ],
          pdf: "../output/ep05/blok_selatan_ep05.pdf",
          art_done: 0,
          art_total: 13
        }
      ],
      sectors: [
        {
          id: "utara",
          code: "SEKTOR 01",
          name: "BLOK UTARA",
          location: "Gerbang Masuk & Gang Beton",
          ruler: "BIMA \"TARING\"",
          threat: "TINGGI",
          epIndex: 0,
          epLabel: "EP 01–02",
          palette: ["#1a1e38", "#6d597a", "#c98ca7"],
          desc: "Pintu gerbang utama kawasan Blok Selatan. Wilayah sarang pungli harian dan arena uji nyali bagi siapa pun yang berani melangkah masuk."
        },
        {
          id: "bengkel",
          code: "SEKTOR 02",
          name: "BENGKEL TUA",
          location: "Sudut Jalan Industri Selatan",
          ruler: "NAYA (ZONA WARGA)",
          threat: "TERANCAM",
          epIndex: 1,
          epLabel: "EP 02",
          palette: ["#0f1529", "#28385e", "#e88c3a"],
          desc: "Bengkel motor peninggalan keluarga Damar. Satu-satunya tempat yang masih bertahan dari pemalakan—hingga surat ancaman dikirim ke pintu mereka."
        },
        {
          id: "peron4",
          code: "SEKTOR 03",
          name: "PERON 4",
          location: "Stasiun Barang & Gerbong Karat",
          ruler: "GUNTUR & RENDI \"KACA\"",
          threat: "EKSTREM",
          epIndex: 2,
          epLabel: "EP 03–04",
          palette: ["#0d1824", "#36556e", "#7ea8c4"],
          desc: "Bekas stasiun kereta barang yang berkabut setiap tengah malam. Lokasi insiden berdarah dua tahun lalu dan gerbang terakhir menuju puncak."
        },
        {
          id: "menara",
          code: "SEKTOR 04",
          name: "MENARA BAJA",
          location: "Atap Gudang Air Tertinggi",
          ruler: "MAHENDRA \"RAJA BESI\"",
          threat: "PUNCAK",
          epIndex: 4,
          epLabel: "EP 05 FINALE",
          palette: ["#1a1b32", "#b83b5e", "#f26b3a"],
          desc: "Takhta absolut Blok Selatan yang hanya bisa dinaiki dengan kunci gembok besi. Tempat duel penentuan saat langit fajar menyingsing."
        }
      ],
      characters: [
        {
          name: "DAMAR",
          alias: "MANTAN PENGUASA // HANTU SELATAN",
          sector: "BLOK SELATAN",
          age: "18 Tahun",
          style: "Street Boxing Presisi & Clinch Muay Thai",
          quote: "Aku tidak butuh takhta. Cukup pastikan tak ada lagi yang menangis di sini.",
          debutEp: 0,
          portrait: "../assets/ep01/p02_damar_entrance.jpg",
          stats: { kekuatan: 88, kecepatan: 94, taktik: 92, ketahanan: 90 },
          bio: "Tenang, presisi, dan tak banyak bicara. Dua tahun lalu ia menanggung kesalahan di Peron 4 demi menyelamatkan adik dan sahabatnya."
        },
        {
          name: "BIMA",
          alias: "KETUA BLOK UTARA // TARING",
          sector: "BLOK UTARA",
          age: "19 Tahun",
          style: "Brawl Agresif, Pipa & Rantai Besi",
          quote: "Dua tahun hilang... berani juga balik sendirian.",
          debutEp: 0,
          portrait: "../assets/ep01/p03_bima_intro.jpg",
          stats: { kekuatan: 82, kecepatan: 74, taktik: 58, ketahanan: 78 },
          bio: "Penguasa gerbang utara yang brutal dan temperamental. Mengandalkan rantai besi, intimidasi, dan puluhan anak buah."
        },
        {
          name: "NAYA",
          alias: "ADIK DAMAR // PENJAGA BENGKEL",
          sector: "BENGKEL TUA",
          age: "16 Tahun",
          style: "Teknisi Bengkel & Kunci Inggris",
          quote: "Kalau Kakak berkelahi lagi, siapa yang bakal pulang utuh?",
          debutEp: 1,
          portrait: null,
          debut: "DEBUT EPISODE 02",
          stats: { kekuatan: 45, kecepatan: 62, taktik: 76, ketahanan: 84 },
          bio: "Keras kepala dan mandiri. Mengurus bengkel tua keluarga sendirian selama Damar pergi, namun menjadi sasaran surat ancaman."
        },
        {
          name: "RENDI",
          alias: "AHLI STRATEGI // KACA",
          sector: "SEKTOR TIMUR",
          age: "18 Tahun",
          style: "Strategi Wilayah & Manipulasi Informasi",
          quote: "Blok Selatan yang kau kenal sudah mati dua tahun lalu.",
          debutEp: 2,
          portrait: null,
          debut: "DEBUT EPISODE 03",
          stats: { kekuatan: 52, kecepatan: 68, taktik: 98, ketahanan: 65 },
          bio: "Mantan sahabat terbaik Damar dengan kacamata retak. Kini berdiri di sisi Mahendra—menyembunyikan rahasia kelam dua tahun lalu."
        },
        {
          name: "GUNTUR",
          alias: "PENJAGA PERON 4 // PALANG BESI",
          sector: "PERON 4",
          age: "21 Tahun",
          style: "Grappling Brutal & Palang Rel Baja",
          quote: "...",
          debutEp: 2,
          portrait: null,
          debut: "DEBUT EPISODE 03",
          stats: { kekuatan: 97, kecepatan: 56, taktik: 60, ketahanan: 96 },
          bio: "Petarung raksasa pendiam bertenaga banteng yang menghancurkan pilar beton dengan satu ayunan palang besi."
        },
        {
          name: "MAHENDRA",
          alias: "PENGUASA PUNCAK // RAJA BESI",
          sector: "MENARA BAJA",
          age: "22 Tahun",
          style: "Full-Contact Kickboxing & Dominasi Fisik",
          quote: "Mari lihat apakah taringmu masih setajam dulu, Hantu Selatan.",
          debutEp: 4,
          portrait: null,
          debut: "DEBUT EPISODE 04–05",
          stats: { kekuatan: 95, kecepatan: 91, taktik: 89, ketahanan: 93 },
          bio: "Pemimpin karismatik sekaligus kejam yang merebut Blok Selatan dan duduk di atas takhta besi di atap menara."
        }
      ],
      gallery: [
        {
          id: "art-01",
          title: "GERBANG SENJA BLOK SELATAN",
          tag: "EP 01 · ESTABLISHING 16:9",
          src: "../assets/ep01/p01_establishing.jpg",
          note: "Palet pembuka ungu-indigo dengan langit lavender-persik dan gang beton basah."
        },
        {
          id: "art-02",
          title: "KEMBALINYA DAMAR",
          tag: "EP 01 · HERO ENTRANCE 3:4",
          src: "../assets/ep01/p02_damar_entrance.jpg",
          note: "Referensi karakter utama Damar — jaket bomber terbuka, perban tangan, siluet geng di belakang."
        },
        {
          id: "art-03",
          title: "TARING DI PAGAR BETON",
          tag: "EP 01 · LOW-ANGLE 4:3",
          src: "../assets/ep01/p03_bima_intro.jpg",
          note: "Referensi karakter Bima — sudut kamera rendah menegaskan arogansi Ketua Blok Utara."
        },
        {
          id: "art-04",
          title: "SAMBUTAN PIPA BESI",
          tag: "EP 01 · ACTION DODGE 3:4",
          src: "../assets/ep01/p04_pipe_dodge.jpg",
          note: "Panel aksi murni tanpa teks sebelum penambahan efek suara vektor WUUUSSH!! dan SWISH!."
        },
        {
          id: "art-05",
          title: "TATAPAN EMAS",
          tag: "EP 01 · EXTREME CLOSE-UP 16:9",
          src: "../assets/ep01/p05_damar_eyes.jpg",
          note: "Jeda dramatis sebelum layar hitam (...) dan konfrontasi split-screen klimaks."
        },
        {
          id: "art-06",
          title: "AMUK BIMA (SPLIT-SCREEN A)",
          tag: "EP 01 · STANDOFF 1:1",
          src: "../assets/ep01/p06a_bima_glare.jpg",
          note: "Aset terpisah untuk sisi kiri-atas diagonal split-screen agar ekspresi & proporsi presisi."
        },
        {
          id: "art-07",
          title: "TATAPAN DINGIN (SPLIT-SCREEN B)",
          tag: "EP 01 · STANDOFF 1:1",
          src: "../assets/ep01/p06b_damar_glare.jpg",
          note: "Aset terpisah sisi kanan-bawah yang dipotong diagonal vektor di engine compositor."
        }
      ]
    }
  ]
};
