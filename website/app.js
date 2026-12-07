/* ==========================================================================
   TINTA PRESS v2.0 — Complete Editorial Platform & Cinema Webtoon Engine
   Features:
   - Paper ↔ Sumi Editorial Site Theme Toggle
   - Live Global Search (/) across Episodes, Characters, Sectors, Series
   - 12-Hour Visual Timeline & Interactive SVG Tactical Sector Map
   - Character Databook Modal with Manga Stat Bars
   - Textless Key-Art Gallery + Fullscreen Lightbox
   - Local Comic Importer v2 (Multi-Image Folder + Direct PDF Reader)
   - Cinema Reader v2: Scroll / Manga Flip, Auto-Scroll (1x-3x), Dimmer,
     3 Ambient Themes, Optional Web-Audio Rain Ambience, Bookmarks & Notes
   ========================================================================== */

(function () {
  const STORAGE_KEY = "tintapress_state_v2";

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
    readerMode: "scroll", // 'scroll' | 'flip'
    flipPageIdx: 0,
    readerTheme: "sumi", // 'sumi' | 'paper' | 'midnight'
    readerWidth: 760,
    brightnessIdx: 0,
    brightnessSteps: [100, 85, 70],
    autoScrollSpeed: 0, // 0=off, 1, 2, 3
    autoScrollRaf: null,
    hudHidden: false,
    lightboxIdx: -1,
    progress: saved.progress || {},
    bookmarks: saved.bookmarks || {},
    notes: saved.notes || {},
    localSeriesList: [],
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
  const flipNavBar = $("flip-nav-bar");
  const flipIndicator = $("flip-page-indicator");
  const resumeBtn = $("resume-reading-btn");
  const siteThemeBtn = $("site-theme-btn");

  const searchInput = $("global-search");
  const searchDropdown = $("search-results");
  const charModal = $("char-modal");
  const charModalBody = $("char-modal-body");
  const lightboxModal = $("lightbox-modal");
  const importerModal = $("importer-modal");
  const localFilesInput = $("local-files-input");
  const localTitleInput = $("local-title-input");
  const dropAreaTrigger = $("drop-area-trigger");
  const importStatus = $("import-status");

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
          notes: state.notes
        })
      );
    } catch {
      /* ignore quota errors */
    }
  }

  function getAllSeries() {
    return [...state.catalog.series, ...state.localSeriesList];
  }

  function getActiveSeries() {
    const all = getAllSeries();
    return all[state.activeSeriesIdx] || all[0];
  }

  function getPrimarySeries() {
    return state.catalog.series[0];
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function epKey(seriesId, epId) {
    return `${seriesId}:${epId}`;
  }

  function naturalSortFiles(files) {
    return Array.from(files).sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" })
    );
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

  // ==================== SERIES RIBBON & HERO & TIMELINE ====================
  function selectSeries(idx) {
    const all = getAllSeries();
    if (!all.length) return;
    state.activeSeriesIdx = (idx + all.length) % all.length;
    state.epFilter = "all";
    $("episode-filters").querySelectorAll(".filter-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.epFilter === "all");
    });
    renderAllHome();
  }

  function renderSeriesRibbon() {
    const ribbon = $("series-ribbon");
    if (!ribbon) return;
    const all = getAllSeries();
    ribbon.innerHTML = all
      .map((s, i) => {
        const dotCol = s.accent || "#d62828";
        return `
          <button type="button" class="ribbon-tab ${i === state.activeSeriesIdx ? "active" : ""}" data-ribbon-idx="${i}">
            <span class="ribbon-dot" style="background:${dotCol}"></span>
            <span>${pad2(i + 1)} · ${s.title}</span>
          </button>
        `;
      })
      .join("");
    ribbon.querySelectorAll("[data-ribbon-idx]").forEach((btn) => {
      btn.addEventListener("click", () => selectSeries(Number(btn.dataset.ribbonIdx)));
    });
  }

  function renderHero() {
    const s = getActiveSeries();
    const all = getAllSeries();
    if (!s) return;

    // Apply subtle adaptive series accent color
    document.documentElement.style.setProperty("--red", s.accent || "#d62828");

    $("hero-spine-num").textContent = `SERI NO. ${pad2(state.activeSeriesIdx + 1)}`;
    $("hero-spine-genre").textContent = (s.genre || "KOMIK").split("·")[0].trim().toUpperCase();
    $("hero-spine-season").textContent = s.season || "SEASON 1";
    $("hero-stamp-top").textContent = s.isLocal ? "LOKAL" : "SERIAL AKTIF";
    $("hero-stamp-num").textContent = `${pad2(state.activeSeriesIdx + 1)}/${pad2(all.length)}`;
    $("hero-pager-count").textContent = `${pad2(state.activeSeriesIdx + 1)} / ${pad2(all.length)}`;

    $("hero-title").textContent = s.title;
    $("hero-tagline").textContent = s.tagline || s.genre || "SERIAL ORISINAL TINTA PRESS";
    $("hero-synopsis").textContent = s.synopsis || "";
    $("hero-genre-val").textContent = s.genre || "Komik Orisinal";
    $("hero-status-val").textContent = s.status || "AKTIF";
    $("hero-ep-tag").textContent = `${s.episodes.length} EPISODE · VERTICAL SCROLL + PDF`;

    if (s.cover) {
      $("hero-poster-img").src = s.cover;
      $("hero-poster-img").alt = `Poster ${s.title}`;
    }

    const totalPanels = s.episodes.reduce((acc, e) => acc + (e.art_total || e.pages.length), 0);
    const totalPages = s.episodes.reduce((acc, e) => acc + e.pages.length, 0);
    $("hero-panel-stat").textContent = `${totalPanels} Panel · ${totalPages} Halaman`;

    const firstEp = s.episodes[0];
    const pdfLink = $("hero-pdf-link");
    if (firstEp && firstEp.pdf) {
      pdfLink.href = firstEp.pdf;
      pdfLink.classList.remove("hidden");
    } else {
      pdfLink.classList.add("hidden");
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

  // ==================== EPISODES & BOOKMARKS ====================
  function toggleBookmark(seriesId, epId) {
    const k = epKey(seriesId, epId);
    if (state.bookmarks[k]) delete state.bookmarks[k];
    else state.bookmarks[k] = true;
    persist();
    renderEpisodes();
    updateReaderBookmarkBtn();
  }

  function renderEpisodes() {
    const s = getActiveSeries();
    if (!s) return;
    $("active-series-heading").textContent = `${s.title} — EPISODE`;

    const donePanels = s.episodes.reduce((acc, e) => acc + (e.art_done || 0), 0);
    const totalPanels = s.episodes.reduce((acc, e) => acc + (e.art_total || 0), 0);
    $("series-art-summary").textContent = totalPanels
      ? `${s.episodes.length} EPISODE · ${donePanels}/${totalPanels} PANEL FULL-COLOR`
      : `${s.episodes.length} EPISODE · SIAP DIBACA`;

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
        const pctArt = ep.art_total ? Math.round((ep.art_done / ep.art_total) * 100) : 100;
        const readPct = readMap[k] || 0;
        const artBadge =
          ep.art_total > 0
            ? ep.art_done === ep.art_total
              ? `<span class="ep-pill ep-pill-live">FULL-COLOR ${ep.art_done}/${ep.art_total}</span>`
              : ep.art_done > 0
              ? `<span class="ep-pill ep-pill-live">ART ${ep.art_done}/${ep.art_total} + STORYBOARD</span>`
              : `<span class="ep-pill">STORYBOARD SIAP</span>`
            : `<span class="ep-pill ep-pill-live">${ep.isPdf ? "PDF LOKAL" : `LOKAL · ${ep.pages.length} HAL`}</span>`;

        const readBadge =
          readPct >= 80
            ? `<span class="ep-pill ep-pill-read">SELESAI DIBACA</span>`
            : readPct > 5
            ? `<span class="ep-pill">TERBACA ${readPct}%</span>`
            : "";

        const dots = (ep.palette || [])
          .map((c) => `<span class="palette-dot" style="background:${c};border-color:rgba(0,0,0,0.3)"></span>`)
          .join("");

        return `
          <article class="ep-row">
            <div class="ep-num">${pad2(ep.number)}</div>
            <div class="ep-thumb">
              <img src="${ep.thumb || ep.pages[0]}" alt="Thumbnail Episode ${ep.number}" loading="lazy" />
            </div>
            <div class="ep-info">
              <div class="ep-title-line">
                <h3 class="ep-name">${ep.title}</h3>
                ${artBadge}
                ${readBadge}
              </div>
              ${ep.summary ? `<p class="ep-summary">${ep.summary}</p>` : ""}
              <div class="ep-meta">
                <span>${ep.time_of_day || "Vertical Scroll"} · ${ep.isPdf ? "PDF" : `${ep.pages.length} Halaman`}</span>
                ${dots ? `<span class="palette-dots">${dots}</span>` : ""}
              </div>
              ${ep.art_total ? `<div class="ep-bar"><div class="ep-bar-fill" style="width:${Math.max(4, pctArt)}%"></div></div>` : ""}
            </div>
            <div class="ep-actions">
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
    const chars = (s && s.characters && s.characters.length) ? s.characters : (getPrimarySeries().characters || []);
    const ownerSeries = (s && s.characters && s.characters.length) ? s : getPrimarySeries();
    const ownerIdx = (s && s.characters && s.characters.length) ? state.activeSeriesIdx : 0;

    $("dossier-kicker").textContent = `DOSSIER KARAKTER // ${ownerSeries.title}`;
    $("dossier-title").textContent = `TOKOH & DATABOOK — ${ownerSeries.title}`;

    grid.innerHTML = chars
      .map((c, idx) => {
        const media = c.portrait
          ? `<img src="${c.portrait}" alt="${c.name}" loading="lazy" />`
          : `
            <div class="char-locked">
              <span class="char-monogram">${c.name.slice(0, 2)}</span>
              <span class="char-locked-tag">${c.debut || "ARSIP TERKUNCI"}</span>
            </div>
          `;
        return `
          <article class="char-card" data-char-idx="${idx}" data-char-series="${ownerIdx}" tabindex="0">
            <div class="char-portrait">
              ${media}
              <span class="char-sector">${c.sector}</span>
            </div>
            <div class="char-body">
              <h3 class="char-name">${c.name}</h3>
              <div class="char-alias">${c.alias}</div>
              <p class="char-bio">${c.bio}</p>
              <span class="char-cta">BUKA DATABOOK &amp; STAT →</span>
            </div>
          </article>
        `;
      })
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
    const s = (all[seriesIdx] && all[seriesIdx].characters) ? all[seriesIdx] : getPrimarySeries();
    const resolvedSeriesIdx = (all[seriesIdx] && all[seriesIdx].characters) ? seriesIdx : 0;
    const c = s && s.characters[idx];
    if (!c) return;

    const media = c.portrait
      ? `<img src="${c.portrait}" alt="${c.name}" />`
      : `<div class="char-locked" style="min-height:420px;"><span class="char-monogram" style="font-size:96px;">${c.name.slice(0, 2)}</span><span class="char-locked-tag">${c.debut || "ARSIP TERKUNCI"}</span></div>`;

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
      <div class="char-modal-media">${media}<span class="char-sector">${c.sector}</span></div>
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
      openReader(resolvedSeriesIdx, c.debutEp || 0);
    });
    charModal.classList.remove("hidden");
  }

  // ==================== TEXTLESS KEY-ART GALLERY & LIGHTBOX ====================
  function renderGallery() {
    const s = getPrimarySeries();
    const grid = $("gallery-grid");
    if (!s || !s.gallery || !grid) return;

    grid.innerHTML = s.gallery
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
    const gal = getPrimarySeries().gallery || [];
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

  // ==================== SHELF & STUDIO LOG ====================
  function renderShelf() {
    const grid = $("shelf-grid");
    const all = getAllSeries();
    const totalEps = all.reduce((acc, s) => acc + s.episodes.length, 0);
    const totalChars = all.reduce((acc, s) => acc + (s.characters ? s.characters.length : 0), 0);
    const kicker = $("press-stats-kicker");
    if (kicker) {
      kicker.textContent = `KOLEKSI SERI // ${all.length} KOMIK · ${totalEps} EPISODE · ${totalChars} TOKOH DATABOOK`;
    }

    let filtered = all
      .map((s, idx) => ({ s, idx }))
      .filter(({ s }) => {
        if (state.shelfFilter === "all") return true;
        if (state.shelfFilter === "local") return Boolean(s.isLocal);
        return (s.tags || []).includes(state.shelfFilter);
      });

    if (state.shelfSort === "az") {
      filtered.sort((a, b) => a.s.title.localeCompare(b.s.title));
    } else if (state.shelfSort === "episodes") {
      filtered.sort((a, b) => b.s.episodes.length - a.s.episodes.length);
    }

    const cardsHtml = filtered
      .map(({ s, idx }) => {
        const isSelected = idx === state.activeSeriesIdx;
        const accent = s.accent || "#d62828";
        const coverHtml = s.cover
          ? `<img src="${s.cover}" alt="Sampul ${s.title}" loading="lazy" />`
          : `<div class="series-cover-placeholder"><span class="big-plus">PDF</span><strong>${s.title}</strong></div>`;
        return `
          <article class="series-card" style="border-top:5px solid ${accent};">
            <div class="series-cover">
              ${coverHtml}
              <span class="series-badge">${s.status || "SERIAL"}</span>
            </div>
            <div class="series-body">
              <h3 class="series-title">${s.title}</h3>
              <div class="series-sub">${s.genre || "Komik Lokal"} · ${s.episodes.length} Episode</div>
              <p class="series-desc">${s.synopsis || "Komik lokal siap dibaca di Cinema Reader."}</p>
              <div class="ep-actions">
                <button type="button" class="ep-read-btn" data-read-series="${idx}">BACA EP.01 →</button>
                <button type="button" class="ep-pdf-btn" data-select-series="${idx}">${isSelected ? "AKTIF ✓" : "PILIH SERI"}</button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    const addSlotCard = `
      <article class="series-card">
        <div class="series-cover">
          <div class="series-cover-placeholder">
            <span class="big-plus">+</span>
            <strong style="font-family:var(--font-mono);font-size:12px;letter-spacing:1.4px;">SLOT SERI KOMIK BERIKUTNYA</strong>
            <span style="font-size:12px;color:#9997a3;margin-top:8px;">Tarik gambar halaman atau file PDF langsung di browser</span>
          </div>
          <span class="series-badge">STUDIO SLOT</span>
        </div>
        <div class="series-body">
          <h3 class="series-title">TAMBAH KOMIKMU</h3>
          <div class="series-sub">JPG · PNG · WEBP · PDF · MULTI-SERI</div>
          <p class="series-desc">Uji baca komik buatanmu yang lain (termasuk file PDF) langsung di Cinema Reader, atau daftarkan permanen di catalog.js.</p>
          <div class="ep-actions">
            <button type="button" class="ep-read-btn" id="shelf-open-importer">+ BUKA IMPORTER</button>
          </div>
        </div>
      </article>
    `;

    grid.innerHTML = cardsHtml + addSlotCard;

    grid.querySelectorAll("[data-read-series]").forEach((btn) => {
      btn.addEventListener("click", () => openReader(Number(btn.dataset.readSeries), 0));
    });
    grid.querySelectorAll("[data-select-series]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectSeries(Number(btn.dataset.selectSeries));
        document.getElementById("featured").scrollIntoView({ behavior: "smooth" });
      });
    });
    const shelfBtn = $("shelf-open-importer");
    if (shelfBtn) shelfBtn.addEventListener("click", openImporter);
  }

  function renderStudioLog() {
    const creator = state.catalog.creator;
    const el = $("studio-grid");
    if (!creator || !el) return;

    const rmRows = creator.roadmap
      .map(
        (r) => `
        <div class="roadmap-row">
          <span class="roadmap-code">${r.label}</span>
          <span>${r.title}</span>
          <span class="ep-pill ${r.status === "SELESAI" ? "ep-pill-live" : r.status === "BERJALAN" ? "ep-pill-read" : ""}">${r.status}</span>
        </div>
      `
      )
      .join("");

    el.innerHTML = `
      <article class="studio-card">
        <span class="mono-tag tag-red">KOLOFON STUDIO</span>
        <h3 style="font-family:var(--font-display);font-size:34px;letter-spacing:1.2px;">${creator.name}</h3>
        <div class="mono-note">${creator.role}</div>
        <p style="font-size:14.5px;line-height:1.6;color:var(--ink-body);">${creator.bio}</p>
        <div style="margin-top:auto;padding-top:14px;border-top:var(--border);display:flex;flex-direction:column;gap:6px;">
          <span class="section-kicker">TEASER SEASON 2 // RAHASIA</span>
          <strong style="font-family:var(--font-display);font-size:24px;letter-spacing:1px;">ARC DEWAN PUSAT</strong>
          <span class="mono-note">Setelah Raja Besi tumbang di Menara Baja, faksi gedung tinggi pusat kota mulai bergerak.</span>
        </div>
      </article>
      <article class="studio-card">
        <span class="mono-tag">ROADMAP PRODUKSI SEASON 1</span>
        <div class="roadmap-list">${rmRows}</div>
        <div style="font-family:var(--font-mono);font-size:11.5px;color:var(--ink-muted);margin-top:auto;">
          Perintah rebuild otomatis: <code style="color:var(--red);font-weight:700;">python engine\\build_episode.py --all</code>
        </div>
      </article>
    `;
  }

  // ==================== GLOBAL LIVE SEARCH (/) ====================
  function runSearch(q) {
    const query = q.trim().toLowerCase();
    if (!query) {
      searchDropdown.classList.add("hidden");
      return;
    }

    const hits = [];
    getAllSeries().forEach((s, sIdx) => {
      if (s.title.toLowerCase().includes(query)) {
        hits.push({ type: "SERI KOMIK", title: s.title, action: () => openReader(sIdx, 0) });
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
        if (c.name.toLowerCase().includes(query) || c.alias.toLowerCase().includes(query) || c.sector.toLowerCase().includes(query)) {
          hits.push({
            type: `KARAKTER · ${s.title}`,
            title: `${c.name} — ${c.alias}`,
            action: () => openCharModal(cIdx, sIdx)
          });
        }
      });
    });

    if (!hits.length) {
      searchDropdown.innerHTML = `<div class="search-item"><span class="search-item-type">TIDAK DITEMUKAN</span><span class="search-item-title">Coba: Damar, Bima, Peron 4, Ep 1</span></div>`;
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

  // ==================== OPTIONAL RAIN AMBIENCE (WEB AUDIO API) ====================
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

  // ==================== CINEMA WEBTOON READER v2.0 ====================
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
    hudBookmarkBtn.textContent = savedBm ? "★ DISIMPAN" : "☆ SIMPAN";
    hudBookmarkBtn.classList.toggle("active", savedBm);
  }

  function renderReaderPages() {
    const s = getActiveSeries();
    const ep = s && s.episodes[state.activeEpisodeIdx];
    if (!ep) return;

    readerView.dataset.mode = state.readerMode;
    hudModeBtn.textContent = state.readerMode === "scroll" ? "MODE: SCROLL" : "MODE: FLIP";

    if (ep.isPdf) {
      flipNavBar.classList.add("hidden");
      readerStrip.innerHTML = `<iframe src="${ep.pdf}" class="reader-pdf-frame" title="${ep.title}"></iframe>`;
      return;
    }

    if (state.readerMode === "scroll") {
      flipNavBar.classList.add("hidden");
      readerStrip.innerHTML = ep.pages
        .map((src, i) => `<img src="${src}" alt="${s.title} Ep ${ep.number} Halaman ${i + 1}" />`)
        .join("");
    } else {
      stopAutoScroll();
      state.flipPageIdx = Math.min(state.flipPageIdx, ep.pages.length - 1);
      const src = ep.pages[state.flipPageIdx];
      readerStrip.innerHTML = `<img src="${src}" alt="${s.title} Ep ${ep.number} Halaman ${state.flipPageIdx + 1}" />`;
      flipIndicator.textContent = `HALAMAN ${state.flipPageIdx + 1} / ${ep.pages.length}`;
      flipNavBar.classList.remove("hidden");
      readerView.scrollTop = 0;
    }
  }

  function renderNotes() {
    const s = getActiveSeries();
    const ep = s && s.episodes[state.activeEpisodeIdx];
    if (!s || !ep) return;
    const k = epKey(s.id, ep.id);
    const items = state.notes[k] || [];
    const ul = $("notes-list");

    if (!items.length) {
      ul.innerHTML = `<li class="note-item" style="color:#8c8a96;">Belum ada catatan untuk episode ini.</li>`;
      return;
    }
    ul.innerHTML = items
      .map(
        (n, i) => `
        <li class="note-item">
          <div>
            <span class="note-time">${n.time}</span>
            <span>${escapeHtml(n.text)}</span>
          </div>
          <button type="button" class="note-del" data-del-note="${i}">HAPUS</button>
        </li>
      `
      )
      .join("");

    ul.querySelectorAll("[data-del-note]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.notes[k].splice(Number(btn.dataset.delNote), 1);
        persist();
        renderNotes();
      });
    });
  }

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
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
    renderNotes();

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
      : `AKHIR ${s.season || "SERI"} — ${s.title}`;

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
    renderEpisodes();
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
    if (!ep || ep.isPdf) return;
    const next = state.flipPageIdx + delta;
    if (next >= 0 && next < ep.pages.length) {
      state.flipPageIdx = next;
      renderReaderPages();
    }
  }

  // ==================== LOCAL COMIC IMPORTER (IMAGES + PDF) ====================
  function openImporter() {
    importerModal.classList.remove("hidden");
    importStatus.textContent = "Pilih file gambar (.jpg/.png/.webp) atau 1 file komik (.pdf).";
  }

  function closeImporter() {
    importerModal.classList.add("hidden");
  }

  function handleImportedFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;

    const pdfFile = files.find((f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"));
    const images = naturalSortFiles(files).filter((f) => f.type.startsWith("image/"));

    if (!pdfFile && !images.length) {
      importStatus.textContent = "Format belum didukung. Pilih gambar (.jpg/.png/.webp) atau file .pdf.";
      return;
    }

    const fallbackName = pdfFile ? pdfFile.name.replace(/\.pdf$/i, "") : `KOMIK LOKAL #${state.localSeriesList.length + 1}`;
    const title = ((localTitleInput.value || "").trim() || fallbackName).toUpperCase();
    const localId = `local-${Date.now()}`;

    let newSeries;
    if (pdfFile) {
      const pdfUrl = URL.createObjectURL(pdfFile);
      newSeries = {
        id: localId,
        title,
        season: "PDF LOKAL",
        genre: "Impor PDF",
        tags: ["local"],
        status: "PDF LOKAL",
        isLocal: true,
        cover: null,
        synopsis: `File PDF lokal (${pdfFile.name}) dibuka langsung di Cinema Reader.`,
        episodes: [
          {
            id: "ep01",
            number: 1,
            title,
            time_of_day: "Preview PDF Lokal",
            isPdf: true,
            pages: [],
            pdf: pdfUrl,
            art_done: 0,
            art_total: 0
          }
        ]
      };
    } else {
      const urls = images.map((f) => URL.createObjectURL(f));
      newSeries = {
        id: localId,
        title,
        season: "IMPOR LOKAL",
        genre: "Impor Studio",
        tags: ["local"],
        status: "LOKAL",
        isLocal: true,
        cover: urls[0],
        synopsis: `${images.length} halaman diimpor langsung di browser untuk mode Vertical Scroll & Manga Flip.`,
        episodes: [
          {
            id: "ep01",
            number: 1,
            title,
            time_of_day: "Preview Lokal",
            thumb: urls[0],
            pages: urls,
            pdf: null,
            art_done: 0,
            art_total: 0
          }
        ]
      };
    }

    state.localSeriesList.push(newSeries);
    const newSeriesIdx = getAllSeries().length - 1;
    localTitleInput.value = "";
    localFilesInput.value = "";
    closeImporter();
    renderShelf();
    openReader(newSeriesIdx, 0);
  }

  // ==================== EVENT LISTENERS ====================
  $("hero-read-btn").addEventListener("click", () => openReader(state.activeSeriesIdx, 0));
  $("hero-prev-series").addEventListener("click", () => selectSeries(state.activeSeriesIdx - 1));
  $("hero-next-series").addEventListener("click", () => selectSeries(state.activeSeriesIdx + 1));
  $("shelf-sort").addEventListener("change", (e) => {
    state.shelfSort = e.target.value;
    renderShelf();
  });
  $("open-importer-btn").addEventListener("click", openImporter);
  $("close-importer-btn").addEventListener("click", closeImporter);
  importerModal.addEventListener("click", (e) => {
    if (e.target === importerModal) closeImporter();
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

  dropAreaTrigger.addEventListener("click", () => localFilesInput.click());
  localFilesInput.addEventListener("change", (e) => handleImportedFiles(e.target.files));

  ["dragenter", "dragover"].forEach((ev) => {
    dropAreaTrigger.addEventListener(ev, (e) => {
      e.preventDefault();
      dropAreaTrigger.classList.add("drag-over");
    });
  });
  ["dragleave", "drop"].forEach((ev) => {
    dropAreaTrigger.addEventListener(ev, (e) => {
      e.preventDefault();
      dropAreaTrigger.classList.remove("drag-over");
    });
  });
  dropAreaTrigger.addEventListener("drop", (e) => handleImportedFiles(e.dataTransfer.files));

  // Episode bookmark filter
  $("episode-filters").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-ep-filter]");
    if (!btn) return;
    state.epFilter = btn.dataset.epFilter;
    $("episode-filters").querySelectorAll(".filter-btn").forEach((b) => b.classList.toggle("active", b === btn));
    renderEpisodes();
  });

  // Shelf filters
  $("shelf-filters").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-filter]");
    if (!btn) return;
    state.shelfFilter = btn.dataset.filter;
    $("shelf-filters").querySelectorAll(".filter-btn").forEach((b) => b.classList.toggle("active", b === btn));
    renderShelf();
  });

  // Reader HUD controls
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

  // Episode creator notes form
  $("note-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $("note-input");
    const text = input.value.trim();
    if (!text) return;
    const s = getActiveSeries();
    const ep = s && s.episodes[state.activeEpisodeIdx];
    if (!s || !ep) return;
    const k = epKey(s.id, ep.id);
    state.notes[k] = state.notes[k] || [];
    const now = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
    state.notes[k].unshift({ text, time: `CATATAN · ${now}` });
    input.value = "";
    persist();
    renderNotes();
  });

  // Global keyboard shortcuts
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
    renderSectorInspector();
    renderDossier();
    renderGallery();
    renderShelf();
    renderStudioLog();
    updateResumeButton();
  }

  renderAllHome();
})();
