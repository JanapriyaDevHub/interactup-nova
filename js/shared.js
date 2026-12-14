/* ==========================================================================
   InteractUp Shared Ecosystem Shell
   - Unified Header, Ecosystem Drawer, Breadcrumbs & Global Search (Ctrl+K)
   - Floating Particle Network & Subtle Cursor Interactions (Reduced-Motion Safe)
   - Optional Web Audio Sound Synthesizer with Persistent ON/OFF Control
   - Scroll-Reveal Animations & Partner/Volunteer Confirmation Modals
   ========================================================================== */

(function () {
  const ROOT = document.body.getAttribute("data-root") || ".";
  const PAGE_ID = document.body.getAttribute("data-page") || "home";
  const DATA = window.INTERACTUP_DATA || {};

  function resolveUrl(rel) {
    if (!rel) return "#";
    if (/^(https?:|mailto:|tel:|#)/i.test(rel)) return rel;
    return ROOT === "." ? rel : `${ROOT}/${rel}`;
  }

  /* ----------------------------------------------------------------------
     1. Sound Effects Engine (User-Gesture Safe, Persistent Preference)
     ---------------------------------------------------------------------- */
  let audioCtx = null;
  let soundEnabled = localStorage.getItem("interactup_sound") !== "off";

  function getAudioCtx() {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    if (!audioCtx) audioCtx = new AudioCtor();
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function playTone(freq, delay, duration, volume, type = "sine") {
    if (!soundEnabled) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + delay;
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    } catch (_) {}
  }

  window.interactupAudio = {
    playClick: () => {
      playTone(680, 0, 0.06, 0.06, "triangle");
      playTone(510, 0.035, 0.07, 0.045, "sine");
    },
    playSuccess: () => {
      [440, 554, 659, 880].forEach((f, i) => playTone(f, i * 0.07, 0.14, 0.06, "sine"));
    },
    playChime: (freqs) => {
      (freqs || [440, 659]).forEach((f, i) => playTone(f, i * 0.07, 0.12, 0.05, "sine"));
    }
  };

  /* ----------------------------------------------------------------------
     2. Render Unified Header, Ecosystem Drawer, Search Modal & Footer
     ---------------------------------------------------------------------- */
  function renderShell() {
    const skip = document.createElement("a");
    skip.href = "#main-content";
    skip.className = "skip-link";
    skip.textContent = "Skip to main content";
    document.body.prepend(skip);

    const canvas = document.createElement("canvas");
    canvas.id = "particles-canvas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.prepend(canvas);

    const headerMount = document.getElementById("site-header-mount");
    if (headerMount) {
      const isLoggedIn = Boolean(localStorage.getItem("interactup_auth_token"));
      headerMount.innerHTML = `
        <header class="site-header">
          <a class="brand" href="${resolveUrl("index.html")}">
            <img src="${resolveUrl("assets/images/logo.png")}" alt="InteractUp Logo" onerror="this.style.display='none'">
            <span>INTERACT<span class="accent">UP</span></span>
          </a>
          <nav class="main-nav" aria-label="Primary Navigation">
            <a href="${resolveUrl("index.html")}" class="${PAGE_ID === "home" ? "active" : ""}">Home</a>
            <a href="${resolveUrl("pages/initiatives.html")}" class="${PAGE_ID === "initiatives" ? "active" : ""}">Initiatives</a>
            <a href="${resolveUrl("pages/immersion.html")}" class="${PAGE_ID === "immersion" ? "active" : ""}">Immersion</a>
            <a href="${resolveUrl("pages/speak-booth.html")}" class="${PAGE_ID === "speak-booth" ? "active" : ""}">Speak Booth</a>
            <a href="${resolveUrl("pages/announcements.html")}" class="${PAGE_ID === "announcements" ? "active" : ""}">Events</a>
            <a href="${resolveUrl("pages/committee.html")}" class="${PAGE_ID === "committee" ? "active" : ""}">Committee</a>
            <a href="${resolveUrl("pages/impact-brand.html")}" class="${PAGE_ID === "impact-brand" ? "active" : ""}">Impact</a>
          </nav>
          <div class="header-actions">
            <button type="button" class="icon-btn" id="btn-global-search" aria-label="Search website (Ctrl+K)">
              <span aria-hidden="true">⌕</span> <span class="hide-sm">Search</span>
            </button>
            <a href="${resolveUrl("pages/portal.html")}" class="outline-pill ${isLoggedIn ? "portal-active" : ""}" id="header-portal-link">
              ${isLoggedIn ? "Member Dashboard" : "Member Portal"}
            </a>
            <button type="button" class="menu-toggle" id="btn-drawer-open" aria-label="Open ecosystem menu" aria-expanded="false" aria-controls="ecosystem-drawer">☰</button>
          </div>
        </header>
      `;
    }

    const drawerMarkup = `
      <div class="drawer-overlay" id="drawer-overlay"></div>
      <aside class="ecosystem-drawer" id="ecosystem-drawer" aria-label="InteractUp Ecosystem Navigation">
        <div class="drawer-top">
          <span>INTERACTUP ECOSYSTEM</span>
          <button type="button" class="drawer-close" id="btn-drawer-close" aria-label="Close navigation drawer">✕</button>
        </div>

        <span class="drawer-group-label">Core &amp; Discovery</span>
        <a class="drawer-link ${PAGE_ID === "home" ? "active" : ""}" href="${resolveUrl("index.html")}">01 / Home Lounge</a>
        <a class="drawer-link ${PAGE_ID === "initiatives" ? "active" : ""}" href="${resolveUrl("pages/initiatives.html")}">02 / Initiatives &amp; Opportunity Finder <span class="drawer-badge">13</span></a>
        <a class="drawer-link ${PAGE_ID === "circle-matches" ? "active" : ""}" href="${resolveUrl("pages/circle-matches.html")}">03 / Find Your Circle</a>
        <a class="drawer-link ${PAGE_ID === "announcements" ? "active" : ""}" href="${resolveUrl("pages/announcements.html")}">04 / Announcements &amp; Calendar</a>

        <span class="drawer-group-label">Speaking, Immersion &amp; Growth</span>
        <a class="drawer-link ${PAGE_ID === "speak-booth" ? "active" : ""}" href="${resolveUrl("pages/speak-booth.html")}">05 / 30s Speaker Booth</a>
        <a class="drawer-link ${PAGE_ID === "streak-arena" ? "active" : ""}" href="${resolveUrl("pages/streak-arena.html")}">06 / Certificate Streak &amp; LinkedIn</a>
        <a class="drawer-link ${PAGE_ID === "immersion" ? "active" : ""}" href="${resolveUrl("pages/immersion.html")}">07 / University Immersion (Delhi)</a>
        <a class="drawer-link ${PAGE_ID === "event-gallery" ? "active" : ""}" href="${resolveUrl("pages/event-gallery.html")}">08 / Live Experience Gallery</a>

        <span class="drawer-group-label">Ventures, Learning &amp; Governance</span>
        <a class="drawer-link ${PAGE_ID === "startup-launch" ? "active" : ""}" href="${resolveUrl("pages/startup-launch.html")}">09 / Startup Launchpad &amp; Projects</a>
        <a class="drawer-link ${PAGE_ID === "mind-nutrients" ? "active" : ""}" href="${resolveUrl("pages/mind-nutrients.html")}">10 / Mind Nutrients</a>
        <a class="drawer-link ${PAGE_ID === "committee" ? "active" : ""}" href="${resolveUrl("pages/committee.html")}">11 / National Core Committee</a>
        <a class="drawer-link ${PAGE_ID === "impact-brand" ? "active" : ""}" href="${resolveUrl("pages/impact-brand.html")}">12 / Impact, Brand &amp; Policy</a>

        <span class="drawer-group-label">Member Workspace</span>
        <a class="drawer-link ${PAGE_ID === "portal" ? "active" : ""}" href="${resolveUrl("pages/portal.html")}">13 / Member Dashboard, Tracker &amp; Admin</a>
      </aside>
    `;
    document.body.insertAdjacentHTML("beforeend", drawerMarkup);

    /* Global Search Modal */
    const searchModalMarkup = `
      <div class="modal-backdrop" id="global-search-modal" role="dialog" aria-modal="true" aria-labelledby="global-search-title">
        <div class="modal-dialog">
          <div class="modal-header">
            <div>
              <span class="eyebrow">GLOBAL SEARCH</span>
              <h2 id="global-search-title" style="margin:4px 0 0;font-size:1.35rem;">Search InteractUp Ecosystem</h2>
            </div>
            <button type="button" class="modal-close" id="btn-close-search" aria-label="Close search">✕</button>
          </div>
          <div class="field" style="margin-bottom:8px;">
            <label for="global-search-input">Search initiatives, pages, live projects, FAQs, or topics</label>
            <input type="search" id="global-search-input" placeholder="e.g. Mystery Audit, Mind Nutrients, Fluency, Immersion, Delhi..." autocomplete="off">
          </div>
          <div class="search-results-list" id="global-search-results" aria-live="polite"></div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML("beforeend", searchModalMarkup);

    /* Partner Inquiry Modal (Shared across pages) */
    const partnerModalMarkup = `
      <div class="modal-backdrop" id="modal-partner-inquiry" role="dialog" aria-modal="true" aria-labelledby="partner-modal-title">
        <div class="modal-dialog">
          <div class="modal-header">
            <div>
              <span class="eyebrow">PARTNERSHIPS &amp; COLLABORATIONS</span>
              <h2 id="partner-modal-title" style="margin:4px 0 0;font-size:1.3rem;">Collaborate With InteractUp</h2>
            </div>
            <button type="button" class="modal-close" id="btn-close-partner" aria-label="Close partner modal">✕</button>
          </div>
          <p class="lead-copy" style="font-size:13.5px;margin-bottom:16px;">Choose how your college or organization would like to partner with InteractUp's pan-India network (6,000+ members across 45+ campuses). Selecting an option opens a pre-filled WhatsApp message to +91 83838 48516.</p>
          <div style="display:grid;gap:10px;">
            <button type="button" class="lp-track-btn partner-choice-btn" data-wa-msg="Hi InteractUp team, we are from a college and want to explore opening an InteractUp College Collaboration / Campus Chapter & skill development sessions for our students.">
              <strong>College Collaboration / Campus Chapter</strong>
              <small>Host Immersion programs, speaking/casing cohorts &amp; launch InteractUp on campus</small>
            </button>
            <button type="button" class="lp-track-btn partner-choice-btn" data-wa-msg="Hi InteractUp team, we want to partner on a Pan-India Live Project (Mystery Audit / Fixed Asset Audit / Stock Audit / Field Research) with your pan-India student & campus network.">
              <strong>Pan-India Live Project &amp; Field Audits</strong>
              <small>Mystery Audits, Fixed Asset Audits, Stock Audits &amp; pan-India field research</small>
            </button>
            <button type="button" class="lp-track-btn partner-choice-btn" data-wa-msg="Hi InteractUp team, we are a brand/company interested in hosting a premium managed competition or youth awareness campaign with InteractUp.">
              <strong>Branded Competition &amp; Youth Awareness</strong>
              <small>End-to-end flagship competitions &amp; authentic campus branding across India</small>
            </button>
          </div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML("beforeend", partnerModalMarkup);

    /* Footer */
    const footerMount = document.getElementById("site-footer-mount");
    if (footerMount) {
      footerMount.innerHTML = `
        <footer class="site-footer">
          <div class="container">
            <div class="footer-grid">
              <div>
                <a class="brand" href="${resolveUrl("index.html")}">
                  <img src="${resolveUrl("assets/images/logo.png")}" alt="InteractUp Logo" onerror="this.style.display='none'">
                  <span>INTERACT<span class="accent">UP</span></span>
                </a>
                <p class="lead-copy" style="font-size:13px;margin-top:12px;">
                  A 100% free global public speaking, debate, and leadership community empowering students across every discipline, working professionals, and founders worldwide.
                </p>
                <div class="btn-row" style="margin-top:14px;">
                  <a class="btn btn-sm" href="${DATA.contact.linkedinUrl}" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
                  <a class="btn btn-sm" href="${DATA.contact.instagramUrl}" target="_blank" rel="noopener noreferrer">Instagram ↗</a>
                  <a class="btn btn-sm" href="${DATA.contact.whatsappDirectUrl}" target="_blank" rel="noopener noreferrer">WhatsApp ↗</a>
                </div>
              </div>
              <div class="footer-links">
                <strong style="color:var(--white);font-family:var(--font-display);font-size:12px;letter-spacing:1.5px;text-transform:uppercase;margin-bottom:4px;">Ecosystem</strong>
                <a href="${resolveUrl("pages/initiatives.html")}">13+ Initiatives &amp; Opportunity Finder</a>
                <a href="${resolveUrl("pages/speak-booth.html")}">30-Second Speaker Booth</a>
                <a href="${resolveUrl("pages/immersion.html")}">University Immersion (New Delhi)</a>
                <a href="${resolveUrl("pages/streak-arena.html")}">Certificate Streak &amp; LinkedIn Builder</a>
                <a href="${resolveUrl("pages/circle-matches.html")}">Find Your Circle</a>
              </div>
              <div class="footer-links">
                <strong style="color:var(--white);font-family:var(--font-display);font-size:12px;letter-spacing:1.5px;text-transform:uppercase;margin-bottom:4px;">Community &amp; Governance</strong>
                <a href="${resolveUrl("pages/announcements.html")}">Announcements &amp; Event Calendar</a>
                <a href="${resolveUrl("pages/committee.html")}">National Core Committee</a>
                <a href="${resolveUrl("pages/startup-launch.html")}">Startup Launchpad &amp; Live Projects</a>
                <a href="${resolveUrl("pages/mind-nutrients.html")}">Mind Nutrients</a>
                <a href="${resolveUrl("pages/portal.html")}">Member Portal &amp; Skill Tracker</a>
              </div>
            </div>
            <div class="footer-bottom">
              <span>© <span data-year></span> InteractUp Community · Discover. Develop. Grow.</span>
              <span>Official Website: <a href="https://interactup.in/" target="_blank" rel="noopener noreferrer" style="color:var(--yellow);">interactup.in ↗</a> · Contact: ${DATA.contact.whatsappDisplay}</span>
            </div>
          </div>
        </footer>
      `;
    }

    document.querySelectorAll("[data-year]").forEach((el) => {
      el.textContent = String(new Date().getFullYear());
    });

    /* Sound toggle button */
    const soundBtn = document.createElement("button");
    soundBtn.type = "button";
    soundBtn.className = "sound-toggle";
    const syncSoundBtn = () => {
      soundBtn.textContent = soundEnabled ? "♫ SOUND ON" : "♪ SOUND OFF";
      soundBtn.setAttribute("aria-pressed", String(soundEnabled));
    };
    syncSoundBtn();
    soundBtn.title = "Toggle interface sound effects";
    soundBtn.addEventListener("click", () => {
      soundEnabled = !soundEnabled;
      localStorage.setItem("interactup_sound", soundEnabled ? "on" : "off");
      syncSoundBtn();
      if (soundEnabled) window.interactupAudio.playClick();
    });
    document.body.appendChild(soundBtn);
  }

  /* ----------------------------------------------------------------------
     3. Wire Drawer, Search, Partner Modal & Sound Triggers
     ---------------------------------------------------------------------- */
  function wireShellInteractions() {
    const drawer = document.getElementById("ecosystem-drawer");
    const overlay = document.getElementById("drawer-overlay");
    const openBtn = document.getElementById("btn-drawer-open");
    const closeBtn = document.getElementById("btn-drawer-close");
    let lastFocusedBeforeModal = null;

    function syncBodyScrollLock() {
      const hasOpen =
        (drawer && drawer.classList.contains("open")) ||
        Boolean(document.querySelector(".modal-backdrop.open"));
      document.body.classList.toggle("modal-open", hasOpen);
    }

    function setDrawer(open) {
      if (!drawer || !overlay) return;
      if (open) lastFocusedBeforeModal = document.activeElement;
      drawer.classList.toggle("open", open);
      overlay.classList.toggle("open", open);
      syncBodyScrollLock();
      if (openBtn) openBtn.setAttribute("aria-expanded", String(open));
      if (open && closeBtn) closeBtn.focus();
      else if (!open && lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === "function") {
        lastFocusedBeforeModal.focus();
        lastFocusedBeforeModal = null;
      }
    }

    if (openBtn) openBtn.addEventListener("click", () => { window.interactupAudio.playClick(); setDrawer(true); });
    if (closeBtn) closeBtn.addEventListener("click", () => setDrawer(false));
    if (overlay) overlay.addEventListener("click", () => setDrawer(false));

    /* Global Search */
    const searchModal = document.getElementById("global-search-modal");
    const searchInput = document.getElementById("global-search-input");
    const searchResults = document.getElementById("global-search-results");
    const openSearchBtn = document.getElementById("btn-global-search");
    const closeSearchBtn = document.getElementById("btn-close-search");

    function buildSearchItems() {
      const items = [];
      (DATA.searchPages || []).forEach((p) => items.push({ kind: "Page", title: p.title, desc: p.desc, url: resolveUrl(p.url) }));
      (DATA.initiatives || []).forEach((i) => items.push({ kind: `Initiative · ${i.cost}`, title: i.name, desc: i.desc, url: resolveUrl(`pages/initiatives.html#${i.id}`) }));
      (DATA.liveProjectTracks || []).forEach((t) => items.push({ kind: "Live Project Track", title: t.title, desc: t.desc, url: resolveUrl(`index.html#live-projects`) }));
      (DATA.faqs || []).forEach((f) => items.push({ kind: "FAQ", title: f.q, desc: f.a, url: resolveUrl(`index.html#faq`) }));
      return items;
    }

    const searchIndex = buildSearchItems();

    function renderSearch(query) {
      if (!searchResults) return;
      const q = (query || "").trim().toLowerCase();
      const matches = q
        ? searchIndex.filter((it) => `${it.title} ${it.desc} ${it.kind}`.toLowerCase().includes(q)).slice(0, 12)
        : searchIndex.slice(0, 7);

      if (!matches.length) {
        searchResults.innerHTML = `<div class="empty-state">No matches found for "<strong>${escapeHtml(query)}</strong>". Try searching for Fluency, Mystery Audit, Immersion, Mind Nutrients, or Committee.</div>`;
        return;
      }
      searchResults.innerHTML = matches
        .map(
          (m) => `
          <a class="search-result-item" href="${m.url}">
            <span class="card-kicker">${escapeHtml(m.kind)}</span>
            <strong>${escapeHtml(m.title)}</strong>
            <span>${escapeHtml(m.desc)}</span>
          </a>`
        )
        .join("");
    }

    function openSearch() {
      if (!searchModal) return;
      lastFocusedBeforeModal = document.activeElement;
      searchModal.classList.add("open");
      syncBodyScrollLock();
      renderSearch(searchInput ? searchInput.value : "");
      if (searchInput) setTimeout(() => searchInput.focus(), 40);
    }

    function closeSearch() {
      if (!searchModal) return;
      searchModal.classList.remove("open");
      syncBodyScrollLock();
      if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === "function") {
        lastFocusedBeforeModal.focus();
        lastFocusedBeforeModal = null;
      }
    }

    if (openSearchBtn) openSearchBtn.addEventListener("click", () => { window.interactupAudio.playClick(); openSearch(); });
    if (closeSearchBtn) closeSearchBtn.addEventListener("click", closeSearch);
    if (searchModal) searchModal.addEventListener("click", (e) => { if (e.target === searchModal) closeSearch(); });
    if (searchResults) searchResults.addEventListener("click", (e) => {
      if (e.target.closest(".search-result-item")) closeSearch();
    });
    if (searchInput) searchInput.addEventListener("input", (e) => renderSearch(e.target.value));

    /* Partner Modal */
    const partnerModal = document.getElementById("modal-partner-inquiry");
    const closePartnerBtn = document.getElementById("btn-close-partner");
    document.querySelectorAll(".btn-open-partner-modal").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.interactupAudio.playClick();
        lastFocusedBeforeModal = document.activeElement;
        if (partnerModal) {
          partnerModal.classList.add("open");
          syncBodyScrollLock();
          if (closePartnerBtn) closePartnerBtn.focus();
        }
      });
    });
    function closePartnerModal() {
      if (!partnerModal) return;
      partnerModal.classList.remove("open");
      syncBodyScrollLock();
      if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === "function") {
        lastFocusedBeforeModal.focus();
        lastFocusedBeforeModal = null;
      }
    }
    if (closePartnerBtn) closePartnerBtn.addEventListener("click", closePartnerModal);
    if (partnerModal) partnerModal.addEventListener("click", (e) => { if (e.target === partnerModal) closePartnerModal(); });
    document.querySelectorAll(".partner-choice-btn[data-wa-msg]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const msg = btn.getAttribute("data-wa-msg");
        closePartnerModal();
        window.interactupAudio.playClick();
        window.open(`https://wa.me/${DATA.contact.whatsappNumber}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
      });
    });

    /* Global Keyboard Shortcuts */
    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openSearch();
      }
      if (e.key === "Escape") {
        setDrawer(false);
        closeSearch();
        closePartnerModal();
        document.querySelectorAll(".modal-backdrop.open").forEach((m) => m.classList.remove("open"));
        syncBodyScrollLock();
      }
    });

    /* Subtle click audio on interactive controls */
    document.addEventListener("click", (e) => {
      const target = e.target.closest("button, .btn, a.card, .filter-pill, .lp-track-btn");
      if (!target || target.classList.contains("sound-toggle")) return;
      window.interactupAudio.playClick();
    });

    window.interactupSyncHeaderPortal = function (loggedIn) {
      const link = document.getElementById("header-portal-link");
      if (!link) return;
      link.textContent = loggedIn ? "Member Dashboard" : "Member Portal";
      link.classList.toggle("portal-active", Boolean(loggedIn));
    };
  }

  /* ----------------------------------------------------------------------
     4. Floating Particle Field, Cursor Glow & Scroll Reveals
     ---------------------------------------------------------------------- */
  function initVisualEffects() {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!reducedMotion) {
      let lastSpark = 0;
      document.addEventListener("pointermove", (e) => {
        document.body.style.setProperty("--pointer-x", `${e.clientX}px`);
        document.body.style.setProperty("--pointer-y", `${e.clientY}px`);
        const now = Date.now();
        if (e.pointerType !== "touch" && now - lastSpark > 95) {
          lastSpark = now;
          const spark = document.createElement("span");
          spark.className = "cursor-spark";
          spark.style.left = `${e.clientX}px`;
          spark.style.top = `${e.clientY}px`;
          document.body.appendChild(spark);
          setTimeout(() => spark.remove(), 550);
        }
      });

      const canvas = document.getElementById("particles-canvas");
      if (canvas && canvas.getContext) {
        const ctx = canvas.getContext("2d");
        let pts = [];
        const count = window.innerWidth <= 720 ? 28 : 54;

        function resize() {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          canvas.width = window.innerWidth * dpr;
          canvas.height = window.innerHeight * dpr;
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          pts = Array.from({ length: count }, () => ({
            x: Math.random() * window.innerWidth,
            y: Math.random() * window.innerHeight,
            r: Math.random() * 1.7 + 0.6,
            vx: (Math.random() - 0.5) * 0.35,
            vy: (Math.random() - 0.5) * 0.35,
            a: Math.random() * 0.35 + 0.14
          }));
        }

        function tick() {
          ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
          for (const p of pts) {
            p.x += p.vx;
            p.y += p.vy;
            if (p.x < 0 || p.x > window.innerWidth) p.vx *= -1;
            if (p.y < 0 || p.y > window.innerHeight) p.vy *= -1;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 223, 0, ${p.a})`;
            ctx.fill();
          }
          requestAnimationFrame(tick);
        }

        window.addEventListener("resize", resize);
        resize();
        tick();
      }
    }

    /* Scroll reveal observer */
    const revealEls = document.querySelectorAll(".reveal");
    if (reducedMotion || typeof IntersectionObserver === "undefined") {
      revealEls.forEach((el) => el.classList.add("visible"));
    } else {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("visible");
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08 }
      );
      revealEls.forEach((el) => obs.observe(el));
    }
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  window.interactupEscape = escapeHtml;

  document.addEventListener("DOMContentLoaded", () => {
    renderShell();
    wireShellInteractions();
    initVisualEffects();
  });
})();
