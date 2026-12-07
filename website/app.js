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
          comments: state.comments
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
    ["home", "browse", "schedule", "library", "detail"].forEach((v) => {
      $(`view-${v}`).classList.toggle("hidden", v !== viewKey);
    });
    const navRoute = viewKey === "detail" ? "browse" : viewKey;
    document.querySelectorAll("[data-route]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.route === navRoute);
    });
    if (viewKey !== "detail") {
      setAccent("#e12637");
      document.title = "Tinta Press — Baca Komik & Webtoon Orisinal";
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

  // ==================== VIEW 1: BERANDA (CINEMATIC HERO + CLEAN GRIDS) ====================
  function renderSpotlight() {
    const picks = [getAllSeries()[0], getAllSeries()[5], getAllSeries()[2]].filter(Boolean);
    const s = picks[state.spotlightIdx % picks.length];
    if (!s) return;

    $("spotlight-card").innerHTML = `
      <div class="hero-bg-blur" style="background-image:url('${s.cover}')"></div>
      <div class="hero-bg-grad"></div>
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
    bindComicCards($("spotlight-card"));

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
    renderHomeResume();
    const grid = $("home-latest-grid");
    grid.innerHTML = getAllSeries().map(comicCardHtml).join("");
    bindComicCards(grid);
    renderHomeDaySchedule();
    renderHomeRanking();
    renderHomeGenres();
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
    const s = getAllSeries()[state.readerSeriesIdx];
    const ep = s && s.episodes[state.readerEpIdx];
    if (!ep) return;

    $("hud-mode-btn").textContent = state.readerMode === "scroll" ? "Scroll" : "Flip";
    $("sheet-mode-btn").textContent = state.readerMode === "scroll" ? "Mode: Scroll" : "Mode: Flip";

    if (state.readerMode === "scroll") {
      $("flip-nav-bar").classList.add("hidden");
      readerStrip.innerHTML = ep.pages.map((src, i) => `<img src="${src}" alt="${titleCase(s.title)} Ep ${ep.number} Hal ${i + 1}" />`).join("");
    } else {
      stopAutoScroll();
      state.flipPageIdx = Math.min(state.flipPageIdx, ep.pages.length - 1);
      readerStrip.innerHTML = `<img src="${ep.pages[state.flipPageIdx]}" alt="${titleCase(s.title)} Ep ${ep.number} Hal ${state.flipPageIdx + 1}" />`;
      $("flip-page-indicator").textContent = `${state.flipPageIdx + 1} / ${ep.pages.length}`;
      $("flip-nav-bar").classList.remove("hidden");
      readerView.scrollTop = 0;
    }
  }

  function updateReaderActions() {
    const s = getAllSeries()[state.readerSeriesIdx];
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
    const s = getAllSeries()[state.readerSeriesIdx];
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

  function openReaderInternal(sIdx, eIdx) {
    stopAutoScroll();
    state.readerSeriesIdx = sIdx;
    state.readerEpIdx = eIdx;
    state.flipPageIdx = 0;
    state.readerOpen = true;
    state.hudHidden = false;
    readerSheet.classList.add("hidden");

    const s = getAllSeries()[sIdx];
    const ep = s && s.episodes[eIdx];
    if (!s || !ep) return;

    setAccent(s.accent || "#e12637");
    document.title = `Ep. ${ep.number} ${titleCase(ep.title)} — ${titleCase(s.title)} | Tinta Press`;
    $("hud-series-name").textContent = titleCase(s.title);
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
      : `Akhir ${titleCase(s.season || "Season 1")} — ${titleCase(s.title)}`;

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
    const s = getAllSeries()[state.readerSeriesIdx];
    const ep = s && s.episodes[state.readerEpIdx];
    if (s && ep && pct > 12) recordHistory(s.id, ep.id, pct);
  }

  function stepReaderEp(delta) {
    const s = getAllSeries()[state.readerSeriesIdx];
    const next = state.readerEpIdx + delta;
    if (s && next >= 0 && next < s.episodes.length) {
      navigate(`#read/${s.id}/${s.episodes[next].id}`);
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
    const s = getAllSeries()[state.readerSeriesIdx];
    navigate(s ? `#comic/${s.id}` : "#home");
  };
  $("reader-back-btn").addEventListener("click", exitToDetail);
  $("end-back-btn").addEventListener("click", exitToDetail);
  $("hud-prev-btn").addEventListener("click", () => stepReaderEp(-1));
  $("end-prev-btn").addEventListener("click", () => stepReaderEp(-1));
  $("hud-next-btn").addEventListener("click", () => stepReaderEp(1));
  $("end-next-btn").addEventListener("click", () => stepReaderEp(1));
  $("hud-ep-select").addEventListener("change", (e) => {
    const s = getAllSeries()[state.readerSeriesIdx];
    const ep = s.episodes[Number(e.target.value)];
    if (ep) navigate(`#read/${s.id}/${ep.id}`);
  });

  $("hud-like-btn").addEventListener("click", () => {
    const s = getAllSeries()[state.readerSeriesIdx];
    const ep = s.episodes[state.readerEpIdx];
    const k = epKey(s.id, ep.id);
    state.likes[k] = !state.likes[k];
    persist();
    updateReaderActions();
  });

  $("hud-bookmark-btn").addEventListener("click", () => {
    const s = getAllSeries()[state.readerSeriesIdx];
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
    const s = getAllSeries()[state.readerSeriesIdx];
    const ep = s.episodes[state.readerEpIdx];
    copyLink(`#read/${s.id}/${ep.id}`);
  });

  $("flip-prev-page").addEventListener("click", () => {
    if (state.flipPageIdx > 0) {
      state.flipPageIdx--;
      renderReaderStrip();
    }
  });
  $("flip-next-page").addEventListener("click", () => {
    const s = getAllSeries()[state.readerSeriesIdx];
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
    const s = getAllSeries()[state.readerSeriesIdx];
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
