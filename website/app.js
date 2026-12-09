/* ==========================================================================
   TINTA PRESS v6.0 — Modern Webtoon / MangaPlus Public Comic Platform
   Routes: #home | #browse | #schedule | #library | #comic/<id> | #read/<id>/<ep>
   ========================================================================== */

(function () {
  const STORAGE_KEY = "tintapress_modern_v6";
  const saved = loadStorage();

  const state = {
    catalog: window.COMIC_CATALOG || { series: [] },
    siteTheme: saved.siteTheme || "light", // 'light' | 'dark'
    route: "home",
    detailSeriesId: null,
    detailTab: "chapters",
    chapterDesc: false,
    spotlightIdx: 0,
    homeDay: "SEMUA",
    browseGenre: "all",
    browseSort: "default",
    mangaCat: "viral",
    mangaQuery: "",
    mangaCache: {},
    kmCat: "terbaru",
    kmPage: 1,
    kmQuery: "",
    kmReqId: 0,
    kmSeries: {},
    kmDetail: null,
    kmDetailSlug: null,
    kmChDesc: true,
    kmChFilter: "",
    kmHistory: saved.kmHistory || [],
    readerExt: null,
    malItemsById: {},
    heroTimer: null,
    libraryTab: "favorites",
    activeSectorId: "utara",
    readerOpen: false,
    readerSeriesIdx: 0,
    readerEpIdx: 0,
    readerMode: "scroll",
    flipPageIdx: 0,
    readerTheme: "sumi",
    readerWidth: 760,
    brightnessIdx: 0,
    brightnessSteps: [100, 85, 70],
    autoScrollSpeed: 0,
    autoScrollRaf: null,
    hudHidden: false,
    lightboxItems: [],
    lightboxIdx: -1,
    progress: saved.progress || { read: {}, history: [] },
    bookmarks: saved.bookmarks || {},
    savedSeries: saved.savedSeries || {},
    likes: saved.likes || {},
    comments: saved.comments || {},
    rainOn: false,
    audioCtx: null,
    rainGain: null
  };

  const $ = (id) => document.getElementById(id);
  const siteShell = $("site-shell");
  const readerView = $("reader-view");
  const readerStrip = $("reader-strip");
  const readerSheet = $("reader-sheet");
  const readProgressBar = $("read-progress-bar");
  const toastEl = $("toast");

  const GENRES = [
    { key: "all", label: "Semua" },
    { key: "action", label: "Action" },
    { key: "horror", label: "Horror" },
    { key: "cyberpunk", label: "Cyberpunk" },
    { key: "slice-of-life", label: "Slice of Life" },
    { key: "fantasy", label: "Silat Fantasy" },
    { key: "thriller", label: "Thriller" }
  ];

  const DAYS = [
    { key: "SEMUA", label: "Semua" },
    { key: "SENIN", label: "Senin" },
    { key: "SELASA", label: "Selasa" },
    { key: "RABU", label: "Rabu" },
    { key: "KAMIS", label: "Kamis" },
    { key: "JUMAT", label: "Jumat" },
    { key: "SABTU", label: "Sabtu" }
  ];

  function loadStorage() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") || {};
    } catch {
      return {};
    }
  }

  function persist() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          siteTheme: state.siteTheme,
          progress: state.progress,
          bookmarks: state.bookmarks,
          savedSeries: state.savedSeries,
          likes: state.likes,
          comments: state.comments,
          kmHistory: state.kmHistory
        })
      );
    } catch {
      /* ignore */
    }
  }

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 2400);
  }

  function getAllSeries() {
    return state.catalog.series || [];
  }

  function findSeries(id) {
    return getAllSeries().find((s) => s.id === id) || getAllSeries()[0];
  }

  // Seri yang sedang dibuka di Cinema Reader: komik orisinal atau judul Baca Online
  function readerSeries() {
    return state.readerExt || getAllSeries()[state.readerSeriesIdx];
  }

  // Judul dari sumber online dipakai apa adanya (mis. "Maou-sama"), orisinal tetap Title Case
  function seriesTitle(s) {
    return s.external ? s.title : titleCase(s.title);
  }

  function findSeriesIdx(id) {
    const idx = getAllSeries().findIndex((s) => s.id === id);
    return idx >= 0 ? idx : 0;
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function titleCase(str) {
    return String(str || "")
      .toLowerCase()
      .replace(/(^|\s|[-/])([a-z])/g, (m, p1, p2) => p1 + p2.toUpperCase());
  }

  function epKey(sId, eId) {
    return `${sId}:${eId}`;
  }

  function parseViews(v) {
    return parseFloat(String(v || "0").replace(",", ".").replace(/[^0-9.]/g, "")) || 0;
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function copyLink(hash) {
    const url = `${window.location.origin}${window.location.pathname}${hash}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(
        () => showToast("Tautan disalin ke clipboard"),
        () => showToast(`Link siap dibagikan: ${hash}`)
      );
    } else {
      showToast(`Link siap dibagikan: ${hash}`);
    }
  }

  function setAccent(hex) {
    document.documentElement.style.setProperty("--accent", hex || "#e12637");
  }

  function updateNavCounts() {
    const favCount = Object.keys(state.savedSeries).length;
    const badge = $("nav-lib-count");
    badge.textContent = String(favCount);
    badge.classList.toggle("hidden", favCount === 0);
  }

  // ==================== ROUTING ====================
  function navigate(hash, push = true) {
    if (push && window.location.hash !== hash) {
      history.pushState(null, "", hash);
    }
    applyHash(hash);
  }

  function applyHash(rawHash) {
    const h = rawHash || "#home";
    if (h.startsWith("#kmread/")) {
      const [slug, ch] = h.slice(8).split("/");
      openKmReader(decodeURIComponent(slug || ""), decodeURIComponent(ch || ""));
      return;
    }
    if (h.startsWith("#read/") || h.startsWith("#read=")) {
      const [sId, eId] = h.slice(6).split("/");
      const sIdx = findSeriesIdx(sId);
      const s = getAllSeries()[sIdx];
      const eIdx = Math.max(0, s.episodes.findIndex((e) => e.id === eId));
      openReaderInternal(sIdx, eIdx);
      return;
    }

    if (state.readerOpen) closeReaderInternal();

    if (h.startsWith("#comic/") || h.startsWith("#series=")) {
      const sId = h.startsWith("#comic/") ? h.slice(7) : h.slice(8);
      state.route = "detail";
      state.detailSeriesId = sId;
      state.detailTab = "chapters";
      showView("detail");
      renderDetailPage();
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }

    if (h.startsWith("#browse")) {
      const parts = h.split("/");
      if (parts[1]) state.browseGenre = parts[1];
      state.route = "browse";
      showView("browse");
      renderBrowsePage();
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }

    if (h.startsWith("#mal/")) {
      const malId = Number(h.slice(5));
      state.route = "mal-detail";
      showView("mal-detail");
      renderMalDetailPage(malId);
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }

    if (h.startsWith("#km/")) {
      const slug = decodeURIComponent(h.slice(4));
      state.route = "km-detail";
      state.kmDetailSlug = slug;
      state.kmChFilter = "";
      $("km-ch-filter").value = "";
      showView("km-detail");
      renderKmDetailPage(slug);
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }

    if (h === "#komik") {
      state.route = "komik";
      showView("komik");
      renderKmDirectoryPage();
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }

    if (h === "#manga") {
      state.route = "manga";
      showView("manga");
      renderMangaDirectoryPage();
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }

    if (h === "#schedule") {
      state.route = "schedule";
      showView("schedule");
      renderSchedulePage();
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }

    if (h === "#library") {
      state.route = "library";
      showView("library");
      renderLibraryPage();
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }

    state.route = "home";
    showView("home");
    renderHomePage();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function showView(viewKey) {
    ["home", "browse", "manga", "mal-detail", "komik", "km-detail", "schedule", "library", "detail"].forEach((v) => {
      $(`view-${v}`).classList.toggle("hidden", v !== viewKey);
    });
    const navRoute = viewKey === "detail" ? "browse" : viewKey === "mal-detail" ? "manga" : viewKey === "km-detail" ? "komik" : viewKey;
    document.querySelectorAll("[data-route]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.route === navRoute);
    });
    if (viewKey !== "detail") {
      setAccent("#e12637");
      if (viewKey !== "mal-detail" && viewKey !== "km-detail") {
        document.title = "TintaPress — Baca Komik & Webtoon Orisinal";
      }
    }
    updateNavCounts();
  }

  // ==================== REUSABLE MODERN COMIC CARD ====================
  function comicCardHtml(s) {
    const lastEp = s.episodes[s.episodes.length - 1];
    const dayNice = titleCase(s.release_day || "Baru");
    return `
      <article class="comic-card" data-open-comic="${s.id}" tabindex="0">
        <div class="comic-thumb">
          <img src="${s.cover}" alt="${titleCase(s.title)}" loading="lazy" />
          <span class="card-badge-tl">${dayNice}</span>
          <span class="card-badge-br">★ ${s.rating || "9.8"}</span>
        </div>
        <div class="comic-card-body">
          <h3 class="comic-card-title">${titleCase(s.title)}</h3>
          <span class="comic-card-genre">${s.genre.split("·")[0].trim()} · ${s.views || "45 rb"}</span>
          <span class="comic-card-ep">Ep. ${lastEp.number} — ${titleCase(lastEp.title)}</span>
        </div>
      </article>
    `;
  }

  function bindComicCards(container) {
    container.querySelectorAll("[data-open-comic]").forEach((el) => {
      const go = () => navigate(`#comic/${el.dataset.openComic}`);
      el.addEventListener("click", go);
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter") go();
      });
    });
  }

  // ==================== VIEW 1: BERANDA (CINEMATIC HERO + AUTO-SLIDE + SWIPE) ====================
  function startHeroAutoSlide() {
    clearInterval(state.heroTimer);
    state.heroTimer = setInterval(() => {
      if (state.route === "home" && !state.readerOpen) {
        state.spotlightIdx = (state.spotlightIdx + 1) % 3;
        renderSpotlight();
      }
    }, 6000);
  }

  function renderSpotlight() {
    const picks = [getAllSeries()[0], getAllSeries()[5], getAllSeries()[2]].filter(Boolean);
    const s = picks[state.spotlightIdx % picks.length];
    if (!s) return;

    const card = $("spotlight-card");
    card.innerHTML = `
      <div class="hero-bg-blur" style="background-image:url('${s.cover}')"></div>
      <div class="hero-bg-grad"></div>
      <button type="button" class="hero-arrow hero-arrow-prev" id="hero-slide-prev" aria-label="Slide sebelumnya">‹</button>
      <button type="button" class="hero-arrow hero-arrow-next" id="hero-slide-next" aria-label="Slide berikutnya">›</button>
      <div class="hero-inner">
        <div class="hero-poster" data-open-comic="${s.id}">
          <img src="${s.cover}" alt="${titleCase(s.title)}" />
        </div>
        <div class="hero-content">
          <div class="hero-badges">
            <span class="hero-pill-red">Sorotan Editor</span>
            <span class="hero-pill-ghost">${s.genre}</span>
            <span class="hero-pill-ghost">Gratis</span>
          </div>
          <h1 class="hero-title">${titleCase(s.title)}</h1>
          <p class="hero-desc">${s.synopsis}</p>
          <div class="hero-stats">
            <span><span class="star">★</span> ${s.rating || "9.8"}</span>
            <span>·</span>
            <span>${s.views || "50 rb"} Pembaca</span>
            <span>·</span>
            <span>${s.episodes.length} Episode</span>
            <span>·</span>
            <span>Rilis Tiap ${titleCase(s.release_day || "Senin")}</span>
          </div>
          <div class="hero-actions">
            <button type="button" class="btn-primary" id="spot-read-now">Mulai Baca Ep. 1</button>
            <button type="button" class="btn-glass" data-open-comic="${s.id}">Lihat Sinopsis &amp; Episode</button>
          </div>
        </div>
      </div>
    `;

    $("spot-read-now").addEventListener("click", () => navigate(`#read/${s.id}/${s.episodes[0].id}`));
    $("hero-slide-prev").addEventListener("click", () => {
      state.spotlightIdx = (state.spotlightIdx - 1 + picks.length) % picks.length;
      renderSpotlight();
      startHeroAutoSlide();
    });
    $("hero-slide-next").addEventListener("click", () => {
      state.spotlightIdx = (state.spotlightIdx + 1) % picks.length;
      renderSpotlight();
      startHeroAutoSlide();
    });
    bindComicCards(card);

    $("spotlight-dots").innerHTML = picks
      .map(
        (p, i) => `
        <button type="button" class="spot-dot ${i === state.spotlightIdx % picks.length ? "active" : ""}" data-spot-i="${i}">
          ${titleCase(p.title)}
        </button>
      `
      )
      .join("");

    $("spotlight-dots").querySelectorAll("[data-spot-i]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.spotlightIdx = Number(btn.dataset.spotI);
        renderSpotlight();
        startHeroAutoSlide();
      });
    });
  }

  function renderHomeResume() {
    const hist = (state.progress.history || []).slice(0, 6);
    const sec = $("home-resume-section");
    if (!hist.length) {
      sec.classList.add("hidden");
      return;
    }
    sec.classList.remove("hidden");
    const readMap = state.progress.read || {};
    $("home-resume-strip").innerHTML = hist
      .map((item) => {
        const s = findSeries(item.seriesId);
        const ep = s.episodes.find((e) => e.id === item.epId) || s.episodes[0];
        const pct = readMap[epKey(s.id, ep.id)] || 15;
        return `
          <article class="resume-card" data-resume="${s.id}/${ep.id}">
            <img src="${s.cover}" alt="${titleCase(s.title)}" />
            <div>
              <div class="resume-title">${titleCase(s.title)}</div>
              <div class="resume-ep">Ep. ${ep.number} — ${titleCase(ep.title)}</div>
              <div class="mini-bar"><div class="mini-bar-fill" style="width:${pct}%"></div></div>
              <span class="sec-sub" style="font-size:11.5px;display:block;margin-top:4px;">${pct}% terbaca</span>
            </div>
          </article>
        `;
      })
      .join("");

    $("home-resume-strip").querySelectorAll("[data-resume]").forEach((el) => {
      el.addEventListener("click", () => navigate(`#read/${el.dataset.resume}`));
    });
  }

  function renderHomeDaySchedule() {
    $("home-day-tabs").innerHTML = DAYS.map(
      (d) => `<button type="button" class="day-tab ${state.homeDay === d.key ? "active" : ""}" data-day="${d.key}">${d.label}</button>`
    ).join("");

    $("home-day-tabs").querySelectorAll("[data-day]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.homeDay = btn.dataset.day;
        renderHomeDaySchedule();
      });
    });

    const filtered = getAllSeries().filter((s) => state.homeDay === "SEMUA" || s.release_day === state.homeDay);
    const box = $("home-day-cards");
    box.innerHTML = filtered.map(comicCardHtml).join("");
    bindComicCards(box);
  }

  function renderHomeRanking() {
    const ranked = getAllSeries()
      .slice()
      .sort((a, b) => parseViews(b.views) - parseViews(a.views));

    const el = $("home-ranking-list");
    el.innerHTML = ranked
      .map(
        (s, i) => `
        <div class="rank-row" data-open-comic="${s.id}">
          <span class="rank-num">${i + 1}</span>
          <img class="rank-thumb" src="${s.cover}" alt="${titleCase(s.title)}" />
          <div>
            <div class="rank-title">${titleCase(s.title)}</div>
            <div class="rank-meta">${s.genre.split("·")[0].trim()} · ★ ${s.rating || "9.8"}</div>
          </div>
          <span class="rank-views">${s.views || "45 rb"}</span>
        </div>
      `
      )
      .join("");
    bindComicCards(el);
  }

  function renderHomeGenres() {
    const tiles = GENRES.filter((g) => g.key !== "all");
    const box = $("home-genre-tiles");
    box.innerHTML = tiles
      .map((g) => {
        const count = getAllSeries().filter((s) => (s.tags || []).includes(g.key)).length;
        return `
          <button type="button" class="genre-tile" data-jump-genre="${g.key}">
            <strong>${g.label}</strong>
            <span>${count} serial tersedia</span>
          </button>
        `;
      })
      .join("");
    box.querySelectorAll("[data-jump-genre]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.browseGenre = btn.dataset.jumpGenre;
        navigate(`#browse/${state.browseGenre}`);
      });
    });
  }

  function renderHomePage() {
    renderSpotlight();
    startHeroAutoSlide();
    renderHomeResume();
    const grid = $("home-latest-grid");
    grid.innerHTML = getAllSeries().map(comicCardHtml).join("");
    bindComicCards(grid);
    renderHomeViralShowcase();
    renderHomeDaySchedule();
    renderHomeRanking();
    renderHomeGenres();
  }

  // ==================== ANILIST GRAPHQL API + CURATED FALLBACK (100% LEGAL & FAST) ====================
  const ANILIST_API = "https://graphql.anilist.co";

  const VIRAL_FALLBACK = [
    { id: 86123, title: "Black Clover", native: "ブラッククローバー", type: "Manga", country: "JP", score: 8.1, popularity: 195000, chapters: 376, status: "Sedang Tayang", genres: ["Action", "Fantasy", "Adventure"], cover: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx86123-1R5f2x6x2s4Y.jpg", author: "Yuuki Tabata", siteUrl: "https://anilist.co/manga/86123", synopsis: "Asta dan Yuno tumbuh bersama di panti asuhan gereja pinggiran Kerajaan Clover. Saat semua orang lahir dengan sihir, Asta lahir tanpa setetes pun mana—hingga grimoire daun semanggi lima misterius berisi kekuatan anti-sihir memilihnya dalam perjalanan menjadi Kaisar Sihir." },
    { id: 102988, title: "Tokyo Revengers", native: "東京卍リベンジャーズ", type: "Manga", country: "JP", score: 7.7, popularity: 215000, chapters: 278, status: "Tamat", genres: ["Action", "Drama", "Supernatural"], cover: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx102988-b38z3w8yV2p5.jpg", author: "Ken Wakui", siteUrl: "https://anilist.co/manga/102988", synopsis: "Hidup Takemichi Hanagaki berada di titik terendah ketika ia mendengar mantan pacarnya saat SMP tewas akibat konflik Geng Tokyo Manji. Setelah terdorong ke rel kereta, ia melompat 12 tahun ke masa lalu—dan bersumpah mengubah nasib dengan naik ke puncak geng tersebut." },
    { id: 105398, title: "Solo Leveling", native: "나 혼자만 레벨업", type: "Manhwa", country: "KR", score: 8.6, popularity: 380000, chapters: 200, status: "Tamat", genres: ["Action", "Adventure", "Fantasy"], cover: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx105398-b673fdb5csb3.png", author: "Chugong · DUBU", siteUrl: "https://anilist.co/manga/105398", synopsis: "Sepuluh tahun setelah gerbang dungeon terbuka di seluruh dunia, Sung Jinwoo dikenal sebagai Hunter peringkat-E terlemah. Setelah selamat dari dungeon ganda mematikan, ia terpilih oleh Sistem misterius yang memungkinkannya naik level tanpa batas." },
    { id: 30013, title: "One Piece", native: "ONE PIECE", type: "Manga", country: "JP", score: 9.1, popularity: 340000, chapters: 1130, status: "Sedang Tayang", genres: ["Action", "Adventure", "Fantasy"], cover: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30013-ulXvn0HrGCMq.jpg", author: "Eiichiro Oda", siteUrl: "https://anilist.co/manga/30013", synopsis: "Monkey D. Luffy berlayar mengarungi Grand Line bersama kru Bajak Laut Topi Jerami demi menemukan harta karun legendaris One Piece dan menjadi Raja Bajak Laut." },
    { id: 105778, title: "Chainsaw Man", native: "チェンソーマン", type: "Manga", country: "JP", score: 8.7, popularity: 360000, chapters: 185, status: "Sedang Tayang", genres: ["Action", "Horror", "Supernatural"], cover: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx105778-74cdSuEdSpSI.jpg", author: "Tatsuki Fujimoto", siteUrl: "https://anilist.co/manga/105778", synopsis: "Denji yang terlilit hutang ayahnya berburu iblis bersama Pochita, anjing iblis gergaji. Setelah dikhianati dan dibunuh, Pochita menyatu dengan jantungnya—melahirkan Chainsaw Man." },
    { id: 101517, title: "Jujutsu Kaisen", native: "呪術廻戦", type: "Manga", country: "JP", score: 8.4, popularity: 310000, chapters: 271, status: "Tamat", genres: ["Action", "Drama", "Supernatural"], cover: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx101517-H3TdM3g5ZUe9.jpg", author: "Gege Akutami", siteUrl: "https://anilist.co/manga/101517", synopsis: "Demi menyelamatkan teman-temannya dari kutukan mematikan, Yuji Itadori menelan jari sang Raja Kutukan Ryomen Sukuna dan bergabung dengan SMA Jujutsu Tokyo." },
    { id: 106130, title: "Blue Lock", native: "ブルーロック", type: "Manga", country: "JP", score: 8.4, popularity: 225000, chapters: 285, status: "Sedang Tayang", genres: ["Sports", "Drama", "Action"], cover: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx106130-x3p7o9m1zX4y.jpg", author: "Muneyuki Kaneshiro", siteUrl: "https://anilist.co/manga/106130", synopsis: "300 striker muda Jepang dikumpulkan di fasilitas tertutup Blue Lock untuk melahirkan satu penyerang paling egois demi membawa Jepang menjuarai Piala Dunia." },
    { id: 131670, title: "Wind Breaker", native: "WIND BREAKER", type: "Manga", country: "JP", score: 7.9, popularity: 118000, chapters: 165, status: "Sedang Tayang", genres: ["Action", "Drama"], cover: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx131670-Y6g3sV2z9A2D.jpg", author: "Satoru Nii", siteUrl: "https://anilist.co/manga/131670", synopsis: "Haruka Sakura masuk SMA Furin untuk bertarung melawan yang terkuat—namun justru menemukan bahwa geng siswa Furin adalah pelindung utama kota mereka." },
    { id: 125828, title: "Sakamoto Days", native: "SAKAMOTO DAYS", type: "Manga", country: "JP", score: 8.3, popularity: 155000, chapters: 192, status: "Sedang Tayang", genres: ["Action", "Comedy"], cover: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx125828-6w8z9B1h3k2L.jpg", author: "Yuto Suzuki", siteUrl: "https://anilist.co/manga/125828", synopsis: "Taro Sakamoto dulunya pembunuh bayaran paling ditakuti di dunia bawah. Kini ia pensiun dan menjaga toko kelontong—sambil tetap melindungi keluarganya dari para pembunuh yang memburunya." },
    { id: 169355, title: "Kagurabachi", native: "カグラバチ", type: "Manga", country: "JP", score: 8.3, popularity: 132000, chapters: 62, status: "Sedang Tayang", genres: ["Action", "Fantasy"], cover: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx169355-3v7K8f2m1R5s.jpg", author: "Takeru Hokazono", siteUrl: "https://anilist.co/manga/169355", synopsis: "Chihiro Rokuhira terbangun setiap pagi dengan dendam membara setelah enam pedang sihir mahakarya ayahnya dicuri kelompok penyihir gelap Hishaku." },
    { id: 119257, title: "Omniscient Reader", native: "전지적 독자 시점", type: "Manhwa", country: "KR", score: 8.8, popularity: 245000, chapters: 240, status: "Sedang Tayang", genres: ["Action", "Adventure", "Fantasy"], cover: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx119257-k8g3f5j2m4N1.jpg", author: "singNsong · Sleepy-C", siteUrl: "https://anilist.co/manga/119257", synopsis: "Kim Dokja adalah satu-satunya pembaca setia web novel yang tamat selama 10 tahun. Tiba-tiba dunia nyata berubah persis menjadi skenario bertahan hidup di dalam novel tersebut." },
    { id: 132029, title: "Dandadan", native: "ダンダダン", type: "Manga", country: "JP", score: 8.5, popularity: 198000, chapters: 178, status: "Sedang Tayang", genres: ["Action", "Comedy", "Sci-Fi", "Supernatural"], cover: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx132029-9r4j6s8k1B3m.jpg", author: "Yukinobu Tatsu", siteUrl: "https://anilist.co/manga/132029", synopsis: "Momo percaya hantu tapi tidak percaya alien; Okarun percaya alien tapi tidak percaya hantu. Taruhan mereka justru menyeret keduanya ke pertempuran supranatural paling liar." }
  ];

  function skeletonCardsHtml(count = 6) {
    return Array.from({ length: count })
      .map(() => `<div class="skel-card"><div class="skel-box"></div><div class="skel-line"></div><div class="skel-line short"></div></div>`)
      .join("");
  }

  function cleanDesc(html) {
    return String(html || "")
      .replace(/<br\s*\/?>/gi, " ")
      .replace(/<[^>]+>/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function normalizeAniList(m) {
    const statusMap = { RELEASING: "Sedang Tayang", FINISHED: "Tamat", HIATUS: "Hiatus", NOT_YET_RELEASED: "Segera" };
    const typeLbl = m.countryOfOrigin === "KR" ? "Manhwa" : m.countryOfOrigin === "CN" ? "Manhua" : "Manga";
    const authors = (m.staff?.edges || [])
      .filter((e) => /story|art/i.test(e.role || ""))
      .map((e) => e.node?.name?.full)
      .filter(Boolean);
    return {
      id: m.id,
      title: m.title?.english || m.title?.romaji || "Untitled",
      native: m.title?.native || "",
      type: typeLbl,
      country: m.countryOfOrigin || "JP",
      score: m.averageScore ? Number((m.averageScore / 10).toFixed(1)) : null,
      popularity: m.popularity || 0,
      chapters: m.chapters || null,
      status: statusMap[m.status] || m.status || "Resmi",
      genres: m.genres || [],
      cover: m.coverImage?.extraLarge || m.coverImage?.large || "",
      banner: m.bannerImage || m.coverImage?.extraLarge || "",
      author: [...new Set(authors)].slice(0, 2).join(" · ") || "Kreator Resmi",
      siteUrl: m.siteUrl || `https://anilist.co/manga/${m.id}`,
      synopsis: cleanDesc(m.description) || "Sinopsis belum tersedia."
    };
  }

  async function anilistQuery(query, variables, cacheKey) {
    if (state.mangaCache[cacheKey]) return state.mangaCache[cacheKey];
    try {
      const ss = sessionStorage.getItem(`al_${cacheKey}`);
      if (ss) {
        const parsed = JSON.parse(ss);
        state.mangaCache[cacheKey] = parsed;
        return parsed;
      }
    } catch { /* ignore */ }

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    try {
      const res = await fetch(ANILIST_API, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ query, variables }),
        signal: ctrl.signal
      });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const data = json.data;
      state.mangaCache[cacheKey] = data;
      try { sessionStorage.setItem(`al_${cacheKey}`, JSON.stringify(data)); } catch { /* ignore */ }
      return data;
    } catch (err) {
      clearTimeout(timer);
      throw err;
    }
  }

  const MEDIA_FIELDS = `
    id
    title { romaji english native }
    countryOfOrigin
    averageScore
    popularity
    chapters
    status
    genres
    description(asHtml: false)
    siteUrl
    bannerImage
    coverImage { extraLarge large }
    staff(perPage: 4) { edges { role node { name { full } } } }
  `;

  function registerMalItems(items) {
    (items || []).forEach((m) => {
      if (m && m.id) state.malItemsById[m.id] = m;
    });
  }
  registerMalItems(VIRAL_FALLBACK);

  function malCardHtml(m) {
    const score = m.score ? m.score.toFixed(1) : "8.0";
    const genres = (m.genres || []).slice(0, 2).join(" · ") || m.type;
    const chTxt = m.chapters ? `${m.chapters} Chapter` : m.status;
    return `
      <article class="comic-card" data-open-mal="${m.id}" tabindex="0">
        <div class="comic-thumb">
          <img src="${m.cover}" alt="${escapeHtml(m.title)}" loading="lazy" onerror="this.style.display='none';this.parentElement.style.background='linear-gradient(145deg,#181c28,#2a1620)';" />
          <span class="card-badge-tl">${escapeHtml(m.type)}</span>
          <span class="card-badge-br">★ ${score}</span>
        </div>
        <div class="comic-card-body">
          <h3 class="comic-card-title">${escapeHtml(m.title)}</h3>
          <span class="comic-card-genre">${escapeHtml(genres)}</span>
          <span class="comic-card-ep">${escapeHtml(chTxt)}</span>
        </div>
      </article>
    `;
  }

  function bindMalCards(container) {
    container.querySelectorAll("[data-open-mal]").forEach((el) => {
      const go = () => navigate(`#mal/${el.dataset.openMal}`);
      el.addEventListener("click", go);
      el.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
    });
  }

  async function fetchViralCurated() {
    const q = `query ($ids: [Int]) {
      Page(perPage: 12) {
        media(type: MANGA, id_in: $ids, sort: POPULARITY_DESC) { ${MEDIA_FIELDS} }
      }
    }`;
    const ids = [86123, 102988, 105398, 30013, 105778, 101517, 106130, 131670, 125828, 169355, 119257, 132029];
    try {
      const data = await anilistQuery(q, { ids }, "viral_curated_12");
      const raw = (data?.Page?.media || []).map(normalizeAniList);
      // Order Black Clover & Tokyo Revengers up front as requested
      const orderMap = new Map(ids.map((id, i) => [id, i]));
      raw.sort((a, b) => (orderMap.get(a.id) ?? 99) - (orderMap.get(b.id) ?? 99));
      if (raw.length) {
        registerMalItems(raw);
        return raw;
      }
    } catch { /* graceful fallback below */ }
    return VIRAL_FALLBACK;
  }

  async function renderHomeViralShowcase() {
    const grid = $("home-viral-grid");
    if (!grid) return;
    grid.innerHTML = skeletonCardsHtml(6);
    const items = await fetchViralCurated();
    grid.innerHTML = items.slice(0, 6).map(malCardHtml).join("");
    bindMalCards(grid);
  }

  async function renderMangaDirectoryPage() {
    const grid = $("manga-api-grid");
    const sub = $("manga-dir-sub");
    $("manga-cat-pills").querySelectorAll("[data-mcat]").forEach((b) => {
      b.classList.toggle("active", !state.mangaQuery && b.dataset.mcat === state.mangaCat);
    });

    grid.innerHTML = skeletonCardsHtml(12);
    try {
      let items = [];
      if (state.mangaQuery) {
        sub.textContent = `Hasil pencarian untuk "${state.mangaQuery}" · Tautan baca resmi legal`;
        const q = `query ($search: String) {
          Page(perPage: 18) {
            media(type: MANGA, search: $search, sort: POPULARITY_DESC, isAdult: false) { ${MEDIA_FIELDS} }
          }
        }`;
        const data = await anilistQuery(q, { search: state.mangaQuery }, `q_${state.mangaQuery.toLowerCase()}`);
        items = (data?.Page?.media || []).map(normalizeAniList);
      } else if (state.mangaCat === "viral") {
        sub.textContent = "Black Clover, Tokyo Revengers, Solo Leveling, One Piece & serial paling viral";
        items = await fetchViralCurated();
      } else if (state.mangaCat === "manhwa") {
        sub.textContent = "Top Manhwa Korea terpopuler · Data real-time AniList";
        const q = `query { Page(perPage: 18) { media(type: MANGA, countryOfOrigin: "KR", sort: POPULARITY_DESC, isAdult: false) { ${MEDIA_FIELDS} } } }`;
        const data = await anilistQuery(q, {}, "al_manhwa_18");
        items = (data?.Page?.media || []).map(normalizeAniList);
      } else if (state.mangaCat === "publishing") {
        sub.textContent = "Serial manga & manhwa yang sedang aktif rilis";
        const q = `query { Page(perPage: 18) { media(type: MANGA, status: RELEASING, sort: POPULARITY_DESC, isAdult: false) { ${MEDIA_FIELDS} } } }`;
        const data = await anilistQuery(q, {}, "al_releasing_18");
        items = (data?.Page?.media || []).map(normalizeAniList);
      } else if (state.mangaCat === "top") {
        sub.textContent = "Peringkat rating tertinggi sepanjang masa";
        const q = `query { Page(perPage: 18) { media(type: MANGA, sort: SCORE_DESC, isAdult: false) { ${MEDIA_FIELDS} } } }`;
        const data = await anilistQuery(q, {}, "al_top_score_18");
        items = (data?.Page?.media || []).map(normalizeAniList);
      } else {
        sub.textContent = "Paling populer berdasarkan jumlah pembaca global";
        const q = `query { Page(perPage: 18) { media(type: MANGA, sort: POPULARITY_DESC, isAdult: false) { ${MEDIA_FIELDS} } } }`;
        const data = await anilistQuery(q, {}, "al_pop_18");
        items = (data?.Page?.media || []).map(normalizeAniList);
      }

      registerMalItems(items);
      if (!items.length) {
        grid.innerHTML = `<div style="grid-column:1/-1;padding:36px;text-align:center;color:var(--text-muted);">Tidak ada judul yang cocok dengan pencarianmu.</div>`;
        return;
      }
      grid.innerHTML = items.map(malCardHtml).join("");
      bindMalCards(grid);
    } catch {
      // Seamless local fallback if API unavailable
      const q = (state.mangaQuery || "").toLowerCase();
      let fb = VIRAL_FALLBACK.filter((m) => {
        if (q) return m.title.toLowerCase().includes(q) || m.genres.some((g) => g.toLowerCase().includes(q));
        if (state.mangaCat === "manhwa") return m.type === "Manhwa";
        if (state.mangaCat === "publishing") return m.status === "Sedang Tayang";
        return true;
      });
      if (!fb.length) fb = VIRAL_FALLBACK;
      grid.innerHTML = fb.map(malCardHtml).join("");
      bindMalCards(grid);
    }
  }

  async function renderMalDetailPage(malId) {
    const grid = $("mal-detail-grid");
    const linksBox = $("mal-official-links");
    grid.innerHTML = `<div style="grid-column:1/-1;padding:40px 0;color:var(--text-muted);">Memuat detail komik...</div>`;
    linksBox.innerHTML = "";

    let m = state.malItemsById[malId];
    if (!m) {
      try {
        const q = `query ($id: Int) { Media(id: $id, type: MANGA) { ${MEDIA_FIELDS} } }`;
        const data = await anilistQuery(q, { id: malId }, `al_id_${malId}`);
        if (data?.Media) {
          m = normalizeAniList(data.Media);
          state.malItemsById[m.id] = m;
        }
      } catch { /* handled below */ }
    }
    if (!m) m = VIRAL_FALLBACK[0];

    const qTitle = encodeURIComponent(m.title);
    document.title = `${m.title} — TintaPress`;
    $("mal-crumb-text").textContent = `${m.type} · ${(m.genres || []).slice(0, 3).join(" · ")}`;
    $("mal-backdrop").style.backgroundImage = `url('${m.banner || m.cover}')`;

    grid.innerHTML = `
      <div class="detail-poster"><img src="${m.cover}" alt="${escapeHtml(m.title)}" /></div>
      <div class="detail-info">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <span class="soft-pill">${escapeHtml(m.type)} Populer</span>
          <span class="ep-pill">${escapeHtml(m.status)}</span>
        </div>
        <h1 class="detail-title">${escapeHtml(m.title)}</h1>
        ${m.native ? `<p class="detail-tagline">${escapeHtml(m.native)}</p>` : ""}
        <div class="detail-stats-row">
          <div class="detail-stat-box"><span>Rating</span><strong>★ ${m.score ? m.score.toFixed(1) : "8.0"} / 10</strong></div>
          <div class="detail-stat-box"><span>Pembaca Global</span><strong>${m.popularity ? m.popularity.toLocaleString("id-ID") : "100.000+"}</strong></div>
          <div class="detail-stat-box"><span>Chapter</span><strong>${m.chapters || "Ongoing"}</strong></div>
          <div class="detail-stat-box"><span>Kreator</span><strong>${escapeHtml(m.author)}</strong></div>
        </div>
        <div class="detail-synopsis-box">
          <strong style="font-size:12px;color:var(--accent);display:block;margin-bottom:6px;">Sinopsis</strong>
          ${escapeHtml(m.synopsis)}
        </div>
        <div class="detail-actions">
          <a href="https://mangaplus.shueisha.co.jp/search_result?keyword=${qTitle}" target="_blank" rel="noopener" class="btn-primary">Baca Resmi di MANGA Plus ↗</a>
          <a href="${m.siteUrl}" target="_blank" rel="noopener" class="btn-secondary">Detail di AniList ↗</a>
        </div>
      </div>
    `;

    const officialLinks = [
      { name: "MANGA Plus by SHUEISHA", desc: "Chapter terbaru Shonen Jump resmi & gratis (Black Clover, One Piece, Chainsaw Man, Sakamoto Days, Kagurabachi, Dandadan).", url: `https://mangaplus.shueisha.co.jp/search_result?keyword=${qTitle}` },
      { name: "LINE Webtoon Indonesia", desc: "Platform resmi manhwa & webtoon berbahasa Indonesia gratis.", url: `https://www.webtoons.com/id/search?keyword=${qTitle}` },
      { name: "Kodansha K MANGA", desc: "Platform resmi penerbit Kodansha (Tokyo Revengers, Blue Lock, Wind Breaker, dll.).", url: `https://kmanga.kodansha.com/search?keyword=${qTitle}` },
      { name: "AniList Official", desc: "Lihat daftar volume, karakter, rating komunitas global, & rekomendasi serupa.", url: m.siteUrl }
    ];

    linksBox.innerHTML = officialLinks
      .map(
        (l) => `
        <a href="${l.url}" target="_blank" rel="noopener" class="official-card">
          <strong>${l.name}</strong>
          <span>${l.desc}</span>
          <span class="go-lbl">Buka platform resmi →</span>
        </a>
      `
      )
      .join("");
  }

  // ==================== BACA ONLINE (manga-api / Komiku) ====================
  // Server: folder /server di repo ini. Alamatnya diatur di website/config.js
  // (boleh URL penuh https://... atau path di domain yang sama, mis. "/manga-api").
  const KM_API = (() => {
    const clean = (u) => String(u || "").trim().replace(/\/+$/, "");
    const isHttp = (u) => /^https?:\/\/[^\s"'<>]+$/i.test(u) || /^\/(?!\/)[A-Za-z0-9_\-/]+$/.test(u);
    try {
      const qp = new URLSearchParams(window.location.search).get("api");
      if (qp === "reset") sessionStorage.removeItem("tintapress_manga_api");
      else if (qp && isHttp(clean(qp))) sessionStorage.setItem("tintapress_manga_api", clean(qp));
      const fromSession = sessionStorage.getItem("tintapress_manga_api");
      if (fromSession && isHttp(fromSession)) return fromSession;
    } catch { /* storage diblokir */ }
    const cfg = clean(window.TINTA_MANGA_API);
    return isHttp(cfg) ? cfg : "";
  })();

  const KM_CATS = {
    terbaru: { label: "Update terbaru dari Komiku", path: (p) => `/manga/page/${p}` },
    populer: { label: "Rekomendasi pilihan", path: (p) => `/manga/popular/${p}` },
    manhwa: { label: "Manhwa Korea terbaru", path: (p) => `/manhwa/page/${p}` },
    manhua: { label: "Manhua China terbaru", path: (p) => `/manhua/page/${p}` }
  };
  const kmResponseCache = {};

  async function kmFetch(path) {
    if (!KM_API) throw new Error("API belum diatur");
    if (kmResponseCache[path]) return kmResponseCache[path];
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 25000);
    try {
      const res = await fetch(KM_API + path, { signal: ctrl.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data && data.status === false) throw new Error(data.message || "Sumber tidak merespons");
      kmResponseCache[path] = data;
      return data;
    } finally {
      clearTimeout(timer);
    }
  }

  function kmImg(src, alt, extra = "") {
    const safe = /^https?:\/\//i.test(src || "") ? src : "";
    return `<img src="${escapeHtml(safe)}" alt="${escapeHtml(alt)}" loading="lazy" referrerpolicy="no-referrer" ${extra} onerror="this.style.visibility='hidden';this.parentElement.style.background='linear-gradient(145deg,#181c28,#2a1620)';" />`;
  }

  function kmChapterNumber(title, fallback) {
    const m = String(title || "").match(/(\d+(?:[.,]\d+)?)/);
    return m ? m[1].replace(",", ".") : String(fallback);
  }

  function kmSeriesHash(s) { return `#km/${encodeURIComponent(s.slug)}`; }
  function kmReadHash(s, ep) { return `#kmread/${encodeURIComponent(s.slug)}/${encodeURIComponent(ep.id)}`; }
  function seriesHash(s) { return s.external ? kmSeriesHash(s) : `#comic/${s.id}`; }
  function readHash(s, ep) { return s.external ? kmReadHash(s, ep) : `#read/${s.id}/${ep.id}`; }

  function kmNotConfiguredHtml() {
    return `
      <div class="km-empty">
        <strong>Server "Baca Online" belum diatur</strong>
        <span>Jalankan manga-api dari folder <code>server/</code> (lihat <code>server/README.md</code>), lalu isi alamatnya di <code>website/config.js</code>.
        Untuk tes cepat, buka halaman ini dengan <code>?api=http://localhost:3000/api</code>.</span>
      </div>`;
  }

  function kmErrorHtml(err) {
    return `
      <div class="km-empty">
        <strong>Gagal memuat data</strong>
        <span>${escapeHtml(err && err.message ? err.message : "Server tidak merespons")}. Cek apakah server manga-api sedang jalan, lalu coba lagi.</span>
        <button type="button" class="btn-secondary" data-km-retry>Coba lagi</button>
      </div>`;
  }

  function kmCardHtml(m) {
    const slug = String(m.endpoint || "").replace(/^\/+|\/+$/g, "");
    if (!slug || !m.title) return "";
    const sub = m.chapter || m.updated_on || m.upload_on || "";
    return `
      <article class="comic-card" data-open-km="${escapeHtml(slug)}" tabindex="0">
        <div class="comic-thumb">
          ${kmImg(m.thumb, m.title)}
          ${m.type ? `<span class="card-badge-tl">${escapeHtml(m.type)}</span>` : ""}
        </div>
        <div class="comic-card-body">
          <h3 class="comic-card-title">${escapeHtml(m.title)}</h3>
          <span class="comic-card-genre">${escapeHtml(m.updated_on || m.upload_on || m.type || "")}</span>
          ${sub && sub !== (m.updated_on || m.upload_on) ? `<span class="comic-card-ep">${escapeHtml(sub)}</span>` : ""}
        </div>
      </article>`;
  }

  function bindKmCards(container) {
    container.querySelectorAll("[data-open-km]").forEach((el) => {
      const go = () => navigate(`#km/${encodeURIComponent(el.dataset.openKm)}`);
      el.addEventListener("click", go);
      el.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
    });
  }

  function renderKmResume() {
    const box = $("km-resume");
    const hist = (state.kmHistory || []).slice(0, 6);
    if (!box) return;
    if (!hist.length || state.kmQuery) {
      box.innerHTML = "";
      box.classList.add("hidden");
      return;
    }
    box.classList.remove("hidden");
    box.innerHTML = `
      <h3 class="km-resume-title">Lanjut baca</h3>
      <div class="km-resume-strip">${hist
        .map(
          (h) => `
          <button type="button" class="km-resume-card" data-km-resume="${escapeHtml(`${encodeURIComponent(h.slug)}/${encodeURIComponent(h.chId)}`)}">
            <span class="km-resume-thumb">${kmImg(h.cover, h.title)}</span>
            <span class="km-resume-text"><strong>${escapeHtml(h.title)}</strong><span>${escapeHtml(h.chTitle)}</span></span>
          </button>`
        )
        .join("")}</div>`;
    box.querySelectorAll("[data-km-resume]").forEach((b) => {
      b.addEventListener("click", () => navigate(`#kmread/${b.dataset.kmResume}`));
    });
  }

  async function renderKmDirectoryPage() {
    const grid = $("km-grid");
    const sub = $("km-dir-sub");
    const pager = $("km-pager");
    $("km-cat-pills").querySelectorAll("[data-kmcat]").forEach((b) => {
      b.classList.toggle("active", !state.kmQuery && b.dataset.kmcat === state.kmCat);
    });
    renderKmResume();

    if (!KM_API) {
      sub.textContent = "Manga, manhwa & manhua bahasa Indonesia";
      grid.innerHTML = kmNotConfiguredHtml();
      pager.classList.add("hidden");
      return;
    }

    const reqId = (state.kmReqId = (state.kmReqId || 0) + 1);
    grid.innerHTML = skeletonCardsHtml(12);
    pager.classList.toggle("hidden", Boolean(state.kmQuery));
    $("km-page-label").textContent = `Halaman ${state.kmPage}`;
    $("km-prev-page").disabled = state.kmPage <= 1;

    try {
      let data;
      if (state.kmQuery) {
        sub.textContent = `Hasil pencarian untuk "${state.kmQuery}"`;
        data = await kmFetch(`/search/?q=${encodeURIComponent(state.kmQuery)}`);
      } else {
        const cat = KM_CATS[state.kmCat] || KM_CATS.terbaru;
        sub.textContent = cat.label;
        data = await kmFetch(cat.path(state.kmPage));
      }
      if (reqId !== state.kmReqId) return;
      const items = (data.manga_list || []).filter((m) => m && m.title && m.endpoint);
      $("km-next-page").disabled = items.length === 0;
      if (!items.length) {
        grid.innerHTML = `<div class="km-empty"><strong>Tidak ada judul</strong><span>${state.kmQuery ? "Coba kata kunci lain." : "Halaman ini kosong."}</span></div>`;
        return;
      }
      grid.innerHTML = items.map(kmCardHtml).join("");
      bindKmCards(grid);
    } catch (err) {
      if (reqId !== state.kmReqId) return;
      grid.innerHTML = kmErrorHtml(err);
      const retry = grid.querySelector("[data-km-retry]");
      if (retry) retry.addEventListener("click", renderKmDirectoryPage);
    }
  }

  async function kmLoadSeries(slug) {
    if (state.kmSeries[slug]) return state.kmSeries[slug];
    const d = await kmFetch(`/manga/detail/${encodeURIComponent(slug)}`);
    if (!d || !d.title) throw new Error("Judul tidak ditemukan");
    const chapters = (d.chapter || []).filter((c) => c && c.chapter_endpoint).slice().reverse(); // lama → baru
    const genres = (d.genre_list || []).map((g) => g.genre_name).filter(Boolean);
    const s = {
      id: `km-${slug}`,
      slug,
      external: true,
      title: d.title,
      altTitle: d.alt_title || "",
      cover: d.thumb || "",
      accent: "#e12637",
      season: "Chapter Terbaru",
      type: d.type || "Komik",
      author: d.author || "-",
      status: d.status || "-",
      genres,
      genre: genres.join(" · ") || d.type || "",
      synopsis: d.synopsis || "",
      episodes: chapters.map((c, i) => ({
        id: String(c.chapter_endpoint).replace(/^\/+|\/+$/g, ""),
        number: kmChapterNumber(c.chapter_title, i + 1),
        title: c.chapter_title || `Chapter ${i + 1}`,
        pages: null
      }))
    };
    state.kmSeries[slug] = s;
    return s;
  }

  async function kmLoadPages(ep) {
    if (ep.pages && ep.pages.length) return ep.pages;
    const d = await kmFetch(`/chapter/${encodeURIComponent(ep.id)}`);
    const pages = (d.chapter_image || []).map((p) => p.chapter_image_link).filter((u) => /^https?:\/\//i.test(u || ""));
    if (!pages.length) throw new Error("Gambar chapter tidak ditemukan");
    ep.pages = pages;
    return pages;
  }

  function kmRecordHistory(s, eId, pct) {
    const ep = s.episodes.find((e) => e.id === eId);
    if (!ep) return;
    state.progress.read = state.progress.read || {};
    const k = epKey(s.id, eId);
    state.progress.read[k] = Math.max(state.progress.read[k] || 0, Math.round(pct));
    state.kmHistory = (state.kmHistory || []).filter((h) => h.slug !== s.slug);
    state.kmHistory.unshift({ slug: s.slug, title: s.title, cover: s.cover, chId: ep.id, chTitle: ep.title, at: Date.now() });
    state.kmHistory = state.kmHistory.slice(0, 20);
    persist();
  }

  async function renderKmDetailPage(slug) {
    const grid = $("km-detail-grid");
    const list = $("km-chapter-list");
    $("km-backdrop").style.backgroundImage = "";
    $("km-crumb-text").textContent = "Baca Online";
    $("km-ch-count").textContent = "";
    list.innerHTML = "";
    if (!KM_API) {
      grid.innerHTML = kmNotConfiguredHtml();
      return;
    }
    grid.innerHTML = `<div style="grid-column:1/-1;padding:40px 0;color:var(--text-muted);">Memuat detail komik...</div>`;
    let s;
    try {
      s = await kmLoadSeries(slug);
    } catch (err) {
      if (window.location.hash !== `#km/${encodeURIComponent(slug)}`) return;
      grid.innerHTML = kmErrorHtml(err);
      const retry = grid.querySelector("[data-km-retry]");
      if (retry) retry.addEventListener("click", () => renderKmDetailPage(slug));
      return;
    }
    if (state.route !== "km-detail" || state.kmDetailSlug !== slug) return;

    state.kmDetail = s;
    document.title = `${s.title} — TintaPress`;
    $("km-crumb-text").textContent = [s.type, ...s.genres.slice(0, 3)].filter(Boolean).join(" · ");
    if (/^https?:\/\//i.test(s.cover)) $("km-backdrop").style.backgroundImage = `url("${s.cover.replace(/"/g, "%22")}")`;

    const first = s.episodes[0];
    const latest = s.episodes[s.episodes.length - 1];
    const last = (state.kmHistory || []).find((h) => h.slug === s.slug);
    const lastEp = last && s.episodes.find((e) => e.id === last.chId);

    grid.innerHTML = `
      <div class="detail-poster">${kmImg(s.cover, s.title)}</div>
      <div class="detail-info">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <span class="soft-pill">${escapeHtml(s.type)}</span>
          <span class="ep-pill ${/ongoing|berjalan/i.test(s.status) ? "ep-pill-live" : ""}">${escapeHtml(s.status)}</span>
        </div>
        <h1 class="detail-title">${escapeHtml(s.title)}</h1>
        ${s.altTitle ? `<p class="detail-tagline">${escapeHtml(s.altTitle)}</p>` : ""}
        <div class="detail-stats-row">
          <div class="detail-stat-box"><span>Chapter</span><strong>${s.episodes.length}</strong></div>
          <div class="detail-stat-box"><span>Terbaru</span><strong>${latest ? escapeHtml(latest.title) : "-"}</strong></div>
          <div class="detail-stat-box"><span>Kreator</span><strong>${escapeHtml(s.author)}</strong></div>
        </div>
        ${s.genres.length ? `<div class="km-genres">${s.genres.map((g) => `<span class="soft-pill">${escapeHtml(g)}</span>`).join("")}</div>` : ""}
        ${s.synopsis ? `<div class="detail-synopsis-box"><strong style="font-size:12px;color:var(--accent);display:block;margin-bottom:6px;">Sinopsis</strong>${escapeHtml(s.synopsis)}</div>` : ""}
        <div class="detail-actions">
          ${lastEp ? `<button type="button" class="btn-primary" data-km-go="${escapeHtml(lastEp.id)}">Lanjut ${escapeHtml(lastEp.title)}</button>` : ""}
          ${first ? `<button type="button" class="${lastEp ? "btn-secondary" : "btn-primary"}" data-km-go="${escapeHtml(first.id)}">Baca dari Awal</button>` : ""}
          ${latest && latest !== first ? `<button type="button" class="btn-secondary" data-km-go="${escapeHtml(latest.id)}">${escapeHtml(latest.title)}</button>` : ""}
        </div>
      </div>`;
    grid.querySelectorAll("[data-km-go]").forEach((b) => {
      b.addEventListener("click", () => navigate(`#kmread/${encodeURIComponent(s.slug)}/${encodeURIComponent(b.dataset.kmGo)}`));
    });
    renderKmChapterList();
  }

  function renderKmChapterList() {
    const s = state.kmDetail;
    const list = $("km-chapter-list");
    if (!s) return;
    const readMap = state.progress.read || {};
    const q = (state.kmChFilter || "").toLowerCase();
    let eps = s.episodes.filter((e) => !q || e.title.toLowerCase().includes(q) || e.number.includes(q));
    if (state.kmChDesc) eps = eps.slice().reverse();
    $("km-ch-sort").textContent = state.kmChDesc ? "Terbaru dulu" : "Terlama dulu";
    $("km-ch-count").textContent = `${s.episodes.length} chapter tersedia`;
    if (!eps.length) {
      list.innerHTML = `<div class="km-empty"><span>Chapter tidak ditemukan.</span></div>`;
      return;
    }
    list.innerHTML = eps
      .map((e) => {
        const pct = readMap[epKey(s.id, e.id)];
        return `
        <div class="km-ch-row" data-km-ch="${escapeHtml(e.id)}" tabindex="0">
          <span class="km-ch-title">${escapeHtml(e.title)}</span>
          ${pct ? `<span class="ep-pill ep-pill-read">Dibaca</span>` : `<span class="btn-outline-sm">Baca</span>`}
        </div>`;
      })
      .join("");
  }

  async function openKmReader(slug, chId) {
    const myHash = window.location.hash;
    if (!KM_API) {
      navigate(`#km/${encodeURIComponent(slug)}`, false);
      return;
    }
    if (state.readerOpen) {
      stopAutoScroll();
      readerStrip.innerHTML = `<div class="km-reader-loading">Memuat chapter...</div>`;
      readerView.scrollTop = 0;
    } else {
      showToast("Memuat chapter...");
    }
    try {
      const s = await kmLoadSeries(slug);
      const eIdx = s.episodes.findIndex((e) => e.id === chId);
      if (eIdx < 0) throw new Error("Chapter tidak ditemukan");
      await kmLoadPages(s.episodes[eIdx]);
      if (window.location.hash !== myHash) return; // pengguna sudah pindah halaman
      openReaderInternal(0, eIdx, s);
      const next = s.episodes[eIdx + 1];
      if (next) kmLoadPages(next).catch(() => {}); // pramuat chapter berikutnya
    } catch (err) {
      if (window.location.hash !== myHash) return;
      showToast(`Gagal memuat chapter: ${err && err.message ? err.message : "server tidak merespons"}`);
      if (state.readerOpen) closeReaderInternal();
      navigate(`#km/${encodeURIComponent(slug)}`);
    }
  }

  // ==================== VIEW 2: JELAJAH ====================
  function renderBrowsePage() {
    const pills = $("browse-genre-pills");
    pills.innerHTML = GENRES.map(
      (g) => `<button type="button" class="pill-btn ${state.browseGenre === g.key ? "active" : ""}" data-bgenre="${g.key}">${g.label}</button>`
    ).join("");
    pills.querySelectorAll("[data-bgenre]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.browseGenre = btn.dataset.bgenre;
        renderBrowsePage();
      });
    });

    let items = getAllSeries().filter((s) => state.browseGenre === "all" || (s.tags || []).includes(state.browseGenre));
    if (state.browseSort === "popular") items = items.slice().sort((a, b) => parseViews(b.views) - parseViews(a.views));
    else if (state.browseSort === "rating") items = items.slice().sort((a, b) => parseFloat(b.rating || 0) - parseFloat(a.rating || 0));
    else if (state.browseSort === "az") items = items.slice().sort((a, b) => a.title.localeCompare(b.title));

    $("browse-stats").textContent = `Menampilkan ${items.length} dari ${getAllSeries().length} serial orisinal`;
    const grid = $("browse-grid");
    grid.innerHTML = items.map(comicCardHtml).join("");
    bindComicCards(grid);
  }

  // ==================== VIEW 3: JADWAL PENUH ====================
  function renderSchedulePage() {
    const grid = $("schedule-full-grid");
    grid.innerHTML = getAllSeries()
      .map(
        (s) => `
        <article class="sched-col" data-open-comic="${s.id}">
          <div class="sched-day-head">
            <span>${titleCase(s.release_day || "Senin")}</span>
            <span>★ ${s.rating || "9.8"}</span>
          </div>
          <div class="comic-thumb">
            <img src="${s.cover}" alt="${titleCase(s.title)}" />
          </div>
          <div class="comic-card-body">
            <h3 class="comic-card-title">${titleCase(s.title)}</h3>
            <span class="comic-card-genre">${s.genre}</span>
            <span class="comic-card-ep">${s.episodes.length} Episode · Gratis</span>
          </div>
        </article>
      `
      )
      .join("");
    bindComicCards(grid);
  }

  // ==================== VIEW 4: PUSTAKA ====================
  function renderLibraryPage() {
    $("library-tabs").querySelectorAll("[data-lib-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.libTab === state.libraryTab);
    });

    const box = $("library-content");
    if (state.libraryTab === "favorites") {
      const favs = getAllSeries().filter((s) => state.savedSeries[s.id]);
      if (!favs.length) {
        box.innerHTML = `<div style="padding:44px 20px;text-align:center;border:1px solid var(--border);border-radius:var(--radius-md);background:var(--surface);color:var(--text-muted);font-size:14px;">Belum ada komik favorit. Buka komik mana pun lalu tekan <strong>Simpan ke Pustaka</strong>.</div>`;
        return;
      }
      box.innerHTML = `<div class="comic-grid">${favs.map(comicCardHtml).join("")}</div>`;
      bindComicCards(box);
      return;
    }

    if (state.libraryTab === "history") {
      const hist = state.progress.history || [];
      if (!hist.length) {
        box.innerHTML = `<div style="padding:44px 20px;text-align:center;border:1px solid var(--border);border-radius:var(--radius-md);background:var(--surface);color:var(--text-muted);font-size:14px;">Belum ada riwayat baca. Mulai baca episode pertama komik favoritmu!</div>`;
        return;
      }
      const readMap = state.progress.read || {};
      box.innerHTML = `<div class="chapter-list">${hist
        .map((h) => {
          const s = findSeries(h.seriesId);
          const ep = s.episodes.find((e) => e.id === h.epId) || s.episodes[0];
          const pct = readMap[epKey(s.id, ep.id)] || 15;
          return `
            <div class="ch-row" data-hist-read="${s.id}/${ep.id}">
              <div class="ch-thumb"><img src="${s.cover}" alt="${titleCase(s.title)}" /><span class="ch-num-tag">Ep ${ep.number}</span></div>
              <div class="ch-info">
                <div class="ch-title-line"><span class="ch-title">${titleCase(s.title)} — ${titleCase(ep.title)}</span><span class="ep-pill ep-pill-live">${pct}% terbaca</span></div>
                <span class="ch-meta">${s.genre}</span>
              </div>
              <div class="ch-actions"><span class="btn-outline-sm">Lanjut baca</span></div>
            </div>
          `;
        })
        .join("")}</div>`;
      box.querySelectorAll("[data-hist-read]").forEach((row) => {
        row.addEventListener("click", () => navigate(`#read/${row.dataset.histRead}`));
      });
      return;
    }

    const bms = [];
    getAllSeries().forEach((s) => {
      s.episodes.forEach((ep) => {
        if (state.bookmarks[epKey(s.id, ep.id)]) bms.push({ s, ep });
      });
    });
    if (!bms.length) {
      box.innerHTML = `<div style="padding:44px 20px;text-align:center;border:1px solid var(--border);border-radius:var(--radius-md);background:var(--surface);color:var(--text-muted);font-size:14px;">Belum ada episode tersimpan. Klik ikon ☆ pada episode mana pun untuk menyimpannya.</div>`;
      return;
    }
    box.innerHTML = `<div class="chapter-list">${bms
      .map(
        ({ s, ep }) => `
        <div class="ch-row" data-bm-read="${s.id}/${ep.id}">
          <div class="ch-thumb"><img src="${ep.thumb || s.cover}" alt="${titleCase(ep.title)}" /><span class="ch-num-tag">Ep ${ep.number}</span></div>
          <div class="ch-info">
            <div class="ch-title-line"><span class="ch-title">${titleCase(s.title)}: ${titleCase(ep.title)}</span><span class="ep-pill">Tersimpan</span></div>
            <span class="ch-meta">${ep.time_of_day || ""} · ${ep.read_time || "3 mnt baca"}</span>
          </div>
          <div class="ch-actions"><span class="btn-outline-sm">Baca</span></div>
        </div>
      `
      )
      .join("")}</div>`;
    box.querySelectorAll("[data-bm-read]").forEach((row) => {
      row.addEventListener("click", () => navigate(`#read/${row.dataset.bmRead}`));
    });
  }

  // ==================== VIEW 5: HALAMAN DETAIL KOMIK ====================
  function getLikeCount(sId, ep) {
    const base = ep.likes || 950 + ep.number * 240;
    return base + (state.likes[epKey(sId, ep.id)] ? 1 : 0);
  }

  function renderDetailPage() {
    const s = findSeries(state.detailSeriesId);
    if (!s) return;

    setAccent(s.accent || "#e12637");
    document.title = `${titleCase(s.title)} — Tinta Press`;
    $("detail-crumb-text").textContent = s.genre;
    $("detail-backdrop").style.backgroundImage = `url('${s.cover}')`;

    const isFav = Boolean(state.savedSeries[s.id]);
    const lastHist = (state.progress.history || []).find((h) => h.seriesId === s.id);
    const resumeEp = lastHist ? s.episodes.find((e) => e.id === lastHist.epId) : null;
    const primaryEp = resumeEp || s.episodes[0];
    const primaryLabel = resumeEp ? `Lanjut Baca Ep. ${resumeEp.number}` : `Mulai Baca Ep. 1`;

    $("detail-hero-grid").innerHTML = `
      <div class="detail-poster">
        <img src="${s.cover}" alt="${titleCase(s.title)}" />
      </div>
      <div class="detail-info">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <span class="soft-pill">Tinta Press Original</span>
          <span class="ep-pill">${titleCase(s.season || "Season 1")}</span>
        </div>
        <h1 class="detail-title">${titleCase(s.title)}</h1>
        <p class="detail-tagline">${titleCase(s.tagline)}</p>

        <div class="detail-stats-row">
          <div class="detail-stat-box"><span>Rating</span><strong>★ ${s.rating || "9.8"} / 10</strong></div>
          <div class="detail-stat-box"><span>Pembaca</span><strong>${s.views || "50 rb"}</strong></div>
          <div class="detail-stat-box"><span>Episode</span><strong>${s.episodes.length} Gratis</strong></div>
          <div class="detail-stat-box"><span>Jadwal Rilis</span><strong>Tiap ${titleCase(s.release_day || "Senin")}</strong></div>
        </div>

        <div class="detail-synopsis-box">
          <strong style="font-size:12px;color:var(--accent);display:block;margin-bottom:6px;">Sinopsis</strong>
          ${s.synopsis}
        </div>

        <div class="detail-actions">
          <button type="button" class="btn-primary" id="detail-primary-read">${primaryLabel}</button>
          <button type="button" class="btn-secondary" id="detail-fav-btn">${isFav ? "★ Tersimpan di Pustaka" : "☆ Simpan ke Pustaka"}</button>
          <button type="button" class="btn-outline-sm" id="detail-share-btn">Bagikan</button>
          ${primaryEp.pdf ? `<a href="${primaryEp.pdf}" target="_blank" class="btn-outline-sm">Unduh PDF Ep. ${primaryEp.number}</a>` : ""}
        </div>
      </div>
    `;

    $("detail-primary-read").addEventListener("click", () => navigate(`#read/${s.id}/${primaryEp.id}`));
    $("detail-fav-btn").addEventListener("click", () => {
      if (state.savedSeries[s.id]) {
        delete state.savedSeries[s.id];
        showToast(`${titleCase(s.title)} dihapus dari pustaka`);
      } else {
        state.savedSeries[s.id] = true;
        showToast(`${titleCase(s.title)} disimpan ke pustaka`);
      }
      persist();
      updateNavCounts();
      renderDetailPage();
    });
    $("detail-share-btn").addEventListener("click", () => copyLink(`#comic/${s.id}`));

    renderDetailTabs(s);

    const recs = getAllSeries().filter((x) => x.id !== s.id).slice(0, 4);
    const recGrid = $("detail-recs-grid");
    recGrid.innerHTML = recs.map(comicCardHtml).join("");
    bindComicCards(recGrid);
  }

  function renderDetailTabs(s) {
    $("detail-tabs").querySelectorAll("[data-dtab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.dtab === state.detailTab);
    });
    ["chapters", "characters", "world"].forEach((t) => {
      $(`dtab-${t}`).classList.toggle("hidden", t !== state.detailTab);
    });

    $("chapter-count-note").textContent = `${s.episodes.length} episode tersedia · Gratis dibaca`;
    $("chapter-sort-btn").textContent = state.chapterDesc ? "Urutkan: Terbaru ↓" : "Urutkan: Ep 01 ↑";

    const eps = state.chapterDesc ? s.episodes.slice().reverse() : s.episodes.slice();
    const readMap = state.progress.read || {};
    const chList = $("detail-chapter-list");
    chList.innerHTML = eps
      .map((ep) => {
        const k = epKey(s.id, ep.id);
        const isSaved = Boolean(state.bookmarks[k]);
        const isLiked = Boolean(state.likes[k]);
        const readPct = readMap[k] || 0;
        const badge =
          readPct >= 80
            ? `<span class="ep-pill ep-pill-read">Selesai</span>`
            : readPct > 5
            ? `<span class="ep-pill">${readPct}%</span>`
            : `<span class="ep-pill ep-pill-live">Gratis</span>`;
        return `
          <article class="ch-row" data-read-ep="${s.id}/${ep.id}">
            <div class="ch-thumb">
              <img src="${ep.thumb || s.cover}" alt="${titleCase(ep.title)}" loading="lazy" />
              <span class="ch-num-tag">Ep ${ep.number}</span>
            </div>
            <div class="ch-info">
              <div class="ch-title-line">
                <h3 class="ch-title">${titleCase(ep.title)}</h3>
                ${badge}
              </div>
              ${ep.summary ? `<p class="ch-sum">${ep.summary}</p>` : ""}
              <span class="ch-meta">${ep.time_of_day || ""} · ${ep.read_time || "3 mnt baca"} · ${ep.pages.length} Halaman</span>
            </div>
            <div class="ch-actions">
              <button type="button" class="ep-star-btn ${isLiked ? "saved" : ""}" data-ch-like="${ep.id}">${isLiked ? "♥" : "♡"} ${getLikeCount(s.id, ep).toLocaleString("id-ID")}</button>
              <button type="button" class="ep-star-btn ${isSaved ? "saved" : ""}" data-ch-star="${ep.id}">${isSaved ? "★" : "☆"}</button>
              ${ep.pdf ? `<a href="${ep.pdf}" target="_blank" class="ep-pdf-btn">PDF</a>` : ""}
            </div>
          </article>
        `;
      })
      .join("");

    chList.querySelectorAll("[data-read-ep]").forEach((row) => {
      row.addEventListener("click", (e) => {
        if (e.target.closest("button, a")) return;
        navigate(`#read/${row.dataset.readEp}`);
      });
    });
    chList.querySelectorAll("[data-ch-like]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const k = epKey(s.id, btn.dataset.chLike);
        state.likes[k] = !state.likes[k];
        persist();
        renderDetailTabs(s);
      });
    });
    chList.querySelectorAll("[data-ch-star]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const k = epKey(s.id, btn.dataset.chStar);
        if (state.bookmarks[k]) delete state.bookmarks[k];
        else state.bookmarks[k] = true;
        persist();
        renderDetailTabs(s);
      });
    });

    // Characters Tab
    const sIdx = findSeriesIdx(s.id);
    const cGrid = $("detail-char-grid");
    cGrid.innerHTML = (s.characters || [])
      .map(
        (c, idx) => `
        <article class="char-card" data-char-i="${idx}" tabindex="0">
          <div class="char-portrait">
            <img src="${c.portrait}" alt="${titleCase(c.name)}" loading="lazy" />
            <span class="char-sector">${titleCase(c.sector)}</span>
          </div>
          <div class="char-body">
            <h3 class="char-name">${titleCase(c.name)}</h3>
            <div class="char-alias">${titleCase(c.alias.replace(/\/\//g, "·"))}</div>
            <p class="char-bio">${c.bio}</p>
          </div>
        </article>
      `
      )
      .join("");
    cGrid.querySelectorAll("[data-char-i]").forEach((card) => {
      card.addEventListener("click", () => openCharModal(sIdx, Number(card.dataset.charI)));
    });

    // World & Gallery Tab
    const worldBox = $("detail-world-content");
    let worldHtml = "";
    if (s.sectors && s.sectors.length) {
      const sec = s.sectors.find((x) => x.id === state.activeSectorId) || s.sectors[0];
      worldHtml += `
        <div class="map-layout">
          <div class="map-canvas-box">
            <div class="map-header-tag">Peta Kawasan ${titleCase(s.title)}</div>
            <svg viewBox="0 0 640 420" class="sector-svg">
              <rect width="640" height="420" fill="#10121c" />
              <path d="M 30 355 Q 170 320 265 250 T 465 160 L 585 95" fill="none" stroke="#343b57" stroke-width="12" stroke-linecap="round" />
              <path d="M 30 355 Q 170 320 265 250 T 465 160 L 585 95" fill="none" stroke="#fbbf24" stroke-width="2" stroke-dasharray="10 8" />
              <g class="map-node ${sec.id === "utara" ? "active" : ""}" data-sec="utara" transform="translate(119, 97)"><circle r="24" class="node-pulse"/><circle r="15" class="node-core"/><text y="4" text-anchor="middle" class="node-num">1</text><text x="24" y="4" class="node-label">Blok Utara</text></g>
              <g class="map-node ${sec.id === "bengkel" ? "active" : ""}" data-sec="bengkel" transform="translate(191, 320)"><circle r="24" class="node-pulse"/><circle r="15" class="node-core"/><text y="4" text-anchor="middle" class="node-num">2</text><text x="24" y="4" class="node-label">Bengkel Tua</text></g>
              <g class="map-node ${sec.id === "peron4" ? "active" : ""}" data-sec="peron4" transform="translate(402, 201)"><circle r="24" class="node-pulse"/><circle r="15" class="node-core"/><text y="4" text-anchor="middle" class="node-num">3</text><text x="24" y="4" class="node-label">Peron 4</text></g>
              <g class="map-node ${sec.id === "menara" ? "active" : ""}" data-sec="menara" transform="translate(551, 97)"><circle r="26" class="node-pulse"/><circle r="16" class="node-core node-boss"/><text y="4" text-anchor="middle" class="node-num">4</text><text x="-12" y="40" text-anchor="middle" class="node-label">Menara Baja</text></g>
            </svg>
          </div>
          <aside class="sector-inspector">
            <div>
              <span class="soft-pill">${titleCase(sec.code)} · Ancaman ${titleCase(sec.threat)}</span>
              <h3 class="sector-name">${titleCase(sec.name)}</h3>
              <div class="sector-loc">${sec.location}</div>
            </div>
            <p style="font-size:14px;line-height:1.65;color:var(--text-body);">${sec.desc}</p>
            <div style="font-size:13px;color:var(--text-muted);"><strong>Penguasa:</strong> ${titleCase(sec.ruler)}</div>
            <button type="button" class="btn-primary" id="world-read-sec">Baca ${sec.epLabel}</button>
          </aside>
        </div>
      `;
    }

    const galItems = s.gallery && s.gallery.length
      ? s.gallery
      : [{ title: `Sampul Resmi — ${titleCase(s.title)}`, tag: s.genre, src: s.cover, note: s.synopsis }];

    worldHtml += `
      <div class="gallery-grid">
        ${galItems
          .map(
            (g, i) => `
          <article class="gal-card" data-wgal="${i}">
            <div class="gal-img-wrap"><img src="${g.src}" alt="${titleCase(g.title)}" loading="lazy" /></div>
            <div class="gal-cap"><span class="gal-tag">${g.tag}</span><h3 class="gal-title">${titleCase(g.title)}</h3></div>
          </article>
        `
          )
          .join("")}
      </div>
    `;
    worldBox.innerHTML = worldHtml;

    worldBox.querySelectorAll("[data-sec]").forEach((node) => {
      node.addEventListener("click", () => {
        state.activeSectorId = node.dataset.sec;
        renderDetailTabs(s);
      });
    });
    const wrBtn = $("world-read-sec");
    if (wrBtn && s.sectors) {
      const sec = s.sectors.find((x) => x.id === state.activeSectorId) || s.sectors[0];
      wrBtn.addEventListener("click", () => navigate(`#read/${s.id}/${s.episodes[sec.epIndex].id}`));
    }
    worldBox.querySelectorAll("[data-wgal]").forEach((card) => {
      card.addEventListener("click", () => openLightbox(galItems, Number(card.dataset.wgal)));
    });
  }

  // ==================== CHARACTER MODAL & LIGHTBOX ====================
  function openCharModal(seriesIdx, charIdx) {
    const s = getAllSeries()[seriesIdx];
    const c = s && s.characters && s.characters[charIdx];
    if (!c) return;

    const statsHtml = Object.entries(c.stats || {})
      .map(
        ([k, v]) => `
        <div class="stat-row">
          <span>${titleCase(k)}</span>
          <div class="stat-track"><div class="stat-fill" style="width:${v}%"></div></div>
          <span>${v}</span>
        </div>
      `
      )
      .join("");

    $("char-modal-body").innerHTML = `
      <div class="char-modal-media"><img src="${c.portrait}" alt="${titleCase(c.name)}" /><span class="char-sector">${titleCase(c.sector)}</span></div>
      <div class="char-modal-content">
        <div>
          <span class="soft-pill">Profil Tokoh · ${c.age || "—"}</span>
          <h3 id="char-modal-name" style="font-size:30px;font-weight:800;margin-top:8px;">${titleCase(c.name)}</h3>
          <div class="char-alias">${titleCase(c.alias.replace(/\/\//g, "·"))}</div>
        </div>
        <blockquote class="char-quote-box">“${c.quote}”</blockquote>
        <p style="font-size:14px;line-height:1.6;color:var(--text-body);">${c.bio}</p>
        <div style="font-size:13px;color:var(--text-muted);"><strong>Gaya Tarung:</strong> ${c.style}</div>
        <div class="stat-list">${statsHtml}</div>
        <div style="margin-top:4px;"><button type="button" class="btn-primary" id="char-modal-read">Baca Debut Ep. ${(c.debutEp || 0) + 1}</button></div>
      </div>
    `;
    $("char-modal-read").addEventListener("click", () => {
      $("char-modal").classList.add("hidden");
      const targetEp = s.episodes[c.debutEp || 0] || s.episodes[0];
      navigate(`#read/${s.id}/${targetEp.id}`);
    });
    $("char-modal").classList.remove("hidden");
  }

  function openLightbox(items, idx) {
    state.lightboxItems = items;
    state.lightboxIdx = (idx + items.length) % items.length;
    const item = items[state.lightboxIdx];
    $("lightbox-img").src = item.src;
    $("lightbox-tag").textContent = `${item.tag} · ${state.lightboxIdx + 1}/${items.length}`;
    $("lightbox-title").textContent = titleCase(item.title);
    $("lightbox-note").textContent = item.note || "";
    $("lightbox-modal").classList.remove("hidden");
  }

  // ==================== SEARCH ====================
  function bindSearch(inputEl, dropEl) {
    inputEl.addEventListener("input", (e) => {
      const q = e.target.value.trim().toLowerCase();
      if (!q) {
        dropEl.classList.add("hidden");
        return;
      }
      const hits = [];
      getAllSeries().forEach((s, sIdx) => {
        if (s.title.toLowerCase().includes(q) || s.genre.toLowerCase().includes(q)) {
          hits.push({ type: `Komik · ${s.genre}`, title: titleCase(s.title), action: () => navigate(`#comic/${s.id}`) });
        }
        s.episodes.forEach((ep) => {
          if (ep.title.toLowerCase().includes(q) || (ep.summary || "").toLowerCase().includes(q)) {
            hits.push({ type: `Ep. ${ep.number} · ${titleCase(s.title)}`, title: titleCase(ep.title), action: () => navigate(`#read/${s.id}/${ep.id}`) });
          }
        });
        (s.characters || []).forEach((c, cIdx) => {
          if (c.name.toLowerCase().includes(q)) {
            hits.push({ type: `Tokoh · ${titleCase(s.title)}`, title: titleCase(c.name), action: () => openCharModal(sIdx, cIdx) });
          }
        });
      });

      if (!hits.length) {
        dropEl.innerHTML = `<div class="search-item"><span class="search-item-type">Tidak ditemukan</span><span class="search-item-title">Coba: Blok Selatan, Kereta, Neon, Kopi, Nadia</span></div>`;
      } else {
        dropEl.innerHTML = hits
          .slice(0, 7)
          .map((h, i) => `<button type="button" class="search-item" data-hit="${i}"><span class="search-item-type">${h.type}</span><span class="search-item-title">${h.title}</span></button>`)
          .join("");
        dropEl.querySelectorAll("[data-hit]").forEach((btn) => {
          btn.addEventListener("click", () => {
            dropEl.classList.add("hidden");
            inputEl.value = "";
            $("mobile-search-bar").classList.add("hidden");
            hits[Number(btn.dataset.hit)].action();
          });
        });
      }
      dropEl.classList.remove("hidden");
    });
  }

  // ==================== CINEMA READER ====================
  function recordHistory(sId, eId, pct) {
    if (state.readerExt && state.readerExt.id === sId) {
      kmRecordHistory(state.readerExt, eId, pct);
      return;
    }
    state.progress.read = state.progress.read || {};
    state.progress.read[epKey(sId, eId)] = Math.max(state.progress.read[epKey(sId, eId)] || 0, Math.round(pct));
    state.progress.history = (state.progress.history || []).filter((x) => x.seriesId !== sId);
    state.progress.history.unshift({ seriesId: sId, epId: eId, at: Date.now() });
    state.progress.history = state.progress.history.slice(0, 12);
    persist();
  }

  function toggleRainAudio() {
    try {
      if (!state.audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        state.audioCtx = new Ctx();
        const len = state.audioCtx.sampleRate * 2;
        const buf = state.audioCtx.createBuffer(1, len, state.audioCtx.sampleRate);
        const data = buf.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + w * 0.029;
          b1 = 0.985 * b1 + w * 0.032;
          b2 = 0.95 * b2 + w * 0.048;
          data[i] = (b0 + b1 + b2 + w * 0.015) * 0.25;
        }
        const src = state.audioCtx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const filt = state.audioCtx.createBiquadFilter();
        filt.type = "lowpass";
        filt.frequency.value = 1100;
        state.rainGain = state.audioCtx.createGain();
        state.rainGain.gain.value = 0;
        src.connect(filt);
        filt.connect(state.rainGain);
        state.rainGain.connect(state.audioCtx.destination);
        src.start();
      }
      if (state.audioCtx.state === "suspended") state.audioCtx.resume();
      state.rainOn = !state.rainOn;
      state.rainGain.gain.setTargetAtTime(state.rainOn ? 0.14 : 0, state.audioCtx.currentTime, 0.2);
      const lbl = state.rainOn ? "Hujan: On" : "Hujan: Off";
      $("hud-audio-btn").textContent = lbl;
      $("sheet-audio-btn").textContent = lbl;
      $("hud-audio-btn").classList.toggle("active", state.rainOn);
      $("sheet-audio-btn").classList.toggle("active", state.rainOn);
    } catch {
      showToast("Audio tidak tersedia di browser ini");
    }
  }

  function stopAutoScroll() {
    state.autoScrollSpeed = 0;
    if (state.autoScrollRaf) cancelAnimationFrame(state.autoScrollRaf);
    state.autoScrollRaf = null;
    $("hud-autoscroll-btn").textContent = "Auto";
    $("sheet-auto-btn").textContent = "Auto-Scroll";
    $("hud-autoscroll-btn").classList.remove("active");
    $("sheet-auto-btn").classList.remove("active");
  }

  function cycleAutoScroll() {
    if (state.readerMode !== "scroll") {
      state.readerMode = "scroll";
      renderReaderStrip();
    }
    state.autoScrollSpeed = (state.autoScrollSpeed + 1) % 4;
    if (state.autoScrollRaf) cancelAnimationFrame(state.autoScrollRaf);
    if (state.autoScrollSpeed === 0) {
      stopAutoScroll();
      return;
    }
    const lbl = `Auto ${state.autoScrollSpeed}x`;
    $("hud-autoscroll-btn").textContent = lbl;
    $("sheet-auto-btn").textContent = lbl;
    $("hud-autoscroll-btn").classList.add("active");
    $("sheet-auto-btn").classList.add("active");
    const spd = [0, 0.9, 1.8, 3.2][state.autoScrollSpeed];
    const step = () => {
      if (!state.readerOpen || state.autoScrollSpeed === 0) return;
      readerView.scrollTop += spd;
      if (readerView.scrollTop + readerView.clientHeight >= readerView.scrollHeight - 2) {
        stopAutoScroll();
        return;
      }
      state.autoScrollRaf = requestAnimationFrame(step);
    };
    state.autoScrollRaf = requestAnimationFrame(step);
  }

  function renderReaderStrip() {
    const s = readerSeries();
    const ep = s && s.episodes[state.readerEpIdx];
    if (!ep) return;

    $("hud-mode-btn").textContent = state.readerMode === "scroll" ? "Scroll" : "Flip";
    $("sheet-mode-btn").textContent = state.readerMode === "scroll" ? "Mode: Scroll" : "Mode: Flip";

    if (state.readerMode === "scroll") {
      $("flip-nav-bar").classList.add("hidden");
      readerStrip.innerHTML = ep.pages
        .map((src, i) => {
          // Sumber online: jangan kirim Referer (hotlink) & muat malas setelah 2 halaman pertama
          const extra = s.external ? ` referrerpolicy="no-referrer"${i > 1 ? ' loading="lazy" decoding="async"' : ""}` : "";
          return `<img src="${escapeHtml(src)}" alt="${escapeHtml(seriesTitle(s))} Ep ${escapeHtml(ep.number)} Hal ${i + 1}"${extra} />`;
        })
        .join("");
    } else {
      stopAutoScroll();
      state.flipPageIdx = Math.min(state.flipPageIdx, ep.pages.length - 1);
      readerStrip.innerHTML = `<img src="${escapeHtml(ep.pages[state.flipPageIdx])}" alt="${escapeHtml(seriesTitle(s))} Ep ${escapeHtml(ep.number)} Hal ${state.flipPageIdx + 1}"${s.external ? ' referrerpolicy="no-referrer"' : ""} />`;
      $("flip-page-indicator").textContent = `${state.flipPageIdx + 1} / ${ep.pages.length}`;
      $("flip-nav-bar").classList.remove("hidden");
      readerView.scrollTop = 0;
    }
  }

  function updateReaderActions() {
    const s = readerSeries();
    const ep = s && s.episodes[state.readerEpIdx];
    if (!s || !ep) return;
    const k = epKey(s.id, ep.id);
    const liked = Boolean(state.likes[k]);
    const savedBm = Boolean(state.bookmarks[k]);
    $("hud-like-btn").textContent = `${liked ? "♥" : "♡"} ${getLikeCount(s.id, ep).toLocaleString("id-ID")}`;
    $("hud-like-btn").classList.toggle("active", liked);
    $("hud-bookmark-btn").textContent = savedBm ? "★" : "☆";
    $("hud-bookmark-btn").classList.toggle("active", savedBm);
  }

  function renderComments() {
    const s = readerSeries();
    const ep = s && s.episodes[state.readerEpIdx];
    if (!s || !ep) return;
    const k = epKey(s.id, ep.id);
    const list = state.comments[k] || [];
    $("comments-count-label").textContent = list.length ? `${list.length} komentar` : "Jadilah yang pertama berkomentar";
    const ul = $("notes-list");
    if (!list.length) {
      ul.innerHTML = `<li class="note-item" style="color:#8c93a6;">Belum ada komentar pada episode ini.</li>`;
      return;
    }
    ul.innerHTML = list
      .map(
        (n, i) => `
        <li class="note-item">
          <div><span class="note-time">${escapeHtml(n.author)} · ${n.time}</span><span>${escapeHtml(n.text)}</span></div>
          <button type="button" class="note-del" data-del-c="${i}">Hapus</button>
        </li>
      `
      )
      .join("");
    ul.querySelectorAll("[data-del-c]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.comments[k].splice(Number(btn.dataset.delC), 1);
        persist();
        renderComments();
      });
    });
  }

  function openReaderInternal(sIdx, eIdx, ext = null) {
    stopAutoScroll();
    state.readerExt = ext;
    state.readerSeriesIdx = sIdx;
    state.readerEpIdx = eIdx;
    state.flipPageIdx = 0;
    state.readerOpen = true;
    state.hudHidden = false;
    readerSheet.classList.add("hidden");

    const s = readerSeries();
    const ep = s && s.episodes[eIdx];
    if (!s || !ep) return;

    setAccent(s.accent || "#e12637");
    document.title = `Ep. ${ep.number} ${titleCase(ep.title)} — ${seriesTitle(s)} | Tinta Press`;
    $("hud-series-name").textContent = seriesTitle(s);
    $("hud-ep-select").innerHTML = s.episodes
      .map((e, i) => `<option value="${i}" ${i === eIdx ? "selected" : ""}>Ep. ${e.number} — ${titleCase(e.title)}</option>`)
      .join("");

    [$("hud-pdf-btn"), $("sheet-pdf-btn")].forEach((a) => {
      if (ep.pdf) {
        a.href = ep.pdf;
        a.classList.remove("hidden");
      } else {
        a.classList.add("hidden");
      }
    });

    renderReaderStrip();
    updateReaderActions();
    renderComments();

    const hasPrev = eIdx > 0;
    const hasNext = eIdx < s.episodes.length - 1;
    [$("hud-prev-btn"), $("end-prev-btn")].forEach((b) => {
      b.disabled = !hasPrev;
      b.style.opacity = hasPrev ? "1" : "0.35";
    });
    [$("hud-next-btn"), $("end-next-btn")].forEach((b) => {
      b.disabled = !hasNext;
      b.style.opacity = hasNext ? "1" : "0.35";
    });

    $("endcard-kicker").textContent = `Akhir Episode ${ep.number} · ${titleCase(ep.title)}`;
    $("endcard-title").textContent = hasNext
      ? `Lanjut ke Ep. ${s.episodes[eIdx + 1].number}: ${titleCase(s.episodes[eIdx + 1].title)}`
      : `Akhir ${titleCase(s.season || "Season 1")} — ${seriesTitle(s)}`;

    readerView.classList.remove("hidden", "hud-hidden");
    siteShell.classList.add("hidden");
    document.body.style.overflow = "hidden";
    readerView.scrollTop = 0;
    recordHistory(s.id, ep.id, 10);
    updateReadProgress();
  }

  function closeReaderInternal() {
    stopAutoScroll();
    if (state.rainOn) toggleRainAudio();
    state.readerOpen = false;
    readerView.classList.add("hidden");
    readerSheet.classList.add("hidden");
    siteShell.classList.remove("hidden");
    document.body.style.overflow = "";
  }

  function updateReadProgress() {
    if (!state.readerOpen) return;
    const maxScroll = Math.max(1, readerView.scrollHeight - readerView.clientHeight);
    const pct = Math.min(100, Math.max(0, (readerView.scrollTop / maxScroll) * 100));
    readProgressBar.style.height = `${pct.toFixed(1)}%`;
    $("hud-progress-label").textContent = `${Math.round(pct)}% · Ketuk halaman untuk fokus`;
    const s = readerSeries();
    const ep = s && s.episodes[state.readerEpIdx];
    if (s && ep && pct > 12) recordHistory(s.id, ep.id, pct);
  }

  function stepReaderEp(delta) {
    const s = readerSeries();
    const next = state.readerEpIdx + delta;
    if (s && next >= 0 && next < s.episodes.length) {
      navigate(readHash(s, s.episodes[next]));
    }
  }

  // ==================== GLOBAL EVENTS ====================
  function applySiteTheme() {
    document.documentElement.setAttribute("data-site-theme", state.siteTheme);
    $("theme-ico-moon").classList.toggle("hidden", state.siteTheme === "dark");
    $("theme-ico-sun").classList.toggle("hidden", state.siteTheme === "light");
  }

  $("site-theme-btn").addEventListener("click", () => {
    state.siteTheme = state.siteTheme === "light" ? "dark" : "light";
    applySiteTheme();
    persist();
  });

  document.querySelectorAll("[data-route]").forEach((btn) => {
    btn.addEventListener("click", () => navigate(`#${btn.dataset.route}`));
  });
  $("brand-home").addEventListener("click", (e) => {
    e.preventDefault();
    navigate("#home");
  });

  $("mobile-search-toggle").addEventListener("click", () => {
    const bar = $("mobile-search-bar");
    bar.classList.toggle("hidden");
    if (!bar.classList.contains("hidden")) $("mobile-search-input").focus();
  });

  bindSearch($("global-search"), $("search-results"));
  bindSearch($("mobile-search-input"), $("mobile-search-results"));
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".search-wrap, .mobile-search-bar")) {
      $("search-results").classList.add("hidden");
      $("mobile-search-results").classList.add("hidden");
    }
  });

  $("browse-sort").addEventListener("change", (e) => {
    state.browseSort = e.target.value;
    renderBrowsePage();
  });

  $("library-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-lib-tab]");
    if (!btn) return;
    state.libraryTab = btn.dataset.libTab;
    renderLibraryPage();
  });

  $("clear-history-btn").addEventListener("click", () => {
    state.progress.history = [];
    persist();
    showToast("Riwayat baca dibersihkan");
    renderLibraryPage();
  });

  $("detail-back-btn").addEventListener("click", () => navigate("#home"));
  $("mal-back-btn").addEventListener("click", () => navigate("#manga"));

  // Manga Populer category pills + debounced live search
  $("manga-cat-pills").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-mcat]");
    if (!btn) return;
    state.mangaCat = btn.dataset.mcat;
    state.mangaQuery = "";
    $("manga-api-search").value = "";
    renderMangaDirectoryPage();
  });

  let searchDebounce = null;
  $("manga-api-search").addEventListener("input", (e) => {
    clearTimeout(searchDebounce);
    const val = e.target.value.trim();
    searchDebounce = setTimeout(() => {
      state.mangaQuery = val;
      renderMangaDirectoryPage();
    }, 450);
  });

  // Baca Online: kategori, pencarian, halaman, chapter
  $("km-cat-pills").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-kmcat]");
    if (!btn) return;
    state.kmCat = btn.dataset.kmcat;
    state.kmPage = 1;
    state.kmQuery = "";
    $("km-search").value = "";
    renderKmDirectoryPage();
  });
  let kmSearchDebounce = null;
  $("km-search").addEventListener("input", (e) => {
    clearTimeout(kmSearchDebounce);
    const val = e.target.value.trim();
    kmSearchDebounce = setTimeout(() => {
      if (val === state.kmQuery) return;
      state.kmQuery = val;
      state.kmPage = 1;
      renderKmDirectoryPage();
    }, 500);
  });
  $("km-prev-page").addEventListener("click", () => {
    if (state.kmPage > 1) {
      state.kmPage--;
      renderKmDirectoryPage();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });
  $("km-next-page").addEventListener("click", () => {
    state.kmPage++;
    renderKmDirectoryPage();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  $("km-back-btn").addEventListener("click", () => navigate("#komik"));
  $("km-ch-sort").addEventListener("click", () => {
    state.kmChDesc = !state.kmChDesc;
    renderKmChapterList();
  });
  $("km-ch-filter").addEventListener("input", (e) => {
    state.kmChFilter = e.target.value.trim();
    renderKmChapterList();
  });
  const openKmRow = (row) => {
    if (row && state.kmDetail) navigate(`#kmread/${encodeURIComponent(state.kmDetail.slug)}/${encodeURIComponent(row.dataset.kmCh)}`);
  };
  $("km-chapter-list").addEventListener("click", (e) => openKmRow(e.target.closest("[data-km-ch]")));
  $("km-chapter-list").addEventListener("keydown", (e) => {
    if (e.key === "Enter") openKmRow(e.target.closest("[data-km-ch]"));
  });

  // Hero touch swipe & hover pause
  const spotCardEl = $("spotlight-card");
  let touchStartX = 0;
  spotCardEl.addEventListener("mouseenter", () => clearInterval(state.heroTimer));
  spotCardEl.addEventListener("mouseleave", () => startHeroAutoSlide());
  spotCardEl.addEventListener("touchstart", (e) => { touchStartX = e.touches[0].clientX; }, { passive: true });
  spotCardEl.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 45) {
      state.spotlightIdx = (state.spotlightIdx + (dx < 0 ? 1 : 2)) % 3;
      renderSpotlight();
      startHeroAutoSlide();
    }
  }, { passive: true });
  $("detail-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-dtab]");
    if (!btn) return;
    state.detailTab = btn.dataset.dtab;
    renderDetailTabs(findSeries(state.detailSeriesId));
  });
  $("chapter-sort-btn").addEventListener("click", () => {
    state.chapterDesc = !state.chapterDesc;
    renderDetailTabs(findSeries(state.detailSeriesId));
  });

  $("close-char-btn").addEventListener("click", () => $("char-modal").classList.add("hidden"));
  $("char-modal").addEventListener("click", (e) => {
    if (e.target === $("char-modal")) $("char-modal").classList.add("hidden");
  });

  $("close-lightbox-btn").addEventListener("click", () => {
    state.lightboxIdx = -1;
    $("lightbox-modal").classList.add("hidden");
  });
  $("lightbox-prev-btn").addEventListener("click", () => openLightbox(state.lightboxItems, state.lightboxIdx - 1));
  $("lightbox-next-btn").addEventListener("click", () => openLightbox(state.lightboxItems, state.lightboxIdx + 1));

  const exitToDetail = () => {
    const s = readerSeries();
    navigate(s ? seriesHash(s) : "#home");
  };
  $("reader-back-btn").addEventListener("click", exitToDetail);
  $("end-back-btn").addEventListener("click", exitToDetail);
  $("hud-prev-btn").addEventListener("click", () => stepReaderEp(-1));
  $("end-prev-btn").addEventListener("click", () => stepReaderEp(-1));
  $("hud-next-btn").addEventListener("click", () => stepReaderEp(1));
  $("end-next-btn").addEventListener("click", () => stepReaderEp(1));
  $("hud-ep-select").addEventListener("change", (e) => {
    const s = readerSeries();
    const ep = s.episodes[Number(e.target.value)];
    if (ep) navigate(readHash(s, ep));
  });

  $("hud-like-btn").addEventListener("click", () => {
    const s = readerSeries();
    const ep = s.episodes[state.readerEpIdx];
    const k = epKey(s.id, ep.id);
    state.likes[k] = !state.likes[k];
    persist();
    updateReaderActions();
  });

  $("hud-bookmark-btn").addEventListener("click", () => {
    const s = readerSeries();
    const ep = s.episodes[state.readerEpIdx];
    const k = epKey(s.id, ep.id);
    if (state.bookmarks[k]) {
      delete state.bookmarks[k];
      showToast("Episode dihapus dari simpanan");
    } else {
      state.bookmarks[k] = true;
      showToast("Episode disimpan");
    }
    persist();
    updateReaderActions();
  });

  const toggleMode = () => {
    state.readerMode = state.readerMode === "scroll" ? "flip" : "scroll";
    renderReaderStrip();
  };
  $("hud-mode-btn").addEventListener("click", toggleMode);
  $("sheet-mode-btn").addEventListener("click", toggleMode);
  $("hud-autoscroll-btn").addEventListener("click", cycleAutoScroll);
  $("sheet-auto-btn").addEventListener("click", cycleAutoScroll);
  $("hud-audio-btn").addEventListener("click", toggleRainAudio);
  $("sheet-audio-btn").addEventListener("click", toggleRainAudio);

  const cycleDim = () => {
    state.brightnessIdx = (state.brightnessIdx + 1) % state.brightnessSteps.length;
    const pct = state.brightnessSteps[state.brightnessIdx];
    document.documentElement.style.setProperty("--reader-brightness", String(pct / 100));
    $("hud-dim-btn").textContent = `${pct}%`;
    $("sheet-dim-btn").textContent = `Cerah: ${pct}%`;
  };
  $("hud-dim-btn").addEventListener("click", cycleDim);
  $("sheet-dim-btn").addEventListener("click", cycleDim);

  const rThemes = [{ key: "sumi", label: "Gelap" }, { key: "paper", label: "Terang" }, { key: "midnight", label: "Malam" }];
  const cycleReaderTheme = () => {
    const idx = rThemes.findIndex((t) => t.key === state.readerTheme);
    const next = rThemes[(idx + 1) % rThemes.length];
    state.readerTheme = next.key;
    readerView.dataset.theme = next.key;
    $("hud-theme-btn").textContent = next.label;
    $("sheet-theme-btn").textContent = `Latar: ${next.label}`;
  };
  $("hud-theme-btn").addEventListener("click", cycleReaderTheme);
  $("sheet-theme-btn").addEventListener("click", cycleReaderTheme);

  $("hud-settings-btn").addEventListener("click", () => readerSheet.classList.toggle("hidden"));
  $("close-sheet-btn").addEventListener("click", () => readerSheet.classList.add("hidden"));
  $("sheet-share-btn").addEventListener("click", () => {
    const s = readerSeries();
    const ep = s.episodes[state.readerEpIdx];
    copyLink(readHash(s, ep));
  });

  $("flip-prev-page").addEventListener("click", () => {
    if (state.flipPageIdx > 0) {
      state.flipPageIdx--;
      renderReaderStrip();
    }
  });
  $("flip-next-page").addEventListener("click", () => {
    const s = readerSeries();
    const ep = s.episodes[state.readerEpIdx];
    if (state.flipPageIdx < ep.pages.length - 1) {
      state.flipPageIdx++;
      renderReaderStrip();
    }
  });

  document.querySelectorAll("[data-width]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.readerWidth = Number(btn.dataset.width);
      document.documentElement.style.setProperty("--reader-width", `${state.readerWidth}px`);
      document.querySelectorAll("[data-width]").forEach((b) => b.classList.toggle("active", b === btn));
    });
  });

  readerStrip.addEventListener("click", () => {
    readerSheet.classList.add("hidden");
    state.hudHidden = !state.hudHidden;
    readerView.classList.toggle("hud-hidden", state.hudHidden);
  });
  readerView.addEventListener("scroll", updateReadProgress, { passive: true });

  $("note-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const text = $("note-input").value.trim();
    if (!text) return;
    const s = readerSeries();
    const ep = s.episodes[state.readerEpIdx];
    const k = epKey(s.id, ep.id);
    state.comments[k] = state.comments[k] || [];
    const author = ($("comment-name").value || "").trim() || "Pembaca";
    const now = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
    state.comments[k].unshift({ author, text, time: now });
    $("note-input").value = "";
    persist();
    renderComments();
  });

  window.addEventListener("hashchange", () => applyHash(window.location.hash));
  window.addEventListener("keydown", (e) => {
    if (state.lightboxIdx >= 0) {
      if (e.key === "Escape") $("close-lightbox-btn").click();
      else if (e.key === "ArrowLeft") $("lightbox-prev-btn").click();
      else if (e.key === "ArrowRight") $("lightbox-next-btn").click();
      return;
    }
    if (!$("char-modal").classList.contains("hidden") && e.key === "Escape") {
      $("char-modal").classList.add("hidden");
      return;
    }
    if (state.readerOpen) {
      if (document.activeElement && document.activeElement.tagName === "INPUT") return;
      if (e.key === "Escape") exitToDetail();
      else if (e.key.toLowerCase() === "h") {
        state.hudHidden = !state.hudHidden;
        readerView.classList.toggle("hud-hidden", state.hudHidden);
      } else if (e.key === "ArrowLeft") stepReaderEp(-1);
      else if (e.key === "ArrowRight") stepReaderEp(1);
      return;
    }
    if (e.key === "/" && document.activeElement.tagName !== "INPUT") {
      e.preventDefault();
      $("global-search").focus();
    }
  });

  applySiteTheme();
  applyHash(window.location.hash || "#home");
})();
