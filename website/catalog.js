// ============================================================================
// TINTA PRESS: Master Comic Catalog & Editorial Data
// Episode counts & pages auto-sync via `python engine/build_episode.py --all`
// ============================================================================

window.COMIC_CATALOG = {
  imprint: "TINTA PRESS",
  schedule_days: ["SENIN", "SELASA", "RABU", "KAMIS", "JUMAT", "SABTU"],
  series: [
    {
      id: "blok-selatan",
      title: "BLOK SELATAN",
      tagline: "KEMBALINYA HANTU SELATAN",
      season: "SEASON 1",
      genre: "Action · Urban Drama",
      tags: ["action", "drama"],
      status: "SEASON 1 LENGKAP",
      release_day: "SENIN",
      views: "128,4 RB",
      rating: "9.9",
      accent: "#d62828",
      cover: "../assets/ep01/p02_damar_entrance.jpg",
      banner: "../assets/ep01/p01_establishing.jpg",
      synopsis:
        "Di ujung kota industri yang ditinggalkan aparat, hukum hanya milik yang terkuat. Dua tahun setelah menanggung kesalahan di Peron 4, Damar kembali saat senja turun, bukan untuk merebut takhta besi, melainkan karena mereka berani menyentuh adiknya.",
      episodes: [
              {
                      "id": "ep01",
                      "number": 1,
                      "title": "HUTANG LAMA",
                      "time_of_day": "Senja (18:00)",
                      "thumb": "../assets/ep01/p04_pipe_dodge.jpg",
                      "pages": [
                              "../output/ep01/ep01_page01.jpg",
                              "../output/ep01/ep01_page02.jpg",
                              "../output/ep01/ep01_page03.jpg"
                      ],
                      "pdf": "../output/ep01/blok_selatan_ep01.pdf",
                      "art_done": 10,
                      "art_total": 12,
                      "palette": [
                              "#1a1e38",
                              "#4d4c7d",
                              "#c98ca7",
                              "#f2b880"
                      ],
                      "summary": "Damar kembali ke gerbang beton Blok Selatan saat senja dan langsung disambut pipa besi Bima.",
                      "read_time": "4 mnt baca",
                      "likes": 2480
              },
              {
                      "id": "ep02",
                      "number": 2,
                      "title": "TARING UTARA",
                      "time_of_day": "Malam Hujan (21:30)",
                      "thumb": "../assets/ep01/p03_bima_intro.jpg",
                      "pages": [
                              "../output/ep02/ep02_page01.jpg",
                              "../output/ep02/ep02_page02.jpg",
                              "../output/ep02/ep02_page03.jpg"
                      ],
                      "pdf": "../output/ep02/blok_selatan_ep02.pdf",
                      "art_done": 1,
                      "art_total": 12,
                      "palette": [
                              "#0f1529",
                              "#1d2d50",
                              "#e88c3a",
                              "#f7c873"
                      ],
                      "summary": "Reuni tegang Damar dan Naya di bengkel tua pecah ketika Bima datang dengan 20 orang dan rantai besi.",
                      "read_time": "4 mnt baca",
                      "likes": 2190
              },
              {
                      "id": "ep03",
                      "number": 3,
                      "title": "PERON TERLARANG",
                      "time_of_day": "Tengah Malam Berkabut (00:30)",
                      "thumb": "../assets/ep01/p01_establishing.jpg",
                      "pages": [
                              "../output/ep03/ep03_page01.jpg",
                              "../output/ep03/ep03_page02.jpg",
                              "../output/ep03/ep03_page03.jpg"
                      ],
                      "pdf": "../output/ep03/blok_selatan_ep03.pdf",
                      "art_done": 2,
                      "art_total": 12,
                      "palette": [
                              "#0d1824",
                              "#243b53",
                              "#5c8aa8",
                              "#cfe0ec"
                      ],
                      "summary": "Kabut Peron 4 menyingkap tembok raksasa Guntur dan pengkhianatan tak terduga dari sahabat lama Damar.",
                      "read_time": "4 mnt baca",
                      "likes": 1980
              },
              {
                      "id": "ep04",
                      "number": 4,
                      "title": "PENGKHIANATAN BAJA",
                      "time_of_day": "Dini Hari di Gerbong Karat (03:00)",
                      "thumb": "../assets/ep01/p06b_damar_glare.jpg",
                      "pages": [
                              "../output/ep04/ep04_page01.jpg",
                              "../output/ep04/ep04_page02.jpg",
                              "../output/ep04/ep04_page03.jpg"
                      ],
                      "pdf": "../output/ep04/blok_selatan_ep04.pdf",
                      "art_done": 0,
                      "art_total": 12,
                      "palette": [
                              "#141320",
                              "#3a2d34",
                              "#c76b30",
                              "#f4b97c"
                      ],
                      "summary": "Rahasia malam dua tahun lalu terbongkar di sela duel brutal melawan Guntur di antara gerbong kereta karat.",
                      "read_time": "4 mnt baca",
                      "likes": 2310
              },
              {
                      "id": "ep05",
                      "number": 5,
                      "title": "TAKHTA BLOK SELATAN",
                      "time_of_day": "Fajar Menyingsing (05:30)",
                      "thumb": "../assets/ep01/p05_damar_eyes.jpg",
                      "pages": [
                              "../output/ep05/ep05_page01.jpg",
                              "../output/ep05/ep05_page02.jpg",
                              "../output/ep05/ep05_page03.jpg",
                              "../output/ep05/ep05_page04.jpg"
                      ],
                      "pdf": "../output/ep05/blok_selatan_ep05.pdf",
                      "art_done": 1,
                      "art_total": 13,
                      "palette": [
                              "#1a1b32",
                              "#7a2e4d",
                              "#f26b3a",
                              "#ffd166"
                      ],
                      "summary": "Duel puncak di atap Menara Baja saat fajar pecah, Damar menghadapi Mahendra untuk mengakhiri malam panjang.",
                      "read_time": "5 mnt baca",
                      "likes": 3120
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
          desc: "Bengkel motor peninggalan keluarga Damar. Satu-satunya tempat yang masih bertahan dari pemalakan, hingga surat ancaman dikirim ke pintu mereka."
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
          portrait: "../assets/characters/naya.jpg",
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
          portrait: "../assets/characters/rendi.jpg",
          stats: { kekuatan: 52, kecepatan: 68, taktik: 98, ketahanan: 65 },
          bio: "Mantan sahabat terbaik Damar dengan kacamata retak. Kini berdiri di sisi Mahendra, menyembunyikan rahasia kelam dua tahun lalu."
        },
        {
          name: "GUNTUR",
          alias: "PENJAGA PERON 4 // PALANG BESI",
          sector: "PERON 4",
          age: "21 Tahun",
          style: "Grappling Brutal & Palang Rel Baja",
          quote: "...",
          debutEp: 2,
          portrait: "../assets/characters/guntur.jpg",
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
          portrait: "../assets/characters/mahendra.jpg",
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
          note: "Referensi karakter utama Damar: jaket bomber terbuka, perban tangan, siluet geng di belakang."
        },
        {
          id: "art-03",
          title: "TARING DI PAGAR BETON",
          tag: "EP 01 · LOW-ANGLE 4:3",
          src: "../assets/ep01/p03_bima_intro.jpg",
          note: "Referensi karakter Bima: sudut kamera rendah menegaskan arogansi Ketua Blok Utara."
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
    },
    // === EXTRA_SERIES_START ===
    {
          "id": "kereta-terakhir",
          "title": "KERETA TERAKHIR 00:07",
          "tagline": "JANGAN NAIK JIKA KAU MASIH PUNYA BAYANGAN",
          "season": "SEASON 1",
          "genre": "Supernatural Horror · Mystery",
          "tags": [
                "horror",
                "mystery"
          ],
          "status": "SEASON 1 LENGKAP",
          "release_day": "SELASA",
          "views": "42,8 RB",
          "rating": "9.7",
          "accent": "#1e8c75",
          "cover": "../assets/series/kereta-terakhir/cover.jpg",
          "banner": "../assets/series/kereta-terakhir/cover.jpg",
          "synopsis": "Setiap malam pukul 00:07, satu rangkaian KRL tua berhenti di peron kosong yang tak ada di jadwal resmi. Raka, masinis magang yang mencari kakaknya yang hilang 3 tahun lalu, nekat melangkah masuk ke gerbong yang seluruh penumpangnya tidak memiliki bayangan.",
          "episodes": [
                {
                      "id": "ep01",
                      "number": 1,
                      "title": "PERON NOL",
                      "time_of_day": "Tengah Malam (00:05)",
                      "palette": [
                            "#081414",
                            "#1a3d3c",
                            "#49b69b",
                            "#d9e6e2"
                      ],
                      "summary": "Lampu peron berkedip hijau saat jadwal digital berubah sendiri menjadi 00:07, dan kereta tua tanpa masinis meluncur masuk.",
                      "read_time": "3 mnt baca",
                      "likes": 995,
                      "thumb": "../assets/series/kereta-terakhir/cover.jpg",
                      "pages": [
                            "../output/kereta-terakhir/ep01/ep01_page01.jpg",
                            "../output/kereta-terakhir/ep01/ep01_page02.jpg"
                      ],
                      "pdf": "../output/kereta-terakhir/ep01/kereta-terakhir_ep01.pdf"
                },
                {
                      "id": "ep02",
                      "number": 2,
                      "title": "GERBONG TANPA BAYANGAN",
                      "time_of_day": "00:14: Di Dalam Kereta",
                      "palette": [
                            "#081414",
                            "#1a3d3c",
                            "#49b69b",
                            "#d9e6e2"
                      ],
                      "summary": "Raka menyadari lantai di bawah kaki para penumpang benar-benar kosong tanpa bayangan, dan seorang gadis menarik lengannya.",
                      "read_time": "3 mnt baca",
                      "likes": 1170,
                      "thumb": "../assets/series/kereta-terakhir/cover.jpg",
                      "pages": [
                            "../output/kereta-terakhir/ep02/ep02_page01.jpg",
                            "../output/kereta-terakhir/ep02/ep02_page02.jpg"
                      ],
                      "pdf": "../output/kereta-terakhir/ep02/kereta-terakhir_ep02.pdf"
                },
                {
                      "id": "ep03",
                      "number": 3,
                      "title": "STASIUN AKHIR",
                      "time_of_day": "00:29: Menuju Lokomotif",
                      "palette": [
                            "#081414",
                            "#1a3d3c",
                            "#49b69b",
                            "#d9e6e2"
                      ],
                      "summary": "Berlari menembus gerbong yang memanjang tanpa ujung, Raka menemukan suara kakaknya di ruang kemudi lokomotif.",
                      "read_time": "3 mnt baca",
                      "likes": 1345,
                      "thumb": "../assets/series/kereta-terakhir/cover.jpg",
                      "pages": [
                            "../output/kereta-terakhir/ep03/ep03_page01.jpg",
                            "../output/kereta-terakhir/ep03/ep03_page02.jpg"
                      ],
                      "pdf": "../output/kereta-terakhir/ep03/kereta-terakhir_ep03.pdf"
                }
          ],
          "characters": [
                {
                      "name": "RAKA",
                      "alias": "MASINIS MAGANG // PENCARI",
                      "sector": "PERON NOL",
                      "age": "20 Tahun",
                      "style": "Observasi Jalur & Senter Darurat",
                      "quote": "Kalau Kakak masih ada di jalur ini, aku akan menjemputnya.",
                      "debutEp": 0,
                      "portrait": "../assets/characters/raka.jpg",
                      "debut": "PROTAGONIS",
                      "stats": {
                            "kekuatan": 58,
                            "kecepatan": 74,
                            "taktik": 86,
                            "ketahanan": 88
                      },
                      "bio": "Masinis magang pendiam yang menemukan jam saku kakaknya tertinggal di dekat rel mati Stasiun Manggarai."
                },
                {
                      "name": "KONDEKTUR 07",
                      "alias": "PENJAGA GERBONG // TANPA WAJAH",
                      "sector": "GERBONG 01",
                      "age": "Tak Diketahui",
                      "style": "Pemeriksa Tiket Jiwa",
                      "quote": "Tiket pulang hanya berlaku bagi yang belum menoleh ke belakang.",
                      "debutEp": 0,
                      "portrait": "../assets/characters/kondektur.jpg",
                      "debut": "ENTITAS UTAMA",
                      "stats": {
                            "kekuatan": 90,
                            "kecepatan": 82,
                            "taktik": 94,
                            "ketahanan": 99
                      },
                      "bio": "Sosok berseragam masinis tua tahun 1980-an yang muncul setiap pintu otomatis menutup tepat pukul 00:07."
                },
                {
                      "name": "SARI",
                      "alias": "PENUMPANG GERBONG 4",
                      "sector": "GERBONG 04",
                      "age": "19 Tahun",
                      "style": "Ingatan Terpotong",
                      "quote": "Jangan duduk di kursi dekat jendela, mereka suka mengetuk dari luar.",
                      "debutEp": 1,
                      "portrait": "../assets/characters/sari.jpg",
                      "debut": "DEBUT EP 02",
                      "stats": {
                            "kekuatan": 44,
                            "kecepatan": 65,
                            "taktik": 84,
                            "ketahanan": 72
                      },
                      "bio": "Satu-satunya penumpang yang masih menyadari bahwa kereta ini tidak pernah benar-benar tiba di stasiun tujuan."
                },
                {
                      "name": "BAGAS",
                      "alias": "KAKAK RAKA // MASINIS HILANG",
                      "sector": "LOKOMOTIF",
                      "age": "25 Tahun",
                      "style": "Peta Rel Bawah Tanah",
                      "quote": "Hentikan rem darurat sebelum melewati Terowongan Kelima.",
                      "debutEp": 2,
                      "portrait": "../assets/characters/bagas.jpg",
                      "debut": "DEBUT EP 03",
                      "stats": {
                            "kekuatan": 72,
                            "kecepatan": 70,
                            "taktik": 92,
                            "ketahanan": 85
                      },
                      "bio": "Kakak Raka yang menghilang tiga tahun silam saat bertugas di shift tengah malam."
                }
          ]
    },
    {
          "id": "neon-jakarta",
          "title": "NEON JAKARTA 2089",
          "tagline": "INGATANMU ADALAH BARANG SELUNDUPAN",
          "season": "SEASON 1",
          "genre": "Cyberpunk · Sci-Fi Action",
          "tags": [
                "cyberpunk",
                "action"
          ],
          "status": "SEASON 1 LENGKAP",
          "release_day": "RABU",
          "views": "58,3 RB",
          "rating": "9.7",
          "accent": "#e8452c",
          "cover": "../assets/series/neon-jakarta/cover.jpg",
          "banner": "../assets/series/neon-jakarta/cover.jpg",
          "synopsis": "Di bawah kubah pelindung banjir megakota Jakarta 2089, kurir memori ilegal bernama Kael ('Volt') mencuri chip kenangan terlarang milik korporasi Nusantara Grid, dan menemukan wajahnya sendiri dalam berkas proyek eksperimen yang seharusnya sudah dimusnahkan.",
          "episodes": [
                {
                      "id": "ep01",
                      "number": 1,
                      "title": "KURIR MEMORI",
                      "time_of_day": "22:40: Hujan Neon",
                      "palette": [
                            "#0c0f1d",
                            "#1b2240",
                            "#ff4d2e",
                            "#38e4d9"
                      ],
                      "summary": "Melompati gedung pencakar langit di bawah kubah banjir, Kael kabur dari drone Nusantara Grid dengan chip merah di tangannya.",
                      "read_time": "3 mnt baca",
                      "likes": 995,
                      "thumb": "../assets/series/neon-jakarta/cover.jpg",
                      "pages": [
                            "../output/neon-jakarta/ep01/ep01_page01.jpg",
                            "../output/neon-jakarta/ep01/ep01_page02.jpg"
                      ],
                      "pdf": "../output/neon-jakarta/ep01/neon-jakarta_ep01.pdf"
                },
                {
                      "id": "ep02",
                      "number": 2,
                      "title": "SEKTOR BAWAH TANGGUL",
                      "time_of_day": "01:15: Pasar Gelap",
                      "palette": [
                            "#0c0f1d",
                            "#1b2240",
                            "#ff4d2e",
                            "#38e4d9"
                      ],
                      "summary": "Unit pembersih Nusantara Grid dipimpin Kapten Vera mengepung pasar bawah tanggul untuk merebut paksa chip 09.",
                      "read_time": "3 mnt baca",
                      "likes": 1170,
                      "thumb": "../assets/series/neon-jakarta/cover.jpg",
                      "pages": [
                            "../output/neon-jakarta/ep02/ep02_page01.jpg",
                            "../output/neon-jakarta/ep02/ep02_page02.jpg"
                      ],
                      "pdf": "../output/neon-jakarta/ep02/neon-jakarta_ep02.pdf"
                },
                {
                      "id": "ep03",
                      "number": 3,
                      "title": "PROTOKOL HANTU",
                      "time_of_day": "03:00: Menara Kubah",
                      "palette": [
                            "#0c0f1d",
                            "#1b2240",
                            "#ff4d2e",
                            "#38e4d9"
                      ],
                      "summary": "Kael mengaktifkan cadangan memori di dalam chip 09, membuka kembali kemampuan bertarung yang lama terkunci di otaknya.",
                      "read_time": "3 mnt baca",
                      "likes": 1345,
                      "thumb": "../assets/series/neon-jakarta/cover.jpg",
                      "pages": [
                            "../output/neon-jakarta/ep03/ep03_page01.jpg",
                            "../output/neon-jakarta/ep03/ep03_page02.jpg"
                      ],
                      "pdf": "../output/neon-jakarta/ep03/neon-jakarta_ep03.pdf"
                }
          ],
          "characters": [
                {
                      "name": "KAEL",
                      "alias": "KURIR MEMORI // VOLT",
                      "sector": "SEKTOR TANGGUL",
                      "age": "21 Tahun",
                      "style": "Parkour Cyber-Frame & Taser Glove",
                      "quote": "Di kota ini, nyawa murah, yang mahal cuma kebenaran.",
                      "debutEp": 0,
                      "portrait": "../assets/characters/kael.jpg",
                      "debut": "PROTAGONIS",
                      "stats": {
                            "kekuatan": 78,
                            "kecepatan": 95,
                            "taktik": 84,
                            "ketahanan": 80
                      },
                      "bio": "Kurir data bawah tanah dengan implan refleks optik murah yang berlari di atas atap menara hujan asam."
                },
                {
                      "name": "MIRA",
                      "alias": "PERETAS SINYAL // ECHO",
                      "sector": "PASAR GLODOK 2.0",
                      "age": "19 Tahun",
                      "style": "Drone Jammer & Dekripsi Neural",
                      "quote": "Chip yang kau curi itu bukan data bank, Kael. Itu namamu.",
                      "debutEp": 0,
                      "portrait": "../assets/characters/mira.jpg",
                      "debut": "PARTNER",
                      "stats": {
                            "kekuatan": 48,
                            "kecepatan": 76,
                            "taktik": 97,
                            "ketahanan": 64
                      },
                      "bio": "Teknisi peretas dari pasar gelap elektronik bawah tanggul yang memandu Kael lewat kanal radio terenkripsi."
                },
                {
                      "name": "KAPTEN VERA",
                      "alias": "EKSEKUTOR NUSANTARA GRID",
                      "sector": "MENARA KUBAH",
                      "age": "28 Tahun",
                      "style": "Exo-Blade & Drone Pemburu",
                      "quote": "Aset hilang nomor 09 harus kembali, utuh atau dalam bentuk chip.",
                      "debutEp": 1,
                      "portrait": "../assets/characters/vera.jpg",
                      "debut": "ANTAGONIS",
                      "stats": {
                            "kekuatan": 92,
                            "kecepatan": 90,
                            "taktik": 88,
                            "ketahanan": 91
                      },
                      "bio": "Komandan unit pembersih korporasi yang tak pernah gagal melacak buronan di seluruh 40 lantai kota."
                }
          ]
    },
    {
          "id": "warung-kopi",
          "title": "WARUNG KOPI PUKUL TIGA",
          "tagline": "SECANGKIR KOPI UNTUK SATU PENYESALAN",
          "season": "SEASON 1",
          "genre": "Slice of Life · Healing Drama",
          "tags": [
                "slice-of-life",
                "drama"
          ],
          "status": "SEASON 1 LENGKAP",
          "release_day": "KAMIS",
          "views": "36,4 RB",
          "rating": "9.7",
          "accent": "#b86b24",
          "cover": "../assets/series/warung-kopi/cover.jpg",
          "banner": "../assets/series/warung-kopi/cover.jpg",
          "synopsis": "Di sudut gang sempit Yogyakarta, sebuah warung kopi kecil hanya buka dari tengah malam sampai subuh. Bapak Sena dan cucunya Laras memberi secangkir kopi tubruk gratis bagi siapa pun yang mau menuliskan satu penyesalan di buku catatan warung.",
          "episodes": [
                {
                      "id": "ep01",
                      "number": 1,
                      "title": "TAMU PERTAMA",
                      "time_of_day": "01:10: Gang Yogyakarta",
                      "palette": [
                            "#1f1611",
                            "#523627",
                            "#d9934c",
                            "#f7e3c6"
                      ],
                      "summary": "Seorang pekerja kantoran yang baru kehilangan pekerjaannya tersesat masuk ke warung kecil berbau kopi arang.",
                      "read_time": "3 mnt baca",
                      "likes": 995,
                      "thumb": "../assets/series/warung-kopi/cover.jpg",
                      "pages": [
                            "../output/warung-kopi/ep01/ep01_page01.jpg",
                            "../output/warung-kopi/ep01/ep01_page02.jpg"
                      ],
                      "pdf": "../output/warung-kopi/ep01/warung-kopi_ep01.pdf"
                },
                {
                      "id": "ep02",
                      "number": 2,
                      "title": "HUJAN DI ATAS CANGKIR",
                      "time_of_day": "02:45: Gerimis Subuh",
                      "palette": [
                            "#1f1611",
                            "#523627",
                            "#d9934c",
                            "#f7e3c6"
                      ],
                      "summary": "Dua musisi jalanan yang berselisih paham berteduh di warung yang sama, dan menemukan sketsa lama mereka di dinding.",
                      "read_time": "3 mnt baca",
                      "likes": 1170,
                      "thumb": "../assets/series/warung-kopi/cover.jpg",
                      "pages": [
                            "../output/warung-kopi/ep02/ep02_page01.jpg",
                            "../output/warung-kopi/ep02/ep02_page02.jpg"
                      ],
                      "pdf": "../output/warung-kopi/ep02/warung-kopi_ep02.pdf"
                },
                {
                      "id": "ep03",
                      "number": 3,
                      "title": "SURAT UNTUK BESOK",
                      "time_of_day": "04:50: Menjelang Pagi",
                      "palette": [
                            "#1f1611",
                            "#523627",
                            "#d9934c",
                            "#f7e3c6"
                      ],
                      "summary": "Saat warung hendak tutup, Laras menemukan halaman pertama buku catatan yang ternyata ditulis sendiri oleh kakeknya bertahun lalu.",
                      "read_time": "3 mnt baca",
                      "likes": 1345,
                      "thumb": "../assets/series/warung-kopi/cover.jpg",
                      "pages": [
                            "../output/warung-kopi/ep03/ep03_page01.jpg",
                            "../output/warung-kopi/ep03/ep03_page02.jpg"
                      ],
                      "pdf": "../output/warung-kopi/ep03/warung-kopi_ep03.pdf"
                }
          ],
          "characters": [
                {
                      "name": "PAK SENA",
                      "alias": "PERACIK KOPI // PENJAGA BUKU",
                      "sector": "GANG SELATAN YOGYA",
                      "age": "67 Tahun",
                      "style": "Kopi Tubruk Arang & Pendengar Sunyi",
                      "quote": "Kopi yang pahit tidak dibuat untuk dibuang, Nak. Cukup diminum pelan-pelan.",
                      "debutEp": 0,
                      "portrait": "../assets/characters/sena.jpg",
                      "debut": "PROTAGONIS",
                      "stats": {
                            "kekuatan": 40,
                            "kecepatan": 45,
                            "taktik": 90,
                            "ketahanan": 94
                      },
                      "bio": "Pensiunan penyair yang membuka warung kopi tengah malam sejak istrinya berpulang."
                },
                {
                      "name": "LARAS",
                      "alias": "CUCU PAK SENA // ILUSTRATOR",
                      "sector": "MEJA KAYU",
                      "age": "21 Tahun",
                      "style": "Sketsa Pensil & Teh Jahe",
                      "quote": "Setiap tamu selalu pulang dengan bahu sedikit lebih ringan.",
                      "debutEp": 0,
                      "portrait": "../assets/characters/laras.jpg",
                      "debut": "CO-PROTAGONIS",
                      "stats": {
                            "kekuatan": 42,
                            "kecepatan": 60,
                            "taktik": 85,
                            "ketahanan": 82
                      },
                      "bio": "Mahasiswi seni yang membantu kakeknya sambil diam-diam menggambar potret kecil para tamu malam."
                }
          ]
    },
    {
          "id": "pedang-tanah-merah",
          "title": "PEDANG TANAH MERAH",
          "tagline": "DI BAWAH KABUT BESI, SATU BILAH MENENTUKAN TAKDIR",
          "season": "SEASON 1",
          "genre": "Historical Silat · Fantasy Action",
          "tags": [
                "fantasy",
                "action"
          ],
          "status": "SEASON 1 LENGKAP",
          "release_day": "JUMAT",
          "views": "49,1 RB",
          "rating": "9.7",
          "accent": "#b3261e",
          "cover": "../assets/series/pedang-tanah-merah/cover.jpg",
          "banner": "../assets/series/pedang-tanah-merah/cover.jpg",
          "synopsis": "Di era kerajaan Nusantara kuno yang terbelah oleh perang kabut besi, pendekar bayaran bermata satu bernama Surya mengawal gulungan peta pusaka menuju Gunung Api, dikejar tujuh panglima bayangan Laskar Gading.",
          "episodes": [
                {
                      "id": "ep01",
                      "number": 1,
                      "title": "SUMPAH BESI",
                      "time_of_day": "Senja Vulkanik",
                      "palette": [
                            "#1a0e0e",
                            "#6e1d1d",
                            "#d49a3a",
                            "#f2dfc4"
                      ],
                      "summary": "Di kedai pinggir jurang berdebu merah, Surya menerima keping emas terakhir dari Kirana tepat saat pasukan berkuda Laskar Gading tiba.",
                      "read_time": "3 mnt baca",
                      "likes": 995,
                      "thumb": "../assets/series/pedang-tanah-merah/cover.jpg",
                      "pages": [
                            "../output/pedang-tanah-merah/ep01/ep01_page01.jpg",
                            "../output/pedang-tanah-merah/ep01/ep01_page02.jpg"
                      ],
                      "pdf": "../output/pedang-tanah-merah/ep01/pedang-tanah-merah_ep01.pdf"
                },
                {
                      "id": "ep02",
                      "number": 2,
                      "title": "PENYERGAPAN LEMBAH KABUT",
                      "time_of_day": "Malam Berkabut",
                      "palette": [
                            "#1a0e0e",
                            "#6e1d1d",
                            "#d49a3a",
                            "#f2dfc4"
                      ],
                      "summary": "Di jembatan gantung yang bergoyang di atas jurang, anak panah Kirana dan bilah Surya membuka jalan dari sergapan pemanah bayangan.",
                      "read_time": "3 mnt baca",
                      "likes": 1170,
                      "thumb": "../assets/series/pedang-tanah-merah/cover.jpg",
                      "pages": [
                            "../output/pedang-tanah-merah/ep02/ep02_page01.jpg",
                            "../output/pedang-tanah-merah/ep02/ep02_page02.jpg"
                      ],
                      "pdf": "../output/pedang-tanah-merah/ep02/pedang-tanah-merah_ep02.pdf"
                },
                {
                      "id": "ep03",
                      "number": 3,
                      "title": "PANGLIMA KEENAM",
                      "time_of_day": "Dini Hari: Jurang Batu",
                      "palette": [
                            "#1a0e0e",
                            "#6e1d1d",
                            "#d49a3a",
                            "#f2dfc4"
                      ],
                      "summary": "Duel silat jarak dekat melawan tombak panjang Senopati Kala, Surya mematahkan gagang tombak dengan jurus Langkah Kabut.",
                      "read_time": "3 mnt baca",
                      "likes": 1345,
                      "thumb": "../assets/series/pedang-tanah-merah/cover.jpg",
                      "pages": [
                            "../output/pedang-tanah-merah/ep03/ep03_page01.jpg",
                            "../output/pedang-tanah-merah/ep03/ep03_page02.jpg"
                      ],
                      "pdf": "../output/pedang-tanah-merah/ep03/pedang-tanah-merah_ep03.pdf"
                }
          ],
          "characters": [
                {
                      "name": "SURYA",
                      "alias": "PENDEKAR MATA SATU // TANAH MERAH",
                      "sector": "LEMBAH VULKANIK",
                      "age": "26 Tahun",
                      "style": "Silat Golok Ganda & Langkah Kabut",
                      "quote": "Bilahku tidak memilih tuan, hanya memilih janji yang sudah kuucap.",
                      "debutEp": 0,
                      "portrait": "../assets/characters/surya.jpg",
                      "debut": "PROTAGONIS",
                      "stats": {
                            "kekuatan": 91,
                            "kecepatan": 89,
                            "taktik": 85,
                            "ketahanan": 94
                      },
                      "bio": "Mantan pengawal istana yang kehilangan satu mata saat melindungi warga desa dari pembakaran Laskar Gading."
                },
                {
                      "name": "KIRANA",
                      "alias": "PEWARIS PETA PUSAKA",
                      "sector": "GUNUNG API",
                      "age": "18 Tahun",
                      "style": "Panah Bambu & Ramuan Hutan",
                      "quote": "Kalau peta ini jatuh ke tangan mereka, seluruh lembah akan jadi abu.",
                      "debutEp": 0,
                      "portrait": "../assets/characters/kirana.jpg",
                      "debut": "CO-PROTAGONIS",
                      "stats": {
                            "kekuatan": 56,
                            "kecepatan": 84,
                            "taktik": 90,
                            "ketahanan": 74
                      },
                      "bio": "Penjaga terakhir arsip batu keramat yang menyewa Surya untuk menembus kepungan tujuh panglima."
                },
                {
                      "name": "SENOPATI KALA",
                      "alias": "PANGLIMA KEENAM // LASKAR GADING",
                      "sector": "GERBANG KABUT",
                      "age": "32 Tahun",
                      "style": "Tombak Panjang & Hantaman Gempa",
                      "quote": "Seorang pengkhianat bermata satu berani menghadang Laskar Gading?",
                      "debutEp": 1,
                      "portrait": "../assets/characters/kala.jpg",
                      "debut": "ANTAGONIS",
                      "stats": {
                            "kekuatan": 96,
                            "kecepatan": 79,
                            "taktik": 82,
                            "ketahanan": 93
                      },
                      "bio": "Panglima raksasa berzirah gading yang memburu Surya di sepanjang jembatan gantung Lembah Kabut."
                }
          ]
    },
    {
          "id": "meja-no-9",
          "title": "MEJA NO. 9",
          "tagline": "SATU KEBOHONGAN, SATU KURSI KOSONG",
          "season": "SEASON 1",
          "genre": "Psychological Thriller · Mind Game",
          "tags": [
                "thriller",
                "mystery"
          ],
          "status": "SEASON 1 LENGKAP",
          "release_day": "SABTU",
          "views": "61,7 RB",
          "rating": "9.7",
          "accent": "#9e1b32",
          "cover": "../assets/series/meja-no-9/cover.jpg",
          "banner": "../assets/series/meja-no-9/cover.jpg",
          "synopsis": "Di akademi elit berasrama, sembilan siswa terpilih diundang ke ruang bawah tanah Meja No. 9 untuk permainan deduksi berhadiah beasiswa penuh, dan pengusiran permanen bagi yang kalah. Nadia, siswi pendiam bangku belakang, ternyata sudah membaca seluruh trik sejak kartu pertama dibagikan.",
          "episodes": [
                {
                      "id": "ep01",
                      "number": 1,
                      "title": "KARTU PERTAMA",
                      "time_of_day": "21:00: Ruang Bawah Tanah",
                      "palette": [
                            "#110f14",
                            "#381722",
                            "#c92a3e",
                            "#f3ece2"
                      ],
                      "summary": "Sembilan amplop merah terbuka di atas meja bundar. Dion langsung membentuk aliansi mayoritas untuk menyingkirkan Nadia di ronde pertama.",
                      "read_time": "3 mnt baca",
                      "likes": 995,
                      "thumb": "../assets/series/meja-no-9/cover.jpg",
                      "pages": [
                            "../output/meja-no-9/ep01/ep01_page01.jpg",
                            "../output/meja-no-9/ep01/ep01_page02.jpg"
                      ],
                      "pdf": "../output/meja-no-9/ep01/meja-no-9_ep01.pdf"
                },
                {
                      "id": "ep02",
                      "number": 2,
                      "title": "ALIBI YANG RETAK",
                      "time_of_day": "21:45: Ronde Kedua",
                      "palette": [
                            "#110f14",
                            "#381722",
                            "#c92a3e",
                            "#f3ece2"
                      ],
                      "summary": "Nadia membongkar kode ketukan jari rahasia antara Dion dan kursi nomor 4, memicu kepanikan di seluruh meja.",
                      "read_time": "3 mnt baca",
                      "likes": 1170,
                      "thumb": "../assets/series/meja-no-9/cover.jpg",
                      "pages": [
                            "../output/meja-no-9/ep02/ep02_page01.jpg",
                            "../output/meja-no-9/ep02/ep02_page02.jpg"
                      ],
                      "pdf": "../output/meja-no-9/ep02/meja-no-9_ep02.pdf"
                },
                {
                      "id": "ep03",
                      "number": 3,
                      "title": "SKAKMAT",
                      "time_of_day": "22:30: Ronde Penentuan",
                      "palette": [
                            "#110f14",
                            "#381722",
                            "#c92a3e",
                            "#f3ece2"
                      ],
                      "summary": "Tersisa hanya Nadia dan Dion. Dengan satu pertukaran kartu terakhir, Nadia membalik seluruh papan dan menuntut jawaban siapa pendiri Meja No. 9.",
                      "read_time": "3 mnt baca",
                      "likes": 1345,
                      "thumb": "../assets/series/meja-no-9/cover.jpg",
                      "pages": [
                            "../output/meja-no-9/ep03/ep03_page01.jpg",
                            "../output/meja-no-9/ep03/ep03_page02.jpg"
                      ],
                      "pdf": "../output/meja-no-9/ep03/meja-no-9_ep03.pdf"
                }
          ],
          "characters": [
                {
                      "name": "NADIA",
                      "alias": "KURSI NO. 9 // PENGAMAT",
                      "sector": "BANGKU BELAKANG",
                      "age": "17 Tahun",
                      "style": "Membaca Mikro-Ekspresi & Probabilitas",
                      "quote": "Orang yang paling keras menuduh biasanya memegang kartu terburuk.",
                      "debutEp": 0,
                      "portrait": "../assets/characters/nadia.jpg",
                      "debut": "PROTAGONIS",
                      "stats": {
                            "kekuatan": 40,
                            "kecepatan": 64,
                            "taktik": 99,
                            "ketahanan": 86
                      },
                      "bio": "Siswi beasiswa pendiam yang mengamati pola taruhan akademi selama satu tahun penuh sebelum menerima undangan."
                },
                {
                      "name": "DION",
                      "alias": "KETUA OSIS // KURSI NO. 1",
                      "sector": "DEWAN SISWA",
                      "age": "18 Tahun",
                      "style": "Manipulasi Aliansi & Gertakan",
                      "quote": "Aturan di meja ini sederhana: mayoritas selalu benar.",
                      "debutEp": 0,
                      "portrait": "../assets/characters/dion.jpg",
                      "debut": "RIVAL UTAMA",
                      "stats": {
                            "kekuatan": 65,
                            "kecepatan": 72,
                            "taktik": 93,
                            "ketahanan": 80
                      },
                      "bio": "Juara debat akademi yang tak pernah kalah di Meja No. 9 selama tiga semester berturut-turut."
                }
          ]
    }
  ]
};
