/* ==========================================================================
   TintaPress v8: komik orisinal + rak manga (manga-api), satu pembaca.
   Rute: #home | #browse | #komik | #km/<slug> | #kmread/<slug>/<chapter>
         #schedule | #library | #comic/<id> | #read/<id>/<ep>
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
    browseGenre: "all",
    browseSort: "default",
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
    // Manga yang diikuti: slug -> { title, cover, type, seen (jumlah chapter saat terakhir dilihat), total, latest, at }
    kmFollows: saved.kmFollows || {},
    profile: saved.profile || { name: "", since: Date.now() },
    stats: { online: null, today: null, total: null },
    readerExt: null,
    libraryTab: "favorites",
    activeSectorId: "utara",
    readerOpen: false,
    readerSeriesIdx: 0,
    readerEpIdx: 0,
    // Pengaturan baca diingat antar kunjungan (bisa diubah di Profil atau di pembaca)
    readerMode: saved.readerMode === "flip" ? "flip" : "scroll",
    flipPageIdx: 0,
    readerTheme: ["sumi", "paper", "midnight"].includes(saved.readerTheme) ? saved.readerTheme : "sumi",
    readerWidth: [540, 760, 960].includes(saved.readerWidth) ? saved.readerWidth : 760,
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
    { key: "SENIN", label: "Senin", short: "Sen" },
    { key: "SELASA", label: "Selasa", short: "Sel" },
    { key: "RABU", label: "Rabu", short: "Rab" },
    { key: "KAMIS", label: "Kamis", short: "Kam" },
    { key: "JUMAT", label: "Jumat", short: "Jum" },
    { key: "SABTU", label: "Sabtu", short: "Sab" }
  ];

  const READER_THEMES = [
    { key: "sumi", label: "gelap" },
    { key: "paper", label: "kertas" },
    { key: "midnight", label: "biru malam" }
  ];
  const READER_WIDTHS = [
    { px: 540, label: "Sempit" },
    { px: 760, label: "Sedang" },
    { px: 960, label: "Lebar" }
  ];

  // Terapkan pengaturan baca yang tersimpan ke pembaca (latar, lebar, label tombol)
  function applyReaderPrefs() {
    const theme = READER_THEMES.find((t) => t.key === state.readerTheme) || READER_THEMES[0];
    readerView.dataset.theme = theme.key;
    $("hud-theme-btn").textContent = `Latar ${theme.label}`;
    $("sheet-theme-btn").textContent = `Latar: ${theme.label}`;
    document.documentElement.style.setProperty("--reader-width", `${state.readerWidth}px`);
    document.querySelectorAll("#reader-view [data-width]").forEach((b) => {
      const on = Number(b.dataset.width) === state.readerWidth;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", String(on));
    });
  }

  function dayShort(key) {
    const d = DAYS.find((x) => x.key === key);
    return d ? d.short : "Baru";
  }

  // Genre di katalog ditulis "Action · Urban Drama"; tampilkan sebagai daftar biasa
  function genreText(g) {
    return String(g || "")
      .split("·")
      .map((x) => x.trim())
      .filter(Boolean)
      .join(", ");
  }

  // Judul-judul besar di rak manga (slug Komiku, sudah dicek ada)
  const SHELF_SLUGS = ["black-clover-indonesia", "komik-one-piece-indo", "solo-leveling-id", "123213-chainsaw-man", "tokyo卍revengers"];

  const DEFAULT_TITLE = "TintaPress | Komik orisinal & manga bahasa Indonesia";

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
          kmHistory: state.kmHistory,
          kmFollows: state.kmFollows,
          profile: state.profile,
          readerMode: state.readerMode,
          readerTheme: state.readerTheme,
          readerWidth: state.readerWidth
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

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function copyLink(hash) {
    const url = `${window.location.origin}${window.location.pathname}${hash}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(
        () => showToast("Tautan disalin"),
        () => showToast(`Salin tautan ini: ${url}`)
      );
    } else {
      showToast(`Salin tautan ini: ${url}`);
    }
  }

  // Badge Pustaka = jumlah judul yang punya chapter baru; kalau tidak ada, jumlah judul diikuti
  function updateNavCounts() {
    const follows = Object.keys(state.savedSeries).length + Object.keys(state.kmFollows).length;
    const fresh = Object.values(state.kmFollows).filter((f) => f.total > f.seen).length;
    const badge = $("nav-lib-count");
    badge.textContent = String(fresh || follows);
    badge.classList.toggle("is-fresh", fresh > 0);
    badge.title = fresh ? `${fresh} judul punya chapter baru` : `${follows} judul diikuti`;
    badge.classList.toggle("hidden", follows === 0);
    updateProfileButton();
  }

  function profileInitial() {
    const n = (state.profile.name || "").trim();
    return n ? n[0].toUpperCase() : "?";
  }

  function updateProfileButton() {
    $("profile-btn-initial").textContent = profileInitial();
    $("profile-btn").setAttribute("aria-label", state.profile.name ? `Profil ${state.profile.name}` : "Profil kamu");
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

    // Tautan lama ke direktori AniList (#manga, #mal/<id>) sekarang menuju rak manga
    if (h === "#manga" || h.startsWith("#mal/")) {
      history.replaceState(null, "", "#komik");
      applyHash("#komik");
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

    if (h === "#schedule") {
      state.route = "schedule";
      showView("schedule");
      renderSchedulePage();
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }

    if (h === "#library" || h === "#library/history") {
      state.route = "library";
      if (h === "#library/history") state.libraryTab = "history";
      showView("library");
      renderLibraryPage();
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }

    if (h === "#profil") {
      state.route = "profil";
      showView("profil");
      renderProfilePage();
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }

    state.route = "home";
    showView("home");
    renderHomePage();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function showView(viewKey) {
    ["home", "browse", "komik", "km-detail", "schedule", "library", "profil", "detail"].forEach((v) => {
      $(`view-${v}`).classList.toggle("hidden", v !== viewKey);
    });
    const navRoute = viewKey === "detail" ? "browse" : viewKey === "km-detail" ? "komik" : viewKey;
    document.querySelectorAll("[data-route]").forEach((btn) => {
      const on = btn.dataset.route === navRoute;
      btn.classList.toggle("active", on);
      if (btn.classList.contains("nav-tab") || btn.classList.contains("mnav-btn")) {
        if (on) btn.setAttribute("aria-current", "page");
        else btn.removeAttribute("aria-current");
      }
    });
    if (viewKey !== "detail" && viewKey !== "km-detail") document.title = DEFAULT_TITLE;
    updateNavCounts();
  }

  // ==================== REUSABLE MODERN COMIC CARD ====================
  // Kartu sampul komik orisinal. Stempel merah = hari terbit (data katalog).
  function comicCardHtml(s) {
    const lastEp = s.episodes[s.episodes.length - 1];
    return `
      <article class="comic-card" data-open-comic="${s.id}" tabindex="0" aria-label="${escapeHtml(titleCase(s.title))}">
        <div class="comic-thumb">
          <img src="${s.cover}" alt="" width="300" height="420" loading="lazy" />
          ${s.release_day ? `<span class="day-stamp" title="Terbit tiap ${escapeHtml(titleCase(s.release_day))}">${dayShort(s.release_day)}</span>` : ""}
        </div>
        <div class="comic-card-body">
          <h3 class="comic-card-title">${titleCase(s.title)}</h3>
          <span class="comic-card-genre">${escapeHtml(genreText(s.genre).split(",")[0])}</span>
          ${lastEp ? `<span class="comic-card-ep">Ep. ${lastEp.number}: ${titleCase(lastEp.title)}</span>` : ""}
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

  // ==================== VIEW 1: BERANDA ====================
  // Hero = satu halaman manga: panel sampul, panel judul, panel aksi bertekstur
  // screentone, dan panel kecil untuk pindah ke serial sorotan lain.
  function spotlightPicks() {
    return [getAllSeries()[0], getAllSeries()[5], getAllSeries()[2]].filter(Boolean);
  }

  function renderSpotlight() {
    const picks = spotlightPicks();
    const s = picks[state.spotlightIdx % picks.length];
    if (!s) return;
    const others = picks.filter((p) => p !== s);
    const card = $("spotlight-card");

    card.innerHTML = `
      <button type="button" class="panel panel-cover" data-open-comic="${s.id}" aria-label="Buka ${escapeHtml(titleCase(s.title))}">
        <img src="${s.cover}" alt="" width="420" height="600" fetchpriority="high" />
      </button>
      <div class="panel panel-title">
        <p class="spread-meta">${escapeHtml(genreText(s.genre))}</p>
        <h1 class="hero-title">${titleCase(s.title)}</h1>
        ${s.tagline ? `<p class="hero-tagline">${escapeHtml(titleCase(s.tagline))}</p>` : ""}
        <p class="hero-desc">${s.synopsis}</p>
      </div>
      <div class="panel panel-tone">
        <dl class="hero-facts">
          <div><dt>Episode</dt><dd>${s.episodes.length}</dd></div>
          <div><dt>Terbit</dt><dd>Tiap ${titleCase(s.release_day || "Senin")}</dd></div>
        </dl>
        <div class="hero-actions">
          <button type="button" class="btn-primary" id="spot-read-now">Baca episode 1</button>
          <button type="button" class="btn-secondary" data-open-comic="${s.id}">Daftar episode</button>
        </div>
      </div>
      <div class="panel panel-next" role="group" aria-label="Sorotan lain">
        <span class="panel-next-label">Sorotan lain</span>
        ${others
          .map(
            (o) => `
          <button type="button" class="next-pick" data-spot-id="${o.id}">
            <img src="${o.cover}" alt="" width="56" height="78" loading="lazy" />
            <span>${titleCase(o.title)}</span>
          </button>`
          )
          .join("")}
      </div>
    `;

    $("spot-read-now").addEventListener("click", () => navigate(`#read/${s.id}/${s.episodes[0].id}`));
    card.querySelectorAll("[data-spot-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.spotlightIdx = picks.findIndex((p) => p.id === btn.dataset.spotId);
        renderSpotlight();
        const first = card.querySelector(".panel-cover");
        if (first) first.focus();
      });
    });
    bindComicCards(card);
  }

  // Riwayat gabungan: komik orisinal + rak manga, terbaru di depan
  function combinedHistory() {
    const readMap = state.progress.read || {};
    const orig = (state.progress.history || [])
      .map((h) => {
        const s = getAllSeries().find((x) => x.id === h.seriesId);
        if (!s) return null;
        const ep = s.episodes.find((e) => e.id === h.epId) || s.episodes[0];
        return {
          at: h.at || 0,
          title: titleCase(s.title),
          cover: s.cover,
          ep: `Ep. ${ep.number}: ${titleCase(ep.title)}`,
          pct: readMap[epKey(s.id, ep.id)] || 0,
          hash: `#read/${s.id}/${ep.id}`,
          external: false,
          key: `o:${s.id}`
        };
      })
      .filter(Boolean);
    const manga = (state.kmHistory || []).map((h) => ({
      at: h.at || 0,
      title: h.title,
      cover: h.cover,
      ep: h.chTitle,
      pct: readMap[epKey(`km-${h.slug}`, h.chId)] || 0,
      hash: `#kmread/${encodeURIComponent(h.slug)}/${encodeURIComponent(h.chId)}`,
      external: true,
      key: `m:${h.slug}`
    }));
    return orig.concat(manga).sort((a, b) => b.at - a.at);
  }

  function resumeCardHtml(item) {
    return `
      <button type="button" class="resume-card" data-resume-hash="${escapeHtml(item.hash)}">
        <span class="resume-thumb"><img src="${escapeHtml(item.cover)}" alt="" width="56" height="78" loading="lazy"${item.external ? ' referrerpolicy="no-referrer"' : ""} /></span>
        <span class="resume-text">
          <span class="resume-title">${escapeHtml(item.title)}</span>
          <span class="resume-ep">${escapeHtml(item.ep)}</span>
          <span class="mini-bar" aria-hidden="true"><span class="mini-bar-fill" style="width:${Math.max(4, item.pct)}%"></span></span>
          <span class="resume-pct">${item.pct ? `${item.pct}% terbaca` : "Baru dibuka"}</span>
        </span>
      </button>`;
  }

  function bindResume(container) {
    container.querySelectorAll("[data-resume-hash]").forEach((el) => {
      el.addEventListener("click", () => navigate(el.dataset.resumeHash));
    });
  }

  function renderHomeResume() {
    const items = combinedHistory().slice(0, 6);
    const sec = $("home-resume-section");
    sec.classList.toggle("hidden", !items.length);
    if (!items.length) return;
    const strip = $("home-resume-strip");
    strip.innerHTML = items.map(resumeCardHtml).join("");
    bindResume(strip);
  }

  // Jadwal: satu baris per hari, stempel hari + serial + episode terbaru
  function renderHomeDaySchedule() {
    const box = $("home-day-cards");
    box.innerHTML = DAYS.map((d) => {
      const s = getAllSeries().find((x) => x.release_day === d.key);
      if (!s) return "";
      const lastEp = s.episodes[s.episodes.length - 1];
      return `
        <li>
          <button type="button" class="week-row" data-open-comic="${s.id}">
            <span class="day-stamp day-stamp-lg">${d.short}</span>
            <span class="week-text">
              <span class="week-title">${titleCase(s.title)}</span>
              <span class="week-ep">${lastEp ? `Terbaru: Ep. ${lastEp.number}, ${titleCase(lastEp.title)}` : ""}</span>
            </span>
          </button>
        </li>`;
    }).join("");
    bindComicCards(box);
  }

  function renderHomeGenres() {
    const box = $("home-genre-tiles");
    box.innerHTML = GENRES.filter((g) => g.key !== "all")
      .map((g) => {
        const count = getAllSeries().filter((s) => (s.tags || []).includes(g.key)).length;
        return `<button type="button" class="genre-word" data-jump-genre="${g.key}">${g.label}<span class="genre-count">${count}</span></button>`;
      })
      .join("");
    box.querySelectorAll("[data-jump-genre]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.browseGenre = btn.dataset.jumpGenre;
        navigate(`#browse/${state.browseGenre}`);
      });
    });
  }

  // Rak manga di beranda: judul besar dari server manga-api
  async function renderHomeMangaShelf() {
    const row = $("home-manga-row");
    if (!KM_API) {
      row.innerHTML = kmNotConfiguredHtml();
      return;
    }
    row.innerHTML = skeletonCardsHtml(5);
    const results = await Promise.allSettled(SHELF_SLUGS.map((slug) => kmLoadSeries(slug)));
    const list = results.filter((r) => r.status === "fulfilled").map((r) => r.value);
    if (!list.length) {
      row.innerHTML = kmErrorHtml(new Error("Rak manga belum bisa dimuat"));
      const retry = row.querySelector("[data-km-retry]");
      if (retry) retry.addEventListener("click", renderHomeMangaShelf);
      return;
    }
    row.innerHTML = list
      .map((s) => {
        const latest = s.episodes[s.episodes.length - 1];
        return kmCardHtml({ title: s.title, thumb: s.cover, type: s.type, endpoint: s.slug, chapter: latest ? latest.title : "" });
      })
      .join("");
    bindKmCards(row);
  }

  function renderHomePage() {
    renderSpotlight();
    renderHomeResume();
    const grid = $("home-latest-grid");
    grid.innerHTML = getAllSeries().map(comicCardHtml).join("");
    bindComicCards(grid);
    renderHomeMangaShelf();
    renderHomeDaySchedule();
    renderHomeGenres();
  }

  function skeletonCardsHtml(count = 6) {
    return (
      `<span class="sr-only">Memuat...</span>` +
      Array.from({ length: count })
        .map(() => `<div class="skel-card" aria-hidden="true"><div class="skel-box"></div><div class="skel-line"></div><div class="skel-line short"></div></div>`)
        .join("")
    );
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
    terbaru: { label: "Baru update di sumber", path: (p) => `/manga/page/${p}` },
    populer: { label: "Rekomendasi sumber", path: (p) => `/manga/popular/${p}` },
    manhwa: { label: "Manhwa Korea terbaru", path: (p) => `/manhwa/page/${p}` },
    manhua: { label: "Manhua China terbaru", path: (p) => `/manhua/page/${p}` }
  };
  const kmResponseCache = {};

  async function kmFetchOnce(path) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 25000);
    try {
      const res = await fetch(KM_API + path, { signal: ctrl.signal });
      if (!res.ok) {
        const err = new Error(`HTTP ${res.status}`);
        err.retryable = res.status >= 500 || res.status === 429;
        throw err;
      }
      const data = await res.json();
      if (data && data.status === false) {
        const err = new Error(data.message || "Sumber tidak merespons");
        err.retryable = true; // sumber sering gagal sesaat saat cache server masih kosong
        throw err;
      }
      return data;
    } catch (err) {
      if (err.name === "AbortError" || err instanceof TypeError) {
        const e = new Error(err.name === "AbortError" ? "Server manga terlalu lama menjawab" : "Server manga tidak bisa dihubungi");
        e.retryable = true;
        throw e;
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  // Satu kali coba ulang otomatis untuk gangguan sesaat (jaringan, 5xx, sumber lambat)
  async function kmFetch(path) {
    if (!KM_API) throw new Error("API belum diatur");
    if (kmResponseCache[path]) return kmResponseCache[path];
    let data;
    try {
      data = await kmFetchOnce(path);
    } catch (err) {
      if (!err.retryable) throw err;
      await new Promise((r) => setTimeout(r, 1200));
      data = await kmFetchOnce(path);
    }
    kmResponseCache[path] = data;
    return data;
  }

  function kmImg(src, alt, extra = "") {
    const safe = /^https?:\/\//i.test(src || "") ? src : "";
    // Gagal muat: sembunyikan gambar, bingkai panel jadi screentone kosong (.img-missing)
    return `<img src="${escapeHtml(safe)}" alt="${escapeHtml(alt)}" loading="lazy" referrerpolicy="no-referrer" ${extra} onerror="this.style.visibility='hidden';this.parentElement.classList.add('img-missing');" />`;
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
      <div class="state-box">
        <strong>Rak manga belum tersambung</strong>
        <span>Server manga belum diatur. Jalankan folder <code>server/</code> lalu isi alamatnya di <code>website/config.js</code>.</span>
      </div>`;
  }

  function kmErrorHtml(err) {
    return `
      <div class="state-box">
        <strong>Rak manga tidak bisa dimuat</strong>
        <span>${escapeHtml(err && err.message ? err.message : "Server tidak merespons")}. Server manga mungkin sedang mati atau sibuk.</span>
        <button type="button" class="btn-secondary btn-sm" data-km-retry>Muat ulang</button>
      </div>`;
  }

  function kmCardHtml(m) {
    const slug = String(m.endpoint || "").replace(/^\/+|\/+$/g, "");
    if (!slug || !m.title) return "";
    const meta = m.updated_on || m.upload_on || "";
    return `
      <article class="comic-card" data-open-km="${escapeHtml(slug)}" tabindex="0" aria-label="${escapeHtml(m.title)}">
        <div class="comic-thumb">
          ${kmImg(m.thumb, "", 'width="300" height="420"')}
        </div>
        <div class="comic-card-body">
          <h3 class="comic-card-title">${escapeHtml(m.title)}</h3>
          <span class="comic-card-genre">${escapeHtml([m.type, meta].filter(Boolean).join(", "))}</span>
          ${m.chapter ? `<span class="comic-card-ep">${escapeHtml(m.chapter)}</span>` : ""}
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
    if (!box) return;
    const items = combinedHistory().filter((h) => h.external).slice(0, 6);
    if (!items.length || state.kmQuery) {
      box.innerHTML = "";
      box.classList.add("hidden");
      return;
    }
    box.classList.remove("hidden");
    box.innerHTML = `
      <h2 class="km-resume-title">Lanjut baca</h2>
      <div class="resume-strip">${items.map(resumeCardHtml).join("")}</div>`;
    bindResume(box);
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
      sub.textContent = "Manga, manhwa, dan manhua bahasa Indonesia";
      grid.innerHTML = kmNotConfiguredHtml();
      pager.classList.add("hidden");
      return;
    }

    const reqId = (state.kmReqId = (state.kmReqId || 0) + 1);
    grid.innerHTML = skeletonCardsHtml(12);
    pager.classList.toggle("hidden", Boolean(state.kmQuery));
    $("km-page-label").textContent = `Halaman ${state.kmPage}`;
    $("km-prev-page").disabled = state.kmPage <= 1;

    if (state.kmQuery && state.kmQuery.length < 2) {
      sub.textContent = "Ketik minimal 2 huruf";
      grid.innerHTML = `<div class="state-box"><strong>Kata kunci terlalu pendek</strong><span>Ketik minimal 2 huruf judul, misalnya "op" atau "clover".</span></div>`;
      return;
    }

    try {
      let data;
      if (state.kmQuery) {
        sub.textContent = `Mencari "${state.kmQuery}"...`;
        // Tanpa "/" sebelum "?": rewrite Vercel /manga-api/:path* tidak cocok dengan path berakhiran "/"
        data = await kmFetch(`/search?q=${encodeURIComponent(state.kmQuery)}`);
      } else {
        const cat = KM_CATS[state.kmCat] || KM_CATS.terbaru;
        sub.textContent = cat.label;
        data = await kmFetch(cat.path(state.kmPage));
      }
      if (reqId !== state.kmReqId) return;
      const items = (data.manga_list || []).filter((m) => m && m.title && m.endpoint);
      $("km-next-page").disabled = items.length === 0;
      if (state.kmQuery) {
        // fuzzy = server tidak menemukan judul persis, lalu mencari judul yang mirip (salah ketik)
        sub.textContent = !items.length
          ? `Hasil pencarian "${state.kmQuery}"`
          : data.fuzzy
          ? `Tidak ada yang persis "${state.kmQuery}". Ini ${items.length} judul yang mirip.`
          : `${items.length} judul untuk "${state.kmQuery}"`;
      }
      if (!items.length) {
        grid.innerHTML = state.kmQuery
          ? `<div class="state-box"><strong>Tidak ada judul "${escapeHtml(state.kmQuery)}"</strong><span>Coba sebagian judul saja (misalnya "clover" untuk Black Clover), judul asli Jepang/Korea, atau periksa ejaannya.</span></div>`
          : `<div class="state-box"><strong>Halaman ini kosong</strong><span>Kamu sudah sampai ujung daftar. Kembali ke halaman sebelumnya.</span></div>`;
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
      season: "Chapter terbaru",
      type: d.type || "Komik",
      author: d.author || "-",
      status: d.status || "-",
      genres,
      genre: genres.join(", ") || d.type || "",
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
    $("km-ch-count").textContent = "";
    list.innerHTML = "";
    if (!KM_API) {
      grid.innerHTML = kmNotConfiguredHtml();
      return;
    }
    grid.innerHTML = `<div class="state-box state-quiet" role="status">Memuat judul...</div>`;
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
    document.title = `${s.title} | TintaPress`;

    const first = s.episodes[0];
    const latest = s.episodes[s.episodes.length - 1];
    const last = (state.kmHistory || []).find((h) => h.slug === s.slug);
    const lastEp = last && s.episodes.find((e) => e.id === last.chId);

    // Judul diikuti: hitung chapter baru sejak kunjungan terakhir, lalu tandai sudah dilihat
    const follow = state.kmFollows[s.slug];
    const total = s.episodes.length;
    const freshCount = follow && follow.seen ? Math.max(0, total - follow.seen) : 0;
    state.kmFreshFrom = freshCount ? total - freshCount : total;
    if (follow) {
      Object.assign(follow, { title: s.title, cover: s.cover, type: s.type, total, seen: total, latest: latest ? latest.title : "" });
      persist();
      updateNavCounts();
    }

    grid.innerHTML = `
      <div class="detail-poster panel">${kmImg(s.cover, "", 'width="300" height="420"')}</div>
      <div class="detail-info">
        <p class="spread-meta">${escapeHtml([s.type, s.status].filter((x) => x && x !== "-").join(", "))}</p>
        <h1 class="detail-title">${escapeHtml(s.title)}</h1>
        ${s.altTitle ? `<p class="detail-tagline">${escapeHtml(s.altTitle)}</p>` : ""}
        <dl class="fact-row">
          <div><dt>Chapter</dt><dd>${s.episodes.length}</dd></div>
          ${latest ? `<div><dt>Terbaru</dt><dd>${escapeHtml(latest.title)}</dd></div>` : ""}
          ${s.author && s.author !== "-" ? `<div><dt>Kreator</dt><dd>${escapeHtml(s.author)}</dd></div>` : ""}
        </dl>
        ${freshCount ? `<p class="fresh-note"><span class="day-stamp day-stamp-inline">Baru</span>${freshCount} chapter baru sejak terakhir kamu buka judul ini.</p>` : ""}
        ${s.synopsis ? `<p class="detail-synopsis">${escapeHtml(s.synopsis)}</p>` : ""}
        ${s.genres.length ? `<ul class="tag-list" aria-label="Genre">${s.genres.map((g) => `<li>${escapeHtml(g)}</li>`).join("")}</ul>` : ""}
        <div class="detail-actions">
          ${lastEp ? `<button type="button" class="btn-primary" data-km-go="${escapeHtml(lastEp.id)}">Lanjut ${escapeHtml(lastEp.title)}</button>` : ""}
          ${first ? `<button type="button" class="${lastEp ? "btn-secondary" : "btn-primary"}" data-km-go="${escapeHtml(first.id)}">Baca dari ${escapeHtml(first.title)}</button>` : ""}
          ${latest && latest !== first ? `<button type="button" class="btn-secondary" data-km-go="${escapeHtml(latest.id)}">Baca ${escapeHtml(latest.title)}</button>` : ""}
          <button type="button" class="btn-secondary" id="km-follow-btn" aria-pressed="${Boolean(follow)}">${follow ? "Diikuti" : "Ikuti judul ini"}</button>
        </div>
      </div>`;
    grid.querySelectorAll("[data-km-go]").forEach((b) => {
      b.addEventListener("click", () => navigate(`#kmread/${encodeURIComponent(s.slug)}/${encodeURIComponent(b.dataset.kmGo)}`));
    });
    $("km-follow-btn").addEventListener("click", () => {
      const btn = $("km-follow-btn");
      if (state.kmFollows[s.slug]) {
        delete state.kmFollows[s.slug];
        showToast(`Berhenti mengikuti ${s.title}`);
      } else {
        state.kmFollows[s.slug] = { title: s.title, cover: s.cover, type: s.type, total, seen: total, latest: latest ? latest.title : "", at: Date.now() };
        showToast(`${s.title} masuk Pustaka. Chapter baru akan ditandai.`);
      }
      const on = Boolean(state.kmFollows[s.slug]);
      btn.textContent = on ? "Diikuti" : "Ikuti judul ini";
      btn.setAttribute("aria-pressed", String(on));
      persist();
      updateNavCounts();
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
    $("km-ch-count").textContent = `${s.episodes.length} chapter`;
    if (!s.episodes.length) {
      list.innerHTML = `<div class="state-box"><strong>Belum ada chapter</strong><span>Sumber belum mengunggah chapter untuk judul ini.</span></div>`;
      return;
    }
    if (!eps.length) {
      list.innerHTML = `<div class="state-box"><strong>Chapter ${escapeHtml(state.kmChFilter)} tidak ada</strong><span>Coba nomor lain. Judul ini punya chapter ${escapeHtml(s.episodes[0].number)} sampai ${escapeHtml(s.episodes[s.episodes.length - 1].number)}.</span></div>`;
      return;
    }
    const freshFrom = typeof state.kmFreshFrom === "number" ? state.kmFreshFrom : s.episodes.length;
    list.innerHTML = eps
      .map((e) => {
        const pct = readMap[epKey(s.id, e.id)];
        const isFresh = s.episodes.indexOf(e) >= freshFrom;
        return `
        <button type="button" class="km-ch-row${pct ? " is-read" : ""}" data-km-ch="${escapeHtml(e.id)}">
          <span class="km-ch-title">${escapeHtml(e.title)}${isFresh ? ` <span class="day-stamp day-stamp-inline">Baru</span>` : ""}</span>
          <span class="km-ch-state">${pct ? "Sudah dibaca" : "Baca"}</span>
        </button>`;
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

  // ==================== JUDUL DIIKUTI: CEK CHAPTER BARU ====================
  // Sekali per sesi, ambil detail tiap judul yang diikuti (maks. 3 sekaligus) dan
  // perbarui jumlah chapter-nya. Selisih dengan "seen" = chapter baru.
  let followRefreshDone = false;
  async function refreshFollowUpdates() {
    if (followRefreshDone || !KM_API) return;
    followRefreshDone = true;
    const slugs = Object.keys(state.kmFollows);
    let changed = false;
    for (let i = 0; i < slugs.length; i += 3) {
      const batch = slugs.slice(i, i + 3);
      const results = await Promise.allSettled(batch.map((slug) => kmLoadSeries(slug)));
      results.forEach((r, j) => {
        const f = state.kmFollows[batch[j]];
        if (r.status !== "fulfilled" || !f) return;
        const s = r.value;
        const latest = s.episodes[s.episodes.length - 1];
        if (f.total !== s.episodes.length) changed = true;
        f.total = s.episodes.length;
        f.latest = latest ? latest.title : f.latest;
        f.cover = s.cover || f.cover;
        if (!f.seen) f.seen = f.total;
      });
    }
    if (changed) {
      persist();
      updateNavCounts();
      if (state.route === "library" && state.libraryTab === "favorites") renderLibraryPage();
    }
  }

  // ==================== PEMBACA ONLINE (data nyata dari server) ====================
  // Id acak per browser, bukan data pribadi. Dikirim tiap 45 detik selama tab terlihat.
  function visitorId() {
    try {
      let id = localStorage.getItem("tintapress_vid");
      if (!id || !/^[a-z0-9-]{12,40}$/.test(id)) {
        id = (crypto.randomUUID ? crypto.randomUUID() : `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`).toLowerCase();
        localStorage.setItem("tintapress_vid", id);
      }
      return id;
    } catch {
      return "";
    }
  }

  const fmtNum = (n) => Number(n).toLocaleString("id-ID");

  function renderReaderStats() {
    const st = state.stats;
    const ok = typeof st.online === "number";
    $("online-chip").classList.toggle("hidden", !ok);
    $("readers-strip").classList.toggle("hidden", !ok);
    if (!ok) return;
    $("online-chip-num").textContent = fmtNum(st.online);
    const since = st.since ? new Date(st.since).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "";
    $("readers-strip-text").textContent = `${fmtNum(st.online)} sedang online, ${fmtNum(st.today)} pengunjung hari ini, ${fmtNum(st.total)} pengunjung sejak ${since}.`;
    if (state.route === "profil") renderProfileReaders();
  }

  async function pingPresence() {
    if (!KM_API || document.visibilityState === "hidden") return;
    const id = visitorId();
    try {
      const res = await fetch(`${KM_API}/presence?id=${encodeURIComponent(id)}`, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const d = await res.json();
      if (!d || typeof d.online !== "number") throw new Error("format");
      state.stats = { online: d.online, today: d.today, total: d.total, since: d.since };
    } catch {
      // Server lama (belum punya /presence) atau mati: sembunyikan angka, jangan tebak
      state.stats = { online: null, today: null, total: null };
    }
    renderReaderStats();
  }

  // ==================== PROFIL ====================
  function readingStats() {
    const read = state.progress.read || {};
    const keys = Object.keys(read);
    const opened = keys.length;
    const finished = keys.filter((k) => read[k] >= 80).length;
    const mangaOpened = keys.filter((k) => k.startsWith("km-")).length;
    const follows = Object.keys(state.savedSeries).length + Object.keys(state.kmFollows).length;
    const saved = Object.keys(state.bookmarks).filter((k) => state.bookmarks[k]).length;
    const mine = new Set([state.profile.name || "", "Pembaca"].filter(Boolean));
    const comments = Object.values(state.comments).reduce((n, list) => n + (list || []).filter((c) => mine.has(c.author)).length, 0);
    return [
      { label: "Episode & chapter dibuka", value: opened },
      { label: "Selesai dibaca (80% ke atas)", value: finished },
      { label: "Di antaranya chapter manga", value: mangaOpened },
      { label: "Judul diikuti", value: follows },
      { label: "Episode disimpan", value: saved },
      { label: "Komentar ditulis", value: comments }
    ];
  }

  function renderProfileReaders() {
    const box = $("profile-readers");
    const st = state.stats;
    if (typeof st.online !== "number") {
      box.innerHTML = `<div class="state-box state-quiet"><span>Jumlah pembaca belum tersedia. Angka ini muncul setelah server manga terhubung.</span></div>`;
      return;
    }
    const since = st.since ? new Date(st.since).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "";
    box.innerHTML = [
      { label: "Sedang online", value: st.online, live: true },
      { label: "Pengunjung hari ini", value: st.today },
      { label: `Pengunjung sejak ${since}`, value: st.total }
    ]
      .map((x) => `<div class="stat-cell"><dt>${x.live ? '<span class="live-dot" aria-hidden="true"></span>' : ""}${escapeHtml(x.label)}</dt><dd>${fmtNum(x.value)}</dd></div>`)
      .join("");
  }

  function prefGroupHtml(label, name, options, current) {
    return `
      <fieldset class="pref-row">
        <legend class="field-label">${label}</legend>
        <div class="seg" role="radiogroup" aria-label="${label}">
          ${options
            .map(
              (o) => `<button type="button" class="seg-btn${String(o.value) === String(current) ? " active" : ""}" role="radio" aria-checked="${String(o.value) === String(current)}" data-pref="${name}" data-val="${o.value}">${o.label}</button>`
            )
            .join("")}
        </div>
      </fieldset>`;
  }

  function renderProfilePage() {
    const name = state.profile.name || "";
    $("profile-initial").textContent = profileInitial();
    $("profile-title").textContent = name || "Pembaca TintaPress";
    $("profile-name-input").value = name;
    const since = new Date(state.profile.since || Date.now()).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
    $("profile-since").textContent = `Membaca di perangkat ini sejak ${since}`;
    document.title = `Profil | TintaPress`;

    $("profile-stats").innerHTML = readingStats()
      .map((x) => `<div class="stat-cell"><dt>${escapeHtml(x.label)}</dt><dd>${fmtNum(x.value)}</dd></div>`)
      .join("");

    $("profile-prefs").innerHTML =
      prefGroupHtml("Mode baca", "readerMode", [{ value: "scroll", label: "Gulir" }, { value: "flip", label: "Per halaman" }], state.readerMode) +
      prefGroupHtml("Latar pembaca", "readerTheme", READER_THEMES.map((t) => ({ value: t.key, label: t.label[0].toUpperCase() + t.label.slice(1) })), state.readerTheme) +
      prefGroupHtml("Lebar halaman", "readerWidth", READER_WIDTHS.map((w) => ({ value: w.px, label: w.label })), state.readerWidth) +
      prefGroupHtml("Tampilan situs", "siteTheme", [{ value: "light", label: "Terang" }, { value: "dark", label: "Malam" }], state.siteTheme);

    $("profile-prefs").querySelectorAll("[data-pref]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.pref;
        const val = btn.dataset.val;
        if (key === "readerWidth") state.readerWidth = Number(val);
        else if (key === "siteTheme") {
          state.siteTheme = val;
          applySiteTheme();
        } else state[key] = val;
        persist();
        applyReaderPrefs();
        renderProfilePage();
        const again = $("profile-prefs").querySelector(`[data-pref="${key}"][data-val="${val}"]`);
        if (again) again.focus();
      });
    });

    renderProfileReaders();
    const wipe = $("wipe-data-btn");
    wipe.dataset.armed = "";
    wipe.textContent = "Hapus semua data";
  }

  // Cadangan: semua data lokal dalam satu file JSON
  function exportData() {
    const payload = {
      app: "tintapress",
      version: 1,
      exportedAt: new Date().toISOString(),
      data: JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}")
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `tintapress-cadangan-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    showToast("Cadangan diunduh");
  }

  function importData(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""));
        const data = parsed && parsed.app === "tintapress" ? parsed.data : null;
        if (!data || typeof data !== "object") throw new Error("bukan cadangan TintaPress");
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        showToast("Cadangan dipulihkan. Memuat ulang...");
        setTimeout(() => window.location.reload(), 700);
      } catch (err) {
        showToast(`File tidak bisa dipakai: ${err.message}`);
      }
    };
    reader.onerror = () => showToast("File tidak bisa dibaca");
    reader.readAsText(file);
  }

  // ==================== VIEW 2: JELAJAH ====================
  function renderBrowsePage() {
    const pills = $("browse-genre-pills");
    pills.innerHTML = GENRES.map(
      (g) => `<button type="button" class="chip ${state.browseGenre === g.key ? "active" : ""}" data-bgenre="${g.key}" aria-pressed="${state.browseGenre === g.key}">${g.label}</button>`
    ).join("");
    pills.querySelectorAll("[data-bgenre]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.browseGenre = btn.dataset.bgenre;
        renderBrowsePage();
      });
    });

    let items = getAllSeries().filter((s) => state.browseGenre === "all" || (s.tags || []).includes(state.browseGenre));
    if (state.browseSort === "az") items = items.slice().sort((a, b) => a.title.localeCompare(b.title));
    else if (state.browseSort === "eps") items = items.slice().sort((a, b) => b.episodes.length - a.episodes.length);

    const total = getAllSeries().length;
    $("browse-stats").textContent = items.length === total ? `${total} serial` : `${items.length} dari ${total} serial`;
    const grid = $("browse-grid");
    grid.innerHTML = items.length
      ? items.map(comicCardHtml).join("")
      : `<div class="state-box"><strong>Belum ada serial di genre ini</strong><span>Pilih genre lain atau tampilkan semua.</span></div>`;
    bindComicCards(grid);
  }

  // ==================== VIEW 3: JADWAL PENUH ====================
  function renderSchedulePage() {
    const grid = $("schedule-full-grid");
    grid.innerHTML = DAYS.map((d) => {
      const list = getAllSeries().filter((s) => s.release_day === d.key);
      return `
        <section class="sched-col" aria-label="${d.label}">
          <h2 class="sched-day-head"><span class="day-stamp day-stamp-lg" aria-hidden="true">${d.short}</span>${d.label}</h2>
          ${
            list.length
              ? list
                  .map(
                    (s) => `
            <button type="button" class="sched-item" data-open-comic="${s.id}">
              <span class="sched-thumb"><img src="${s.cover}" alt="" width="300" height="420" loading="lazy" /></span>
              <span class="sched-title">${titleCase(s.title)}</span>
              <span class="sched-meta">${escapeHtml(genreText(s.genre))}, ${s.episodes.length} episode</span>
            </button>`
                  )
                  .join("")
              : `<p class="sched-empty">Tidak ada rilis.</p>`
          }
        </section>`;
    }).join("");
    bindComicCards(grid);
  }

  // ==================== VIEW 4: PUSTAKA ====================
  function renderLibraryPage() {
    $("library-tabs").querySelectorAll("[data-lib-tab]").forEach((btn) => {
      const on = btn.dataset.libTab === state.libraryTab;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-pressed", String(on));
    });

    const box = $("library-content");
    const empty = (title, body) => `<div class="state-box"><strong>${title}</strong><span>${body}</span></div>`;

    if (state.libraryTab === "favorites") {
      const favs = getAllSeries().filter((s) => state.savedSeries[s.id]);
      // Manga diikuti: yang punya chapter baru tampil paling depan
      const follows = Object.entries(state.kmFollows)
        .map(([slug, f]) => ({ slug, ...f, fresh: Math.max(0, (f.total || 0) - (f.seen || 0)) }))
        .sort((a, b) => b.fresh - a.fresh || (b.at || 0) - (a.at || 0));
      if (!favs.length && !follows.length) {
        box.innerHTML = empty("Belum ada judul yang diikuti", "Buka komik orisinal lalu tekan Simpan ke pustaka, atau buka manga lalu tekan Ikuti judul ini. Chapter barunya akan ditandai di sini.");
        return;
      }
      box.innerHTML = `
        ${
          follows.length
            ? `<h2 class="lib-sub">Manga diikuti</h2>
               <div class="comic-grid">${follows
                 .map(
                   (f) => `
                <article class="comic-card" data-open-km="${escapeHtml(f.slug)}" tabindex="0" aria-label="${escapeHtml(f.title)}${f.fresh ? `, ${f.fresh} chapter baru` : ""}">
                  <div class="comic-thumb">
                    ${kmImg(f.cover, "", 'width="300" height="420"')}
                    ${f.fresh ? `<span class="day-stamp">+${f.fresh} baru</span>` : ""}
                  </div>
                  <div class="comic-card-body">
                    <h3 class="comic-card-title">${escapeHtml(f.title)}</h3>
                    <span class="comic-card-genre">${escapeHtml(f.type || "Manga")}</span>
                    ${f.latest ? `<span class="comic-card-ep">${escapeHtml(f.latest)}</span>` : ""}
                  </div>
                </article>`
                 )
                 .join("")}</div>`
            : ""
        }
        ${favs.length ? `<h2 class="lib-sub">Komik orisinal</h2><div class="comic-grid">${favs.map(comicCardHtml).join("")}</div>` : ""}`;
      bindComicCards(box);
      bindKmCards(box);
      refreshFollowUpdates();
      return;
    }

    if (state.libraryTab === "history") {
      const items = combinedHistory();
      if (!items.length) {
        box.innerHTML = empty("Riwayat masih kosong", "Episode dan chapter yang kamu buka akan muncul di sini, dikelompokkan per hari.");
        return;
      }
      // Kelompokkan per hari baca (tanggal lokal perangkat)
      const dayStart = (t) => {
        const d = new Date(t);
        d.setHours(0, 0, 0, 0);
        return d.getTime();
      };
      const today0 = dayStart(Date.now());
      const groupOf = (at) => {
        const diff = Math.round((today0 - dayStart(at || 0)) / 86400000);
        if (diff <= 0) return "Hari ini";
        if (diff === 1) return "Kemarin";
        if (diff < 7) return "Minggu ini";
        return "Lebih lama";
      };
      const groups = [];
      items.forEach((it) => {
        const g = groupOf(it.at);
        let bucket = groups.find((x) => x.label === g);
        if (!bucket) groups.push((bucket = { label: g, items: [] }));
        bucket.items.push(it);
      });
      box.innerHTML = groups
        .map(
          (g) => `
          <section class="history-group" aria-label="${g.label}">
            <h2 class="lib-sub">${g.label}</h2>
            <div class="resume-grid">${g.items
              .map(
                (it) => `<div class="history-item">${resumeCardHtml(it)}<button type="button" class="history-remove" data-forget="${escapeHtml(it.key)}" aria-label="Hapus ${escapeHtml(it.title)} dari riwayat">Hapus</button></div>`
              )
              .join("")}</div>
          </section>`
        )
        .join("");
      bindResume(box);
      box.querySelectorAll("[data-forget]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const [kind, id] = [btn.dataset.forget.slice(0, 1), btn.dataset.forget.slice(2)];
          if (kind === "o") state.progress.history = (state.progress.history || []).filter((h) => h.seriesId !== id);
          else state.kmHistory = (state.kmHistory || []).filter((h) => h.slug !== id);
          persist();
          showToast("Dihapus dari riwayat");
          renderLibraryPage();
        });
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
      box.innerHTML = empty("Belum ada episode disimpan", "Tekan Simpan di daftar episode atau di pembaca untuk menandai episode.");
      return;
    }
    box.innerHTML = `<div class="chapter-list">${bms
      .map(
        ({ s, ep }) => `
        <button type="button" class="ch-row ch-row-compact" data-bm-read="${s.id}/${ep.id}">
          <span class="ch-thumb"><img src="${ep.thumb || s.cover}" alt="" width="160" height="108" loading="lazy" /></span>
          <span class="ch-info">
            <span class="ch-num">Ep. ${ep.number}</span>
            <span class="ch-title">${titleCase(s.title)}: ${titleCase(ep.title)}</span>
            <span class="ch-meta">${escapeHtml([ep.time_of_day, ep.read_time].filter(Boolean).join(", "))}</span>
          </span>
        </button>
      `
      )
      .join("")}</div>`;
    box.querySelectorAll("[data-bm-read]").forEach((row) => {
      row.addEventListener("click", () => navigate(`#read/${row.dataset.bmRead}`));
    });
  }

  // ==================== VIEW 5: HALAMAN DETAIL KOMIK ====================
  function renderDetailPage() {
    const s = findSeries(state.detailSeriesId);
    if (!s) return;

    document.title = `${titleCase(s.title)} | TintaPress`;
    $("detail-crumb-text").textContent = genreText(s.genre);

    const isFav = Boolean(state.savedSeries[s.id]);
    const lastHist = (state.progress.history || []).find((h) => h.seriesId === s.id);
    const resumeEp = lastHist ? s.episodes.find((e) => e.id === lastHist.epId) : null;
    const primaryEp = resumeEp || s.episodes[0];
    const primaryLabel = resumeEp ? `Lanjut episode ${resumeEp.number}` : `Baca episode 1`;

    $("detail-hero-grid").innerHTML = `
      <div class="detail-poster panel">
        <img src="${s.cover}" alt="" width="300" height="420" />
      </div>
      <div class="detail-info">
        <p class="spread-meta">Orisinal TintaPress, ${titleCase(s.season || "Season 1")}</p>
        <h1 class="detail-title">${titleCase(s.title)}</h1>
        ${s.tagline ? `<p class="detail-tagline">${titleCase(s.tagline)}</p>` : ""}
        <dl class="fact-row">
          <div><dt>Episode</dt><dd>${s.episodes.length}</dd></div>
          <div><dt>Terbit</dt><dd>Tiap ${titleCase(s.release_day || "Senin")}, 20.00 WIB</dd></div>
          <div><dt>Harga</dt><dd>Gratis</dd></div>
        </dl>
        <p class="detail-synopsis">${s.synopsis}</p>
        <div class="detail-actions">
          <button type="button" class="btn-primary" id="detail-primary-read">${primaryLabel}</button>
          <button type="button" class="btn-secondary" id="detail-fav-btn" aria-pressed="${isFav}">${isFav ? "Ada di pustaka" : "Simpan ke pustaka"}</button>
          <button type="button" class="btn-secondary" id="detail-share-btn">Salin tautan</button>
          ${primaryEp.pdf ? `<a href="${primaryEp.pdf}" target="_blank" rel="noopener" class="btn-secondary">PDF episode ${primaryEp.number}</a>` : ""}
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

    $("detail-tabs").querySelectorAll("[data-dtab]").forEach((btn) => {
      btn.setAttribute("aria-selected", String(btn.dataset.dtab === state.detailTab));
    });
    $("chapter-count-note").textContent = `${s.episodes.length} episode, semuanya gratis`;
    $("chapter-sort-btn").textContent = state.chapterDesc ? "Terbaru dulu" : "Episode 1 dulu";

    const eps = state.chapterDesc ? s.episodes.slice().reverse() : s.episodes.slice();
    const readMap = state.progress.read || {};
    const chList = $("detail-chapter-list");
    chList.innerHTML = eps
      .map((ep) => {
        const k = epKey(s.id, ep.id);
        const isSaved = Boolean(state.bookmarks[k]);
        const isLiked = Boolean(state.likes[k]);
        const readPct = readMap[k] || 0;
        const progress =
          readPct >= 80 ? `<span class="ch-progress is-done">Selesai dibaca</span>` : readPct > 5 ? `<span class="ch-progress">${readPct}% terbaca</span>` : "";
        return `
          <article class="ch-row" data-read-ep="${s.id}/${ep.id}">
            <button type="button" class="ch-open" data-open-ep="${s.id}/${ep.id}" aria-label="Baca episode ${ep.number}: ${escapeHtml(titleCase(ep.title))}">
              <span class="ch-thumb"><img src="${ep.thumb || s.cover}" alt="" width="160" height="108" loading="lazy" /></span>
              <span class="ch-info">
                <span class="ch-num">Ep. ${ep.number}</span>
                <span class="ch-title">${titleCase(ep.title)}</span>
                ${ep.summary ? `<span class="ch-sum">${ep.summary}</span>` : ""}
                <span class="ch-meta">${escapeHtml([ep.time_of_day, ep.read_time || "3 mnt baca", `${ep.pages.length} halaman`].filter(Boolean).join(", "))}</span>
                ${progress}
              </span>
            </button>
            <div class="ch-actions">
              <button type="button" class="ep-star-btn ${isLiked ? "saved" : ""}" data-ch-like="${ep.id}" aria-pressed="${isLiked}">${isLiked ? "Disukai" : "Suka"}</button>
              <button type="button" class="ep-star-btn ${isSaved ? "saved" : ""}" data-ch-star="${ep.id}" aria-pressed="${isSaved}">${isSaved ? "Disimpan" : "Simpan"}</button>
              ${ep.pdf ? `<a href="${ep.pdf}" target="_blank" rel="noopener" class="ep-pdf-btn">PDF</a>` : ""}
            </div>
          </article>
        `;
      })
      .join("");

    chList.querySelectorAll("[data-open-ep]").forEach((btn) => {
      btn.addEventListener("click", () => navigate(`#read/${btn.dataset.openEp}`));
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
        <button type="button" class="char-card" data-char-i="${idx}">
          <span class="char-portrait">
            <img src="${c.portrait}" alt="" width="250" height="300" loading="lazy" />
            <span class="char-sector">${titleCase(c.sector)}</span>
          </span>
          <span class="char-body">
            <span class="char-name">${titleCase(c.name)}</span>
            <span class="char-alias">${titleCase(c.alias.replace(/\s*\/\/\s*/g, ", "))}</span>
            <span class="char-bio">${c.bio}</span>
          </span>
        </button>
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
      // Node peta: tombol SVG yang bisa difokus (Tab) dan dipilih dengan Enter/Spasi
      const nodes = [
        { id: "utara", n: 1, label: "Blok Utara", x: 119, y: 97, lx: 26, ly: 5, anchor: "start" },
        { id: "bengkel", n: 2, label: "Bengkel Tua", x: 191, y: 320, lx: 26, ly: 5, anchor: "start" },
        { id: "peron4", n: 3, label: "Peron 4", x: 402, y: 201, lx: 26, ly: 5, anchor: "start" },
        { id: "menara", n: 4, label: "Menara Baja", x: 551, y: 97, lx: 0, ly: 44, anchor: "middle", boss: true }
      ];
      worldHtml += `
        <div class="map-layout">
          <figure class="map-canvas-box panel">
            <figcaption class="map-header-tag">Peta kawasan ${titleCase(s.title)}</figcaption>
            <svg viewBox="0 0 640 420" class="sector-svg" role="group" aria-label="Peta kawasan, pilih salah satu sektor">
              <rect width="640" height="420" class="map-paper" />
              <path d="M 30 355 Q 170 320 265 250 T 465 160 L 585 95" class="map-road" />
              <path d="M 30 355 Q 170 320 265 250 T 465 160 L 585 95" class="map-road-line" />
              ${nodes
                .map(
                  (nd) => `<g class="map-node ${sec.id === nd.id ? "active" : ""}" data-sec="${nd.id}" transform="translate(${nd.x}, ${nd.y})" tabindex="0" role="button" aria-pressed="${sec.id === nd.id}" aria-label="Sektor ${nd.n}, ${nd.label}"><circle r="${nd.boss ? 18 : 16}" class="node-core${nd.boss ? " node-boss" : ""}"/><text y="5" text-anchor="middle" class="node-num">${nd.n}</text><text x="${nd.lx}" y="${nd.ly}" text-anchor="${nd.anchor}" class="node-label">${nd.label}</text></g>`
                )
                .join("")}
            </svg>
          </figure>
          <aside class="sector-inspector">
            <div>
              <span class="spread-meta">${titleCase(sec.code)}, ancaman ${String(sec.threat || "").toLowerCase()}</span>
              <h3 class="sector-name">${titleCase(sec.name)}</h3>
              <div class="sector-loc">${sec.location}</div>
            </div>
            <p class="sector-desc">${sec.desc}</p>
            <p class="sector-ruler"><strong>Penguasa:</strong> ${titleCase(sec.ruler)}</p>
            <button type="button" class="btn-primary" id="world-read-sec">Baca ${sec.epLabel}</button>
          </aside>
        </div>
      `;
    }

    const galItems = s.gallery && s.gallery.length
      ? s.gallery
      : [{ title: `Sampul ${titleCase(s.title)}`, tag: genreText(s.genre), src: s.cover, note: s.synopsis }];

    worldHtml += `
      <div class="gallery-grid">
        ${galItems
          .map(
            (g, i) => `
          <button type="button" class="gal-card" data-wgal="${i}">
            <span class="gal-img-wrap"><img src="${g.src}" alt="" width="400" height="260" loading="lazy" /></span>
            <span class="gal-cap"><span class="gal-tag">${genreText(g.tag)}</span><span class="gal-title">${titleCase(g.title)}</span></span>
          </button>
        `
          )
          .join("")}
      </div>
    `;
    worldBox.innerHTML = worldHtml;

    worldBox.querySelectorAll("[data-sec]").forEach((node) => {
      const pick = () => {
        state.activeSectorId = node.dataset.sec;
        renderDetailTabs(s);
        const again = worldBox.querySelector(`[data-sec="${node.dataset.sec}"]`);
        if (again) again.focus();
      };
      node.addEventListener("click", pick);
      node.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          pick();
        }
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
      <div class="char-modal-media"><img src="${c.portrait}" alt="Potret ${escapeHtml(titleCase(c.name))}" width="280" height="380" /><span class="char-sector">${titleCase(c.sector)}</span></div>
      <div class="char-modal-content">
        <div>
          ${c.age ? `<span class="spread-meta">${escapeHtml(String(c.age))}</span>` : ""}
          <h2 id="char-modal-name" class="char-modal-name">${titleCase(c.name)}</h2>
          <div class="char-alias">${titleCase(c.alias.replace(/\s*\/\/\s*/g, ", "))}</div>
        </div>
        <blockquote class="char-quote-box">${c.quote}</blockquote>
        <p class="char-modal-bio">${c.bio}</p>
        ${c.style ? `<p class="char-modal-style"><strong>Gaya bertarung:</strong> ${c.style}</p>` : ""}
        <div class="stat-list">${statsHtml}</div>
        <div><button type="button" class="btn-primary" id="char-modal-read">Baca debutnya di episode ${(c.debutEp || 0) + 1}</button></div>
      </div>
    `;
    $("char-modal-read").addEventListener("click", () => {
      $("char-modal").classList.add("hidden");
      const targetEp = s.episodes[c.debutEp || 0] || s.episodes[0];
      navigate(`#read/${s.id}/${targetEp.id}`);
    });
    $("char-modal").classList.remove("hidden");
    $("close-char-btn").focus();
  }

  function openLightbox(items, idx) {
    state.lightboxItems = items;
    state.lightboxIdx = (idx + items.length) % items.length;
    const item = items[state.lightboxIdx];
    $("lightbox-img").src = item.src;
    $("lightbox-img").alt = titleCase(item.title);
    $("lightbox-tag").textContent = `${genreText(item.tag)}, gambar ${state.lightboxIdx + 1} dari ${items.length}`;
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
      const raw = e.target.value.trim();
      const hits = [];
      getAllSeries().forEach((s, sIdx) => {
        if (s.title.toLowerCase().includes(q) || s.genre.toLowerCase().includes(q)) {
          hits.push({ type: "Komik orisinal", title: titleCase(s.title), action: () => navigate(`#comic/${s.id}`) });
        }
        s.episodes.forEach((ep) => {
          if (ep.title.toLowerCase().includes(q) || (ep.summary || "").toLowerCase().includes(q)) {
            hits.push({ type: `Episode ${ep.number}, ${titleCase(s.title)}`, title: titleCase(ep.title), action: () => navigate(`#read/${s.id}/${ep.id}`) });
          }
        });
        (s.characters || []).forEach((c, cIdx) => {
          if (c.name.toLowerCase().includes(q)) {
            hits.push({ type: `Tokoh di ${titleCase(s.title)}`, title: titleCase(c.name), action: () => openCharModal(sIdx, cIdx) });
          }
        });
      });
      const shown = hits.slice(0, 6);
      // Selalu tawarkan pencarian di rak manga untuk kata kunci yang sama
      shown.push({
        type: "Rak manga",
        title: `Cari "${raw}" di rak manga`,
        action: () => {
          state.kmQuery = raw;
          state.kmPage = 1;
          $("km-search").value = raw;
          navigate("#komik");
        }
      });

      dropEl.innerHTML =
        (hits.length ? "" : `<p class="search-none">Tidak ada komik orisinal yang cocok.</p>`) +
        shown
          .map((h, i) => `<button type="button" class="search-item" data-hit="${i}"><span class="search-item-type">${escapeHtml(h.type)}</span><span class="search-item-title">${escapeHtml(h.title)}</span></button>`)
          .join("");
      dropEl.querySelectorAll("[data-hit]").forEach((btn) => {
        btn.addEventListener("click", () => {
          dropEl.classList.add("hidden");
          inputEl.value = "";
          $("mobile-search-bar").classList.add("hidden");
          shown[Number(btn.dataset.hit)].action();
        });
      });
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
      $("hud-audio-btn").textContent = state.rainOn ? "Matikan hujan" : "Suara hujan";
      $("sheet-audio-btn").textContent = state.rainOn ? "Suara hujan: nyala" : "Suara hujan: mati";
      $("hud-audio-btn").setAttribute("aria-pressed", String(state.rainOn));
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
    $("hud-autoscroll-btn").textContent = "Gulir otomatis";
    $("sheet-auto-btn").textContent = "Gulir otomatis";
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
    // Tiap tekan menaikkan kecepatan; tekan keempat menghentikan gulir otomatis
    const lbl = state.autoScrollSpeed === 3 ? "Kecepatan 3x (tekan untuk berhenti)" : `Kecepatan ${state.autoScrollSpeed}x`;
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

    $("hud-mode-btn").textContent = state.readerMode === "scroll" ? "Gulir" : "Per halaman";
    $("sheet-mode-btn").textContent = state.readerMode === "scroll" ? "Mode: gulir" : "Mode: per halaman";

    if (state.readerMode === "scroll") {
      $("flip-nav-bar").classList.add("hidden");
      readerStrip.innerHTML = ep.pages
        .map((src, i) => {
          // Sumber online: jangan kirim Referer (hotlink) & muat malas setelah 2 halaman pertama
          const extra = s.external ? ` referrerpolicy="no-referrer"${i > 1 ? ' loading="lazy" decoding="async"' : ""}` : "";
          return `<img src="${escapeHtml(src)}" alt="${escapeHtml(seriesTitle(s))}, ${escapeHtml(ep.title)}, halaman ${i + 1}"${extra} />`;
        })
        .join("");
    } else {
      stopAutoScroll();
      state.flipPageIdx = Math.min(state.flipPageIdx, ep.pages.length - 1);
      readerStrip.innerHTML = `<img src="${escapeHtml(ep.pages[state.flipPageIdx])}" alt="${escapeHtml(seriesTitle(s))}, ${escapeHtml(ep.title)}, halaman ${state.flipPageIdx + 1}"${s.external ? ' referrerpolicy="no-referrer"' : ""} />`;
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
    $("hud-like-btn").textContent = liked ? "Disukai" : "Suka";
    $("hud-like-btn").classList.toggle("active", liked);
    $("hud-like-btn").setAttribute("aria-pressed", String(liked));
    $("hud-bookmark-btn").textContent = savedBm ? "Disimpan" : "Simpan";
    $("hud-bookmark-btn").classList.toggle("active", savedBm);
    $("hud-bookmark-btn").setAttribute("aria-pressed", String(savedBm));
  }

  function renderComments() {
    const s = readerSeries();
    const ep = s && s.episodes[state.readerEpIdx];
    if (!s || !ep) return;
    if (!$("comment-name").value && state.profile.name) $("comment-name").value = state.profile.name;
    const k = epKey(s.id, ep.id);
    const list = state.comments[k] || [];
    $("comments-count-label").textContent = list.length ? `${list.length} komentar` : "";
    const ul = $("notes-list");
    if (!list.length) {
      ul.innerHTML = `<li class="note-empty">Belum ada komentar di bagian ini.</li>`;
      return;
    }
    ul.innerHTML = list
      .map(
        (n, i) => `
        <li class="note-item">
          <div><span class="note-time">${escapeHtml(n.author)}, ${escapeHtml(n.time)}</span><span>${escapeHtml(n.text)}</span></div>
          <button type="button" class="note-del" data-del-c="${i}" aria-label="Hapus komentar dari ${escapeHtml(n.author)}">Hapus</button>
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

    const epLabel = (e) => (s.external ? e.title : `Ep. ${e.number}: ${titleCase(e.title)}`);
    document.title = `${epLabel(ep)} | ${seriesTitle(s)}`;
    $("hud-series-name").textContent = seriesTitle(s);
    $("hud-ep-select").innerHTML = s.episodes
      .map((e, i) => `<option value="${i}" ${i === eIdx ? "selected" : ""}>${escapeHtml(epLabel(e))}</option>`)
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
    });
    [$("hud-next-btn"), $("end-next-btn")].forEach((b) => {
      b.disabled = !hasNext;
    });

    $("endcard-kicker").textContent = `Selesai: ${epLabel(ep)}`;
    $("endcard-title").textContent = hasNext
      ? `Berikutnya, ${epLabel(s.episodes[eIdx + 1])}`
      : s.external
      ? `Ini chapter terbaru ${seriesTitle(s)}`
      : `Akhir ${titleCase(s.season || "Season 1")} ${seriesTitle(s)}`;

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
    $("hud-progress-label").textContent = `${Math.round(pct)}% terbaca`;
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
    $("site-theme-btn").setAttribute("aria-label", state.siteTheme === "dark" ? "Ganti ke mode terang" : "Ganti ke mode malam");
  }

  $("site-theme-btn").addEventListener("click", () => {
    state.siteTheme = state.siteTheme === "light" ? "dark" : "light";
    applySiteTheme();
    persist();
    if (state.route === "profil") renderProfilePage();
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
    const open = !bar.classList.contains("hidden");
    $("mobile-search-toggle").setAttribute("aria-expanded", String(open));
    if (open) $("mobile-search-input").focus();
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
    state.kmHistory = [];
    persist();
    showToast("Riwayat baca dihapus");
    renderLibraryPage();
  });

  $("detail-back-btn").addEventListener("click", () => navigate("#home"));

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
  const runKmSearch = (val) => {
    clearTimeout(kmSearchDebounce);
    if (val === state.kmQuery) return;
    state.kmQuery = val;
    state.kmPage = 1;
    renderKmDirectoryPage();
  };
  $("km-search").addEventListener("input", (e) => {
    clearTimeout(kmSearchDebounce);
    const val = e.target.value.trim();
    kmSearchDebounce = setTimeout(() => runKmSearch(val), 600);
  });
  // Enter = cari sekarang tanpa menunggu jeda ketik
  $("km-search").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      runKmSearch(e.target.value.trim());
    }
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
  // Baris chapter adalah <button>, jadi Enter/Spasi sudah memicu click
  $("km-chapter-list").addEventListener("click", (e) => openKmRow(e.target.closest("[data-km-ch]")));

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
    persist();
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
    $("hud-dim-btn").textContent = `Terang ${pct}%`;
    $("sheet-dim-btn").textContent = `Terang: ${pct}%`;
  };
  $("hud-dim-btn").addEventListener("click", cycleDim);
  $("sheet-dim-btn").addEventListener("click", cycleDim);

  const cycleReaderTheme = () => {
    const idx = READER_THEMES.findIndex((t) => t.key === state.readerTheme);
    state.readerTheme = READER_THEMES[(idx + 1) % READER_THEMES.length].key;
    persist();
    applyReaderPrefs();
  };
  $("hud-theme-btn").addEventListener("click", cycleReaderTheme);
  $("sheet-theme-btn").addEventListener("click", cycleReaderTheme);

  $("hud-settings-btn").addEventListener("click", () => {
    readerSheet.classList.toggle("hidden");
    $("hud-settings-btn").setAttribute("aria-expanded", String(!readerSheet.classList.contains("hidden")));
  });
  $("close-sheet-btn").addEventListener("click", () => {
    readerSheet.classList.add("hidden");
    $("hud-settings-btn").setAttribute("aria-expanded", "false");
  });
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
      persist();
      applyReaderPrefs();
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
    const author = ($("comment-name").value || "").trim() || state.profile.name || "Pembaca";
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
      if (e.key === "Escape" && !readerSheet.classList.contains("hidden")) {
        $("close-sheet-btn").click();
        $("hud-settings-btn").focus();
        return;
      }
      if (e.key === "Escape") exitToDetail();
      else if (e.key.toLowerCase() === "h") {
        state.hudHidden = !state.hudHidden;
        readerView.classList.toggle("hud-hidden", state.hudHidden);
      } else if (e.key === "ArrowLeft") stepReaderEp(-1);
      else if (e.key === "ArrowRight") stepReaderEp(1);
      return;
    }
    if (e.key === "Escape") {
      $("search-results").classList.add("hidden");
      $("mobile-search-results").classList.add("hidden");
    }
    if (e.key === "/" && document.activeElement.tagName !== "INPUT") {
      e.preventDefault();
      $("global-search").focus();
    }
  });

  // ----- Profil -----
  $("profile-name-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("profile-name-input").value.replace(/\s+/g, " ").trim().slice(0, 24);
    state.profile.name = name;
    persist();
    updateProfileButton();
    renderProfilePage();
    $("comment-name").value = name;
    showToast(name ? `Nama disimpan: ${name}` : "Nama dikosongkan");
  });
  $("export-data-btn").addEventListener("click", exportData);
  $("import-data-input").addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) importData(file);
    e.target.value = "";
  });
  // Hapus semua: tekan dua kali (tombol berubah jadi konfirmasi dulu)
  $("wipe-data-btn").addEventListener("click", () => {
    const btn = $("wipe-data-btn");
    if (!btn.dataset.armed) {
      btn.dataset.armed = "1";
      btn.textContent = "Yakin? Tekan sekali lagi untuk menghapus";
      return;
    }
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    showToast("Semua data di perangkat ini dihapus. Memuat ulang...");
    setTimeout(() => window.location.reload(), 700);
  });
  $("wipe-data-btn").addEventListener("blur", () => {
    const btn = $("wipe-data-btn");
    btn.dataset.armed = "";
    btn.textContent = "Hapus semua data";
  });

  // ----- Pembaca online: kirim sinyal tiap 45 detik selama tab terlihat -----
  pingPresence();
  setInterval(pingPresence, 45000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") pingPresence();
  });

  applySiteTheme();
  applyReaderPrefs();
  updateProfileButton();
  applyHash(window.location.hash || "#home");
})();
