/* ==========================================================================
   TINTA PRESS — Public Comic & Webtoon Platform Engine
   Features:
   - 6 Original Series with Adaptive Editorial Accent & Deep-Link Routing
   - Paper ↔ Sumi Theme Toggle, Live Search (/), Weekly Release Schedule,
     Top 6 Reader Ranking, Interactive Territory Map, Tankōbon Databook,
     Key-Art Lightbox Gallery, Series & Episode Bookmarks, Episode Likes
   - Cinema Reader: Scroll / Manga Flip, Auto-Scroll (1x–3x), Dimmer,
     3 Ambient Themes, Optional Web-Audio Rain Ambience, Reader Comments
   ========================================================================== */

(function () {
  const STORAGE_KEY = "tintapress_public_v4";

  const saved = loadStorage();
  const state = {
    catalog: window.COMIC_CATALOG || { series: [] },
    siteTheme: saved.siteTheme || "paper",
    activeSeriesIdx: 0,
    activeEpisodeIdx: 0,
    activeSectorId: "utara",
    epFilter: "all",
    shelfFilter: "all",
    shelfSort: "default",
    readerOpen: false,
    readerMode: "scroll",
    flipPageIdx: 0,
    readerTheme: "sumi",
    readerWidth: 760,
    brightnessIdx: 0,
    brightnessSteps: [100, 85, 70],
    autoScrollSpeed: 0,
    autoScrollRaf: null,
    hudHidden: false,
    lightboxIdx: -1,
    progress: saved.progress || {},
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
  const readProgressBar = $("read-progress-bar");
  const hudProgressLabel = $("hud-progress-label");
  const hudSeriesName = $("hud-series-name");
  const hudEpSelect = $("hud-ep-select");
  const hudPdfBtn = $("hud-pdf-btn");
  const hudThemeBtn = $("hud-theme-btn");
  const hudModeBtn = $("hud-mode-btn");
  const hudAutoBtn = $("hud-autoscroll-btn");
  const hudDimBtn = $("hud-dim-btn");
  const hudAudioBtn = $("hud-audio-btn");
  const hudBookmarkBtn = $("hud-bookmark-btn");
  const hudLikeBtn = $("hud-like-btn");
  const flipNavBar = $("flip-nav-bar");
  const flipIndicator = $("flip-page-indicator");
  const resumeBtn = $("resume-reading-btn");
  const siteThemeBtn = $("site-theme-btn");
  const toastEl = $("toast");

  const searchInput = $("global-search");
  const searchDropdown = $("search-results");
  const charModal = $("char-modal");
  const charModalBody = $("char-modal-body");
  const lightboxModal = $("lightbox-modal");

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 2600);
  }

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
      /* ignore storage errors */
    }
  }

  function getAllSeries() {
    return state.catalog.series || [];
  }

  function getActiveSeries() {
    const all = getAllSeries();
    return all[state.activeSeriesIdx] || all[0];
  }

  function getPrimarySeries() {
    return getAllSeries()[0];
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function epKey(seriesId, epId) {
    return `${seriesId}:${epId}`;
  }

  function parseViewsNumber(v) {
    const s = String(v || "0").replace(",", ".").replace(/[^0-9.]/g, "");
    return parseFloat(s) || 0;
  }

  function copyShareLink(hash) {
    const url = `${window.location.origin}${window.location.pathname}${hash}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(
        () => showToast("Tautan disalin ke clipboard ✓"),
        () => showToast(`Link siap dibagikan: ${hash}`)
      );
    } else {
      showToast(`Link siap dibagikan: ${hash}`);
    }
  }

  // ==================== SITE THEME ====================
  function applySiteTheme() {
    document.documentElement.setAttribute("data-site-theme", state.siteTheme);
    siteThemeBtn.textContent = state.siteTheme === "paper" ? "◐ TINTA" : "☀ KERTAS";
  }

  siteThemeBtn.addEventListener("click", () => {
    state.siteTheme = state.siteTheme === "paper" ? "sumi" : "paper";
    applySiteTheme();
    persist();
  });

  // ==================== SERIES SWITCHING & HERO ====================
  function selectSeries(idx, updateHash = false) {
    const all = getAllSeries();
    if (!all.length) return;
    state.activeSeriesIdx = (idx + all.length) % all.length;
    state.epFilter = "all";
    $("episode-filters").querySelectorAll(".filter-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.epFilter === "all");
    });
    if (updateHash) {
      history.replaceState(null, "", `#series=${all[state.activeSeriesIdx].id}`);
    }
    renderAllHome();
  }

  function renderSeriesRibbon() {
    const ribbon = $("series-ribbon");
    const all = getAllSeries();
    ribbon.innerHTML = all
      .map(
        (s, i) => `
        <button type="button" class="ribbon-tab ${i === state.activeSeriesIdx ? "active" : ""}" data-ribbon-idx="${i}">
          <span class="ribbon-dot" style="background:${s.accent || "#d62828"}"></span>
          <span>${pad2(i + 1)} · ${s.title}</span>
        </button>
      `
      )
      .join("");
    ribbon.querySelectorAll("[data-ribbon-idx]").forEach((btn) => {
      btn.addEventListener("click", () => selectSeries(Number(btn.dataset.ribbonIdx), true));
    });
  }

  function renderHero() {
    const s = getActiveSeries();
    const all = getAllSeries();
    if (!s) return;

    document.documentElement.style.setProperty("--red", s.accent || "#d62828");
    if (!state.readerOpen) {
      document.title = `${s.title} — TINTA PRESS | Baca Komik & Webtoon Orisinal`;
    }

    $("hero-spine-num").textContent = `SERI NO. ${pad2(state.activeSeriesIdx + 1)}`;
    $("hero-spine-genre").textContent = (s.genre || "KOMIK").split("·")[0].trim().toUpperCase();
    $("hero-spine-season").textContent = s.season || "SEASON 1";
    $("hero-stamp-top").textContent = s.release_day ? `TIAP ${s.release_day}` : "SERIAL RESMI";
    $("hero-stamp-num").textContent = `${pad2(state.activeSeriesIdx + 1)}/${pad2(all.length)}`;
    $("hero-pager-count").textContent = `${pad2(state.activeSeriesIdx + 1)} / ${pad2(all.length)}`;

    $("hero-title").textContent = s.title;
    $("hero-tagline").textContent = s.tagline || "";
    $("hero-synopsis").textContent = s.synopsis || "";
    $("hero-genre-val").textContent = s.genre || "Komik Orisinal";
    $("hero-views-val").textContent = `${s.views || "50 RB"} Pembaca`;
    $("hero-rating-val").textContent = `★ ${s.rating || "9.8"} / 10`;
    $("hero-schedule-val").textContent = `SETIAP ${s.release_day || "SENIN"}`;
    $("hero-ep-tag").textContent = `${s.episodes.length} EPISODE · ${s.status || "SEASON 1 LENGKAP"}`;

    $("hero-poster-img").src = s.cover;
    $("hero-poster-img").alt = `Poster ${s.title}`;

    const isFav = Boolean(state.savedSeries[s.id]);
    const favBtn = $("hero-bookmark-series-btn");
    favBtn.textContent = isFav ? "★ SERI TERSIMPAN" : "☆ SIMPAN SERI";

    const firstEp = s.episodes[0];
    const pdfLink = $("hero-pdf-link");
    if (firstEp && firstEp.pdf) {
      pdfLink.href = firstEp.pdf;
      pdfLink.classList.remove("hidden");
    } else {
      pdfLink.classList.add("hidden");
    }

    // Update atmospheric quote from lead character
    const leadChar = s.characters && s.characters[0];
    if (leadChar && leadChar.quote) {
      $("slit-quote").textContent = `“${leadChar.quote.toUpperCase()}”`;
      $("slit-credit").textContent = `— ${leadChar.name}, ${s.title}`;
    }
  }

  function renderTimeline() {
    const s = getActiveSeries();
    const el = $("timeline-strip");
    if (!s || !el) return;
    el.innerHTML = s.episodes
      .map(
        (ep, idx) => `
        <button type="button" class="timeline-cell" data-tl-ep="${idx}">
          <span class="tl-time">EP ${pad2(ep.number)} · ${ep.time_of_day || "Episode"}</span>
          <span class="tl-title">${ep.title}</span>
          <div class="palette-dots">
            ${(ep.palette || []).map((c) => `<span class="palette-dot" style="background:${c}"></span>`).join("")}
          </div>
        </button>
      `
      )
      .join("");
    el.querySelectorAll("[data-tl-ep]").forEach((btn) => {
      btn.addEventListener("click", () => openReader(state.activeSeriesIdx, Number(btn.dataset.tlEp)));
    });
  }

  // ==================== EPISODES, LIKES & BOOKMARKS ====================
  function toggleBookmark(seriesId, epId) {
    const k = epKey(seriesId, epId);
    if (state.bookmarks[k]) {
      delete state.bookmarks[k];
      showToast("Dihapus dari daftar simpan");
    } else {
      state.bookmarks[k] = true;
      showToast("Episode disimpan ★");
    }
    persist();
    renderEpisodes();
    updateReaderBookmarkBtn();
  }

  function toggleLike(seriesId, epId) {
    const k = epKey(seriesId, epId);
    state.likes[k] = !state.likes[k];
    persist();
    renderEpisodes();
    updateReaderLikeBtn();
  }

  function getLikeCount(seriesId, ep) {
    const base = ep.likes || 950 + ep.number * 240;
    return base + (state.likes[epKey(seriesId, ep.id)] ? 1 : 0);
  }

  function renderEpisodes() {
    const s = getActiveSeries();
    if (!s) return;
    $("active-series-heading").textContent = `${s.title} — DAFTAR EPISODE`;
    $("series-ep-summary").textContent = `${s.episodes.length} EPISODE · ${s.status || "GRATIS DIBACA"}`;

    const bmCount = s.episodes.filter((e) => state.bookmarks[epKey(s.id, e.id)]).length;
    $("bookmark-count").textContent = String(bmCount);

    const readMap = state.progress.read || {};
    const rows = s.episodes
      .map((ep, idx) => ({ ep, idx }))
      .filter(({ ep }) => state.epFilter === "all" || state.bookmarks[epKey(s.id, ep.id)]);

    const list = $("episode-list");
    if (!rows.length) {
      list.innerHTML = `<div style="padding:36px 20px;text-align:center;font-family:var(--font-mono);font-size:13px;color:var(--ink-muted);border-bottom:var(--border);">Belum ada episode disimpan. Klik ikon ☆ pada episode mana pun untuk menandainya.</div>`;
      return;
    }

    list.innerHTML = rows
      .map(({ ep, idx }) => {
        const k = epKey(s.id, ep.id);
        const isSaved = Boolean(state.bookmarks[k]);
        const isLiked = Boolean(state.likes[k]);
        const likeNum = getLikeCount(s.id, ep).toLocaleString("id-ID");
        const readPct = readMap[k] || 0;
        const readBadge =
          readPct >= 80
            ? `<span class="ep-pill ep-pill-read">SELESAI DIBACA</span>`
            : readPct > 5
            ? `<span class="ep-pill">TERBACA ${readPct}%</span>`
            : `<span class="ep-pill ep-pill-live">GRATIS</span>`;

        const dots = (ep.palette || [])
          .map((c) => `<span class="palette-dot" style="background:${c};border-color:rgba(0,0,0,0.3)"></span>`)
          .join("");

        return `
          <article class="ep-row">
            <div class="ep-num">${pad2(ep.number)}</div>
            <div class="ep-thumb">
              <img src="${ep.thumb || s.cover}" alt="${s.title} Ep ${ep.number}" loading="lazy" />
            </div>
            <div class="ep-info">
              <div class="ep-title-line">
                <h3 class="ep-name">${ep.title}</h3>
                ${readBadge}
                <span class="ep-pill">${ep.read_time || "3 mnt baca"}</span>
              </div>
              ${ep.summary ? `<p class="ep-summary">${ep.summary}</p>` : ""}
              <div class="ep-meta">
                <span>${ep.time_of_day || "Episode"} · ${ep.pages.length} Bagian</span>
                ${dots ? `<span class="palette-dots">${dots}</span>` : ""}
              </div>
            </div>
            <div class="ep-actions">
              <button type="button" class="ep-star-btn ${isLiked ? "saved" : ""}" data-like-ep="${ep.id}" title="Sukai episode">${isLiked ? "♥" : "♡"} ${likeNum}</button>
              <button type="button" class="ep-star-btn ${isSaved ? "saved" : ""}" data-star-ep="${ep.id}" title="Simpan episode">${isSaved ? "★" : "☆"}</button>
              <button type="button" class="ep-read-btn" data-open-ep="${idx}">BACA →</button>
              ${ep.pdf ? `<a href="${ep.pdf}" target="_blank" class="ep-pdf-btn">PDF ↗</a>` : ""}
            </div>
          </article>
        `;
      })
      .join("");

    list.querySelectorAll("[data-open-ep]").forEach((btn) => {
      btn.addEventListener("click", () => openReader(state.activeSeriesIdx, Number(btn.dataset.openEp)));
    });
    list.querySelectorAll("[data-star-ep]").forEach((btn) => {
      btn.addEventListener("click", () => toggleBookmark(s.id, btn.dataset.starEp));
    });
    list.querySelectorAll("[data-like-ep]").forEach((btn) => {
      btn.addEventListener("click", () => toggleLike(s.id, btn.dataset.likeEp));
    });
  }

  // ==================== PUBLIC 6-COMIC SHELF ====================
  function renderShelf() {
    const grid = $("shelf-grid");
    const all = getAllSeries();
    const totalEps = all.reduce((acc, s) => acc + s.episodes.length, 0);
    const totalChars = all.reduce((acc, s) => acc + (s.characters ? s.characters.length : 0), 0);
    $("press-stats-kicker").textContent = `KATALOG RESMI // ${all.length} SERIAL ORISINAL · ${totalEps} EPISODE · ${totalChars} TOKOH`;

    let filtered = all
      .map((s, idx) => ({ s, idx }))
      .filter(({ s }) => {
        if (state.shelfFilter === "all") return true;
        if (state.shelfFilter === "saved") return Boolean(state.savedSeries[s.id]);
        return (s.tags || []).includes(state.shelfFilter);
      });

    if (state.shelfSort === "az") {
      filtered.sort((a, b) => a.s.title.localeCompare(b.s.title));
    } else if (state.shelfSort === "popular") {
      filtered.sort((a, b) => parseViewsNumber(b.s.views) - parseViewsNumber(a.s.views));
    }

    if (!filtered.length) {
      grid.innerHTML = `<div style="grid-column:1/-1;padding:36px;text-align:center;font-family:var(--font-mono);color:var(--ink-muted);border:var(--border);">Belum ada seri favorit tersimpan. Klik "☆ SIMPAN SERI" di halaman utama untuk menambahkan favoritmu.</div>`;
      return;
    }

    grid.innerHTML = filtered
      .map(({ s, idx }) => {
        const isSelected = idx === state.activeSeriesIdx;
        const accent = s.accent || "#d62828";
        return `
          <article class="series-card" style="border-top:5px solid ${accent};">
            <div class="series-cover">
              <img src="${s.cover}" alt="Sampul ${s.title}" loading="lazy" />
              <span class="series-badge">TIAP ${s.release_day || "SENIN"} · ★ ${s.rating || "9.8"}</span>
            </div>
            <div class="series-body">
              <h3 class="series-title">${s.title}</h3>
              <div class="series-sub">${s.genre} · ${s.episodes.length} Episode · ${s.views || "45 RB"} Pembaca</div>
              <p class="series-desc">${s.synopsis}</p>
              <div class="ep-actions">
                <button type="button" class="ep-read-btn" data-read-series="${idx}">BACA EP.01 →</button>
                <button type="button" class="ep-pdf-btn" data-select-series="${idx}">${isSelected ? "SEDANG DIPILIH ✓" : "LIHAT DETAIL"}</button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    grid.querySelectorAll("[data-read-series]").forEach((btn) => {
      btn.addEventListener("click", () => openReader(Number(btn.dataset.readSeries), 0));
    });
    grid.querySelectorAll("[data-select-series]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectSeries(Number(btn.dataset.selectSeries), true);
        $("featured").scrollIntoView({ behavior: "smooth" });
      });
    });
  }

  // ==================== WEEKLY SCHEDULE & TOP 6 RANKING ====================
  function renderScheduleAndRanking() {
    const all = getAllSeries();
    const schedGrid = $("schedule-grid");
    schedGrid.innerHTML = all
      .map(
        (s, idx) => `
        <article class="sched-card" data-sched-idx="${idx}" tabindex="0">
          <div class="sched-day">
            <span>${s.release_day || "MINGGU"}</span>
            <span style="color:${s.accent || "#d62828"}">●</span>
          </div>
          <div class="sched-cover">
            <img src="${s.cover}" alt="${s.title}" loading="lazy" />
          </div>
          <div class="sched-body">
            <h3 class="sched-title">${s.title}</h3>
            <span class="sched-genre">${s.genre.split("·")[0].trim()} · ${s.episodes.length} EP</span>
          </div>
        </article>
      `
      )
      .join("");

    schedGrid.querySelectorAll("[data-sched-idx]").forEach((card) => {
      card.addEventListener("click", () => {
        selectSeries(Number(card.dataset.schedIdx), true);
        $("featured").scrollIntoView({ behavior: "smooth" });
      });
    });

    const ranked = all
      .map((s, idx) => ({ s, idx }))
      .sort((a, b) => parseViewsNumber(b.s.views) - parseViewsNumber(a.s.views));

    const rankEl = $("ranking-list");
    rankEl.innerHTML = ranked
      .map(
        ({ s, idx }, pos) => `
        <div class="rank-row" data-rank-idx="${idx}">
          <span class="rank-num">${pad2(pos + 1)}</span>
          <div>
            <div class="rank-title">${s.title}</div>
            <div class="rank-meta">${s.genre} · ★ ${s.rating || "9.8"}</div>
          </div>
          <span class="mono-tag">${s.views || "50 RB"}</span>
        </div>
      `
      )
      .join("");

    rankEl.querySelectorAll("[data-rank-idx]").forEach((row) => {
      row.addEventListener("click", () => openReader(Number(row.dataset.rankIdx), 0));
    });
  }

  // ==================== INTERACTIVE SECTOR MAP ====================
  function renderSectorInspector() {
    const s = getPrimarySeries();
    if (!s || !s.sectors) return;
    const sec = s.sectors.find((x) => x.id === state.activeSectorId) || s.sectors[0];

    document.querySelectorAll(".map-node").forEach((node) => {
      node.classList.toggle("active", node.dataset.sector === sec.id);
    });

    const sw = sec.palette
      .map((c) => `<span style="display:inline-block;width:24px;height:12px;background:${c};border:1px solid var(--border-col);"></span>`)
      .join("");

    $("sector-inspector").innerHTML = `
      <div>
        <div class="sector-top-row">
          <span class="mono-tag">${sec.code}</span>
          <span class="mono-tag tag-red">ANCAMAN: ${sec.threat}</span>
        </div>
        <h3 class="sector-name">${sec.name}</h3>
        <div class="sector-loc">${sec.location}</div>
      </div>
      <p class="sector-desc">${sec.desc}</p>
      <div class="sector-meta-grid">
        <div class="sector-meta-cell">
          <span class="spec-label">PENGUASA WILAYAH</span>
          <span class="spec-val">${sec.ruler}</span>
        </div>
        <div class="sector-meta-cell">
          <span class="spec-label">EPISODE TERKAIT</span>
          <span class="spec-val">${sec.epLabel}</span>
        </div>
        <div class="sector-meta-cell" style="grid-column:span 2;display:flex;align-items:center;justify-content:space-between;">
          <span class="spec-label">PALET ATMOSFER</span>
          <span style="display:flex;gap:6px;">${sw}</span>
        </div>
      </div>
      <button type="button" class="btn-primary" id="sector-read-btn" style="justify-content:center;">
        <span>BACA ${sec.epLabel} SEKARANG</span>
        <span>→</span>
      </button>
    `;

    $("sector-read-btn").addEventListener("click", () => openReader(0, sec.epIndex));
  }

  document.querySelectorAll(".map-node").forEach((node) => {
    const activate = () => {
      state.activeSectorId = node.dataset.sector;
      renderSectorInspector();
    };
    node.addEventListener("click", activate);
    node.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        activate();
      }
    });
  });

  // ==================== CHARACTER DOSSIER & DATABOOK MODAL ====================
  function renderDossier() {
    const s = getActiveSeries();
    const grid = $("dossier-grid");
    const chars = s && s.characters ? s.characters : [];

    $("dossier-kicker").textContent = `DOSSIER KARAKTER // ${s.title}`;
    $("dossier-title").textContent = `TOKOH & DATABOOK — ${s.title}`;

    grid.innerHTML = chars
      .map(
        (c, idx) => `
        <article class="char-card" data-char-idx="${idx}" data-char-series="${state.activeSeriesIdx}" tabindex="0">
          <div class="char-portrait">
            <img src="${c.portrait}" alt="${c.name}" loading="lazy" />
            <span class="char-sector">${c.sector}</span>
          </div>
          <div class="char-body">
            <h3 class="char-name">${c.name}</h3>
            <div class="char-alias">${c.alias}</div>
            <p class="char-bio">${c.bio}</p>
            <span class="char-cta">BUKA DATABOOK &amp; STAT →</span>
          </div>
        </article>
      `
      )
      .join("");

    grid.querySelectorAll("[data-char-idx]").forEach((card) => {
      const open = () => openCharModal(Number(card.dataset.charIdx), Number(card.dataset.charSeries));
      card.addEventListener("click", open);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter") open();
      });
    });
  }

  function openCharModal(idx, seriesIdx = state.activeSeriesIdx) {
    const all = getAllSeries();
    const s = all[seriesIdx] || getPrimarySeries();
    const c = s && s.characters && s.characters[idx];
    if (!c) return;

    const statsHtml = Object.entries(c.stats || {})
      .map(
        ([k, v]) => `
        <div class="stat-row">
          <span>${k.toUpperCase()}</span>
          <div class="stat-track"><div class="stat-fill" style="width:${v}%"></div></div>
          <span>${v}</span>
        </div>
      `
      )
      .join("");

    charModalBody.innerHTML = `
      <div class="char-modal-media"><img src="${c.portrait}" alt="${c.name}" /><span class="char-sector">${c.sector}</span></div>
      <div class="char-modal-content">
        <div>
          <span class="section-kicker">TANKŌBON DATABOOK // ${c.age || "—"}</span>
          <h3 id="char-modal-name" style="font-family:var(--font-display);font-size:44px;line-height:1;letter-spacing:1.5px;">${c.name}</h3>
          <div class="char-alias" style="margin-top:4px;">${c.alias}</div>
        </div>
        <blockquote class="char-quote-box">“${c.quote}”</blockquote>
        <p style="font-size:14px;line-height:1.55;color:var(--ink-body);">${c.bio}</p>
        <div style="font-family:var(--font-mono);font-size:11.5px;"><strong>GAYA TARUNG:</strong> ${c.style}</div>
        <div class="stat-list">${statsHtml}</div>
        <div>
          <button type="button" class="btn-primary" id="char-debut-btn">
            <span>BACA DEBUT EP.${pad2((c.debutEp || 0) + 1)}</span>
            <span>→</span>
          </button>
        </div>
      </div>
    `;

    $("char-debut-btn").addEventListener("click", () => {
      charModal.classList.add("hidden");
      openReader(seriesIdx, c.debutEp || 0);
    });
    charModal.classList.remove("hidden");
  }

  // ==================== GALLERY & LIGHTBOX ====================
  function getFullGallery() {
    const base = (getPrimarySeries().gallery || []).slice();
    getAllSeries().slice(1).forEach((s, i) => {
      base.push({
        id: `cover-${s.id}`,
        title: `SAMPUL RESMI — ${s.title}`,
        tag: `EDISI KOLEKTOR · SERI ${pad2(i + 2)}`,
        src: s.cover,
        note: `${s.genre} — ${s.tagline}`
      });
    });
    return base;
  }

  function renderGallery() {
    const gal = getFullGallery();
    const grid = $("gallery-grid");
    grid.innerHTML = gal
      .map(
        (g, i) => `
        <article class="gal-card" data-gal-idx="${i}" tabindex="0">
          <div class="gal-img-wrap">
            <img src="${g.src}" alt="${g.title}" loading="lazy" />
          </div>
          <div class="gal-cap">
            <span class="gal-tag">${g.tag}</span>
            <h3 class="gal-title">${g.title}</h3>
          </div>
        </article>
      `
      )
      .join("");

    grid.querySelectorAll("[data-gal-idx]").forEach((card) => {
      card.addEventListener("click", () => openLightbox(Number(card.dataset.galIdx)));
    });
  }

  function openLightbox(idx) {
    const gal = getFullGallery();
    if (!gal.length) return;
    state.lightboxIdx = (idx + gal.length) % gal.length;
    const item = gal[state.lightboxIdx];
    $("lightbox-img").src = item.src;
    $("lightbox-img").alt = item.title;
    $("lightbox-tag").textContent = `${item.tag}  ·  ${state.lightboxIdx + 1}/${gal.length}`;
    $("lightbox-title").textContent = item.title;
    $("lightbox-note").textContent = item.note;
    lightboxModal.classList.remove("hidden");
  }

  function closeLightbox() {
    state.lightboxIdx = -1;
    lightboxModal.classList.add("hidden");
  }

  // ==================== GLOBAL SEARCH (/) ====================
  function runSearch(q) {
    const query = q.trim().toLowerCase();
    if (!query) {
      searchDropdown.classList.add("hidden");
      return;
    }

    const hits = [];
    getAllSeries().forEach((s, sIdx) => {
      if (s.title.toLowerCase().includes(query) || s.genre.toLowerCase().includes(query)) {
        hits.push({
          type: `SERIAL · ${s.genre}`,
          title: s.title,
          action: () => {
            selectSeries(sIdx, true);
            $("featured").scrollIntoView({ behavior: "smooth" });
          }
        });
      }
      s.episodes.forEach((ep, eIdx) => {
        if (ep.title.toLowerCase().includes(query) || `ep${ep.number}`.includes(query) || (ep.summary || "").toLowerCase().includes(query)) {
          hits.push({
            type: `EPISODE ${pad2(ep.number)} · ${s.title}`,
            title: ep.title,
            action: () => openReader(sIdx, eIdx)
          });
        }
      });
      (s.characters || []).forEach((c, cIdx) => {
        if (c.name.toLowerCase().includes(query) || c.alias.toLowerCase().includes(query)) {
          hits.push({
            type: `TOKOH · ${s.title}`,
            title: `${c.name} — ${c.alias}`,
            action: () => openCharModal(cIdx, sIdx)
          });
        }
      });
    });

    if (!hits.length) {
      searchDropdown.innerHTML = `<div class="search-item"><span class="search-item-type">TIDAK DITEMUKAN</span><span class="search-item-title">Coba: Damar, Kereta, Neon, Kopi, Nadia</span></div>`;
    } else {
      searchDropdown.innerHTML = hits
        .slice(0, 8)
        .map(
          (h, i) => `
          <button type="button" class="search-item" data-hit="${i}">
            <span class="search-item-type">${h.type}</span>
            <span class="search-item-title">${h.title}</span>
          </button>
        `
        )
        .join("");
      searchDropdown.querySelectorAll("[data-hit]").forEach((btn) => {
        btn.addEventListener("click", () => {
          searchDropdown.classList.add("hidden");
          searchInput.value = "";
          hits[Number(btn.dataset.hit)].action();
        });
      });
    }
    searchDropdown.classList.remove("hidden");
  }

  searchInput.addEventListener("input", (e) => runSearch(e.target.value));
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".search-wrap")) searchDropdown.classList.add("hidden");
  });

  // ==================== OPTIONAL RAIN AMBIENCE ====================
  function toggleRainAudio() {
    try {
      if (!state.audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        state.audioCtx = new Ctx();
        const bufferSize = state.audioCtx.sampleRate * 2;
        const buffer = state.audioCtx.createBuffer(1, bufferSize, state.audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + white * 0.029;
          b1 = 0.985 * b1 + white * 0.032;
          b2 = 0.95 * b2 + white * 0.048;
          data[i] = (b0 + b1 + b2 + white * 0.015) * 0.25;
        }
        const noise = state.audioCtx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;

        const filter = state.audioCtx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 1100;

        state.rainGain = state.audioCtx.createGain();
        state.rainGain.gain.value = 0;

        noise.connect(filter);
        filter.connect(state.rainGain);
        state.rainGain.connect(state.audioCtx.destination);
        noise.start();
      }
      if (state.audioCtx.state === "suspended") state.audioCtx.resume();
      state.rainOn = !state.rainOn;
      state.rainGain.gain.setTargetAtTime(state.rainOn ? 0.14 : 0, state.audioCtx.currentTime, 0.2);
      hudAudioBtn.textContent = state.rainOn ? "♪ HUJAN: ON" : "♪ HUJAN: OFF";
      hudAudioBtn.classList.toggle("active", state.rainOn);
    } catch {
      hudAudioBtn.textContent = "♪ AUDIO N/A";
    }
  }

  // ==================== PUBLIC CINEMA READER ====================
  function stopAutoScroll() {
    state.autoScrollSpeed = 0;
    if (state.autoScrollRaf) cancelAnimationFrame(state.autoScrollRaf);
    state.autoScrollRaf = null;
    hudAutoBtn.textContent = "▶ AUTO";
    hudAutoBtn.classList.remove("active");
  }

  function cycleAutoScroll() {
    if (state.readerMode !== "scroll") {
      state.readerMode = "scroll";
      renderReaderPages();
    }
    state.autoScrollSpeed = (state.autoScrollSpeed + 1) % 4;
    if (state.autoScrollRaf) cancelAnimationFrame(state.autoScrollRaf);
    if (state.autoScrollSpeed === 0) {
      stopAutoScroll();
      return;
    }

    hudAutoBtn.textContent = `⏸ AUTO ${state.autoScrollSpeed}x`;
    hudAutoBtn.classList.add("active");
    const pxPerFrame = [0, 0.9, 1.8, 3.2][state.autoScrollSpeed];

    const step = () => {
      if (!state.readerOpen || state.autoScrollSpeed === 0) return;
      readerView.scrollTop += pxPerFrame;
      if (readerView.scrollTop + readerView.clientHeight >= readerView.scrollHeight - 2) {
        stopAutoScroll();
        return;
      }
      state.autoScrollRaf = requestAnimationFrame(step);
    };
    state.autoScrollRaf = requestAnimationFrame(step);
  }

  function updateReaderBookmarkBtn() {
    const s = getActiveSeries();
    const ep = s && s.episodes[state.activeEpisodeIdx];
    if (!s || !ep) return;
    const savedBm = Boolean(state.bookmarks[epKey(s.id, ep.id)]);
    hudBookmarkBtn.textContent = savedBm ? "★ TERSIMPAN" : "☆ SIMPAN";
    hudBookmarkBtn.classList.toggle("active", savedBm);
  }

  function updateReaderLikeBtn() {
    const s = getActiveSeries();
    const ep = s && s.episodes[state.activeEpisodeIdx];
    if (!s || !ep) return;
    const liked = Boolean(state.likes[epKey(s.id, ep.id)]);
    hudLikeBtn.textContent = `${liked ? "♥" : "♡"} ${getLikeCount(s.id, ep).toLocaleString("id-ID")}`;
    hudLikeBtn.classList.toggle("active", liked);
  }

  function renderReaderPages() {
    const s = getActiveSeries();
    const ep = s && s.episodes[state.activeEpisodeIdx];
    if (!ep) return;

    readerView.dataset.mode = state.readerMode;
    hudModeBtn.textContent = state.readerMode === "scroll" ? "MODE: SCROLL" : "MODE: FLIP";

    if (state.readerMode === "scroll") {
      flipNavBar.classList.add("hidden");
      readerStrip.innerHTML = ep.pages
        .map((src, i) => `<img src="${src}" alt="${s.title} Ep ${ep.number} Halaman ${i + 1}" />`)
        .join("");
    } else {
      stopAutoScroll();
      state.flipPageIdx = Math.min(state.flipPageIdx, ep.pages.length - 1);
      readerStrip.innerHTML = `<img src="${ep.pages[state.flipPageIdx]}" alt="${s.title} Ep ${ep.number} Halaman ${state.flipPageIdx + 1}" />`;
      flipIndicator.textContent = `HALAMAN ${state.flipPageIdx + 1} / ${ep.pages.length}`;
      flipNavBar.classList.remove("hidden");
      readerView.scrollTop = 0;
    }
  }

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function renderComments() {
    const s = getActiveSeries();
    const ep = s && s.episodes[state.activeEpisodeIdx];
    if (!s || !ep) return;
    const k = epKey(s.id, ep.id);
    const items = state.comments[k] || [];
    const ul = $("notes-list");

    $("comments-count-label").textContent = items.length ? `${items.length} komentar pembaca` : "Jadilah yang pertama berkomentar";

    if (!items.length) {
      ul.innerHTML = `<li class="note-item" style="color:#8c8a96;">Belum ada komentar pada episode ini.</li>`;
      return;
    }
    ul.innerHTML = items
      .map(
        (n, i) => `
        <li class="note-item">
          <div>
            <span class="note-time">${escapeHtml(n.author)} · ${n.time}</span>
            <span>${escapeHtml(n.text)}</span>
          </div>
          <button type="button" class="note-del" data-del-note="${i}">HAPUS</button>
        </li>
      `
      )
      .join("");

    ul.querySelectorAll("[data-del-note]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.comments[k].splice(Number(btn.dataset.delNote), 1);
        persist();
        renderComments();
      });
    });
  }

  function openReader(seriesIdx, epIdx) {
    stopAutoScroll();
    state.activeSeriesIdx = seriesIdx;
    state.activeEpisodeIdx = epIdx;
    state.flipPageIdx = 0;
    state.readerOpen = true;
    state.hudHidden = false;

    const s = getActiveSeries();
    const ep = s && s.episodes[epIdx];
    if (!ep) return;

    document.documentElement.style.setProperty("--red", s.accent || "#d62828");
    document.title = `EP ${pad2(ep.number)} ${ep.title} — ${s.title} | TINTA PRESS`;
    history.replaceState(null, "", `#read=${s.id}/${ep.id}`);

    hudSeriesName.textContent = s.title;
    hudEpSelect.innerHTML = s.episodes
      .map((e, i) => `<option value="${i}" ${i === epIdx ? "selected" : ""}>EP ${pad2(e.number)} — ${e.title}</option>`)
      .join("");

    if (ep.pdf) {
      hudPdfBtn.href = ep.pdf;
      hudPdfBtn.classList.remove("hidden");
    } else {
      hudPdfBtn.classList.add("hidden");
    }

    renderReaderPages();
    updateReaderBookmarkBtn();
    updateReaderLikeBtn();
    renderComments();

    const hasPrev = epIdx > 0;
    const hasNext = epIdx < s.episodes.length - 1;
    [$("hud-prev-btn"), $("end-prev-btn")].forEach((b) => {
      b.disabled = !hasPrev;
      b.style.opacity = hasPrev ? "1" : "0.35";
    });
    [$("hud-next-btn"), $("end-next-btn")].forEach((b) => {
      b.disabled = !hasNext;
      b.style.opacity = hasNext ? "1" : "0.35";
    });

    $("endcard-kicker").textContent = `AKHIR EPISODE ${pad2(ep.number)} · ${ep.title}`;
    $("endcard-title").textContent = hasNext
      ? `LANJUT KE EPISODE ${pad2(s.episodes[epIdx + 1].number)}: ${s.episodes[epIdx + 1].title}`
      : `AKHIR ${s.season || "SEASON 1"} — ${s.title}`;

    readerView.classList.remove("hidden", "hud-hidden");
    siteShell.classList.add("hidden");
    document.body.style.overflow = "hidden";
    readerView.scrollTop = 0;
    updateReadProgress();
    saveProgress(s.id, ep.id, 10);
  }

  function closeReader() {
    stopAutoScroll();
    if (state.rainOn) toggleRainAudio();
    state.readerOpen = false;
    readerView.classList.add("hidden");
    siteShell.classList.remove("hidden");
    document.body.style.overflow = "";
    const s = getActiveSeries();
    if (s) history.replaceState(null, "", `#series=${s.id}`);
    renderAllHome();
  }

  function saveProgress(seriesId, epId, percent) {
    state.progress.last = { seriesId, epId, updatedAt: Date.now() };
    state.progress.read = state.progress.read || {};
    const k = epKey(seriesId, epId);
    state.progress.read[k] = Math.max(state.progress.read[k] || 0, Math.round(percent));
    persist();
    updateResumeButton();
  }

  function updateResumeButton() {
    const last = state.progress.last;
    if (!last) {
      resumeBtn.classList.add("hidden");
      return;
    }
    const all = getAllSeries();
    const sIdx = all.findIndex((s) => s.id === last.seriesId);
    if (sIdx < 0) return;
    const eIdx = all[sIdx].episodes.findIndex((e) => e.id === last.epId);
    if (eIdx < 0) return;

    resumeBtn.textContent = `LANJUT EP.${pad2(all[sIdx].episodes[eIdx].number)} ↗`;
    resumeBtn.classList.remove("hidden");
    resumeBtn.onclick = () => openReader(sIdx, eIdx);
  }

  function updateReadProgress() {
    if (!state.readerOpen) return;
    const maxScroll = Math.max(1, readerView.scrollHeight - readerView.clientHeight);
    const pct = Math.min(100, Math.max(0, (readerView.scrollTop / maxScroll) * 100));
    readProgressBar.style.height = `${pct.toFixed(1)}%`;
    hudProgressLabel.textContent = `${Math.round(pct)}% · KLIK HALAMAN UNTUK MODE FOKUS`;

    const s = getActiveSeries();
    const ep = s && s.episodes[state.activeEpisodeIdx];
    if (s && ep && pct > 12) saveProgress(s.id, ep.id, pct);
  }

  function stepEpisode(delta) {
    const s = getActiveSeries();
    const target = state.activeEpisodeIdx + delta;
    if (target >= 0 && target < s.episodes.length) openReader(state.activeSeriesIdx, target);
  }

  function stepFlipPage(delta) {
    const s = getActiveSeries();
    const ep = s && s.episodes[state.activeEpisodeIdx];
    if (!ep) return;
    const next = state.flipPageIdx + delta;
    if (next >= 0 && next < ep.pages.length) {
      state.flipPageIdx = next;
      renderReaderPages();
    }
  }

  // ==================== DEEP-LINK HASH ROUTER ====================
  function handleInitialHash() {
    const h = window.location.hash || "";
    const all = getAllSeries();
    if (h.startsWith("#read=")) {
      const [sId, eId] = h.slice(6).split("/");
      const sIdx = all.findIndex((s) => s.id === sId);
      if (sIdx >= 0) {
        const eIdx = Math.max(0, all[sIdx].episodes.findIndex((e) => e.id === eId));
        openReader(sIdx, eIdx);
        return;
      }
    }
    if (h.startsWith("#series=")) {
      const sId = h.slice(8);
      const sIdx = all.findIndex((s) => s.id === sId);
      if (sIdx >= 0) state.activeSeriesIdx = sIdx;
    }
  }

  // ==================== EVENT LISTENERS ====================
  $("hero-read-btn").addEventListener("click", () => openReader(state.activeSeriesIdx, 0));
  $("hero-prev-series").addEventListener("click", () => selectSeries(state.activeSeriesIdx - 1, true));
  $("hero-next-series").addEventListener("click", () => selectSeries(state.activeSeriesIdx + 1, true));

  $("hero-bookmark-series-btn").addEventListener("click", () => {
    const s = getActiveSeries();
    if (!s) return;
    if (state.savedSeries[s.id]) {
      delete state.savedSeries[s.id];
      showToast(`${s.title} dihapus dari favorit`);
    } else {
      state.savedSeries[s.id] = true;
      showToast(`${s.title} ditambahkan ke favorit ★`);
    }
    persist();
    renderHero();
    renderShelf();
  });

  $("hero-share-btn").addEventListener("click", () => {
    const s = getActiveSeries();
    if (s) copyShareLink(`#series=${s.id}`);
  });

  $("hud-share-btn").addEventListener("click", () => {
    const s = getActiveSeries();
    const ep = s && s.episodes[state.activeEpisodeIdx];
    if (s && ep) copyShareLink(`#read=${s.id}/${ep.id}`);
  });

  $("close-char-btn").addEventListener("click", () => charModal.classList.add("hidden"));
  charModal.addEventListener("click", (e) => {
    if (e.target === charModal) charModal.classList.add("hidden");
  });

  $("close-lightbox-btn").addEventListener("click", closeLightbox);
  $("lightbox-prev-btn").addEventListener("click", () => openLightbox(state.lightboxIdx - 1));
  $("lightbox-next-btn").addEventListener("click", () => openLightbox(state.lightboxIdx + 1));
  lightboxModal.addEventListener("click", (e) => {
    if (e.target === lightboxModal) closeLightbox();
  });

  $("episode-filters").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-ep-filter]");
    if (!btn) return;
    state.epFilter = btn.dataset.epFilter;
    $("episode-filters").querySelectorAll(".filter-btn").forEach((b) => b.classList.toggle("active", b === btn));
    renderEpisodes();
  });

  $("shelf-filters").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-filter]");
    if (!btn) return;
    state.shelfFilter = btn.dataset.filter;
    $("shelf-filters").querySelectorAll(".filter-btn").forEach((b) => b.classList.toggle("active", b === btn));
    renderShelf();
  });

  $("shelf-sort").addEventListener("change", (e) => {
    state.shelfSort = e.target.value;
    renderShelf();
  });

  $("reader-back-btn").addEventListener("click", closeReader);
  $("end-back-btn").addEventListener("click", closeReader);
  $("hud-prev-btn").addEventListener("click", () => stepEpisode(-1));
  $("end-prev-btn").addEventListener("click", () => stepEpisode(-1));
  $("hud-next-btn").addEventListener("click", () => stepEpisode(1));
  $("end-next-btn").addEventListener("click", () => stepEpisode(1));
  $("flip-prev-page").addEventListener("click", () => stepFlipPage(-1));
  $("flip-next-page").addEventListener("click", () => stepFlipPage(1));
  hudEpSelect.addEventListener("change", (e) => openReader(state.activeSeriesIdx, Number(e.target.value)));

  hudBookmarkBtn.addEventListener("click", () => {
    const s = getActiveSeries();
    const ep = s && s.episodes[state.activeEpisodeIdx];
    if (s && ep) toggleBookmark(s.id, ep.id);
  });

  hudLikeBtn.addEventListener("click", () => {
    const s = getActiveSeries();
    const ep = s && s.episodes[state.activeEpisodeIdx];
    if (s && ep) toggleLike(s.id, ep.id);
  });

  hudModeBtn.addEventListener("click", () => {
    state.readerMode = state.readerMode === "scroll" ? "flip" : "scroll";
    renderReaderPages();
  });

  hudAutoBtn.addEventListener("click", cycleAutoScroll);
  hudAudioBtn.addEventListener("click", toggleRainAudio);

  hudDimBtn.addEventListener("click", () => {
    state.brightnessIdx = (state.brightnessIdx + 1) % state.brightnessSteps.length;
    const pct = state.brightnessSteps[state.brightnessIdx];
    document.documentElement.style.setProperty("--reader-brightness", String(pct / 100));
    hudDimBtn.textContent = `☀ ${pct}%`;
  });

  const readerThemes = [
    { key: "sumi", label: "SUMI" },
    { key: "paper", label: "KERTAS" },
    { key: "midnight", label: "MALAM" }
  ];
  hudThemeBtn.addEventListener("click", () => {
    const idx = readerThemes.findIndex((t) => t.key === state.readerTheme);
    const next = readerThemes[(idx + 1) % readerThemes.length];
    state.readerTheme = next.key;
    readerView.dataset.theme = next.key;
    hudThemeBtn.textContent = next.label;
  });

  readerStrip.addEventListener("click", () => {
    state.hudHidden = !state.hudHidden;
    readerView.classList.toggle("hud-hidden", state.hudHidden);
  });
  readerView.addEventListener("scroll", updateReadProgress, { passive: true });

  document.querySelectorAll("[data-width]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.readerWidth = Number(btn.dataset.width);
      document.documentElement.style.setProperty("--reader-width", `${state.readerWidth}px`);
      document.querySelectorAll("[data-width]").forEach((b) => b.classList.toggle("active", b === btn));
    });
  });

  $("note-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $("note-input");
    const nameInput = $("comment-name");
    const text = input.value.trim();
    if (!text) return;
    const s = getActiveSeries();
    const ep = s && s.episodes[state.activeEpisodeIdx];
    if (!s || !ep) return;
    const k = epKey(s.id, ep.id);
    state.comments[k] = state.comments[k] || [];
    const author = (nameInput.value || "").trim() || "Pembaca";
    const now = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
    state.comments[k].unshift({ author, text, time: now });
    input.value = "";
    persist();
    renderComments();
  });

  window.addEventListener("keydown", (e) => {
    if (state.lightboxIdx >= 0) {
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowLeft") openLightbox(state.lightboxIdx - 1);
      else if (e.key === "ArrowRight") openLightbox(state.lightboxIdx + 1);
      return;
    }
    if (!charModal.classList.contains("hidden") && e.key === "Escape") {
      charModal.classList.add("hidden");
      return;
    }
    if (state.readerOpen) {
      if (document.activeElement && document.activeElement.tagName === "INPUT") return;
      if (e.key === "Escape") closeReader();
      else if (e.key.toLowerCase() === "h") {
        state.hudHidden = !state.hudHidden;
        readerView.classList.toggle("hud-hidden", state.hudHidden);
      } else if (e.key === "ArrowLeft") {
        if (state.readerMode === "flip") stepFlipPage(-1);
        else stepEpisode(-1);
      } else if (e.key === "ArrowRight") {
        if (state.readerMode === "flip") stepFlipPage(1);
        else stepEpisode(1);
      }
      return;
    }
    if (e.key === "/" && document.activeElement !== searchInput && document.activeElement.tagName !== "INPUT") {
      e.preventDefault();
      searchInput.focus();
    }
  });

  function renderAllHome() {
    applySiteTheme();
    renderSeriesRibbon();
    renderHero();
    renderTimeline();
    renderEpisodes();
    renderShelf();
    renderScheduleAndRanking();
    renderSectorInspector();
    renderDossier();
    renderGallery();
    updateResumeButton();
  }

  handleInitialHash();
  if (!state.readerOpen) renderAllHome();
})();
