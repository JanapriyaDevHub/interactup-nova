# InteractUp Ecosystem — Complete Redesign & Digital Platform

A complete, responsive, accessible digital ecosystem for **InteractUp** (`https://interactup.in/`), combining verified official InteractUp content, all original `interactup--nova` workflows, new community/member features, and a zero-dependency Node.js reference backend.

> **Deployment Note:** Do **not** replace the live GitHub Pages site until reviewed and approved. When deploying to GitHub Pages, only the static frontend (`index.html`, `pages/`, `css/`, `js/`, `assets/`) runs on GitHub Pages; authenticated backend features require hosting `backend/` separately (see Architecture below).

---

## Feature Categories

### 1. ORIGINAL (Preserved from `interactup--nova`)
- Deep Graphite (`#2D2E31`), Soft Cloud White (`#F5F5F0`), and Sunshine Yellow (`#FFDF00`) visual identity with floating particles, subtle cursor-follow glow, scroll reveals, and optional Web Audio UI sound toggle (`♫ SOUND ON / OFF`).
- Home Lounge, University Immersion (`pages/immersion.html`), 30-Second Speaker Booth (`pages/speak-booth.html`), Event Gallery (`pages/event-gallery.html`), Streak Arena & LinkedIn Portfolio Builder (`pages/streak-arena.html`), Circle Matches (`pages/circle-matches.html`), Announcements (`pages/announcements.html`), National Core Committee (`pages/committee.html`), Startup Launch (`pages/startup-launch.html`), Mind Nutrients (`pages/mind-nutrients.html`), and Impact & Brand (`pages/impact-brand.html`).

### 2. OFFICIAL ADDITIONS (Verified from `https://interactup.in/`)
- Verified impact metrics (`6,000+` members, `45+` campus chapters, `120+` showcases, `15,000+` verified connections, `98%` confidence gain).
- All **13 official ecosystems** preserved with exact names, purpose, audience, activities, benefits, and verified links (`Core Student Community`, `InteractUp Professionals`, `Fluency & Weekend Sessions`, `Mind Nutrients`, `Live Projects`, `InspireTalk (Leadership)`, `Theatre Group`, `LinkedIn Personal Branding`, `Blueprint Syndicate`, `Start-Up Group`, `Connect Circle`, `InteractUp Social`, `InteractUp International`).
- All **6 Pan-India Live Project tracks** (`Mystery Audit`, `Fixed Asset Audit`, `Stock Audit`, `Pan-India Market & Youth Research`, `Campus Activation & Youth Awareness`, `Corporate Collaborations & Competitions`).
- Complete **College & University Partnerships** 7-benefit slider and **University Immersion (New Delhi Edition)** full 4-tab schedule (`Day 1`, `Day 2`, `Day 3`, `Extendable Days 3–7+`), verified monument/workshop photos, and `₹3,000/student/day` cohort estimator.
- **National Core Committee** Tenure 2026–2027 verified 14-member roster, 7-privilege Benefits Charter, and NGO Volunteer confirmation modal (`+91 83838 48516`).
- **Centralized Application Portal** (9 verified official portals) and **Public Speaking Guide & FAQ** (6 verified questions).
- **Accountability Standing & Proportionality Policy** (Principles 1–5).

### 3. NEW FEATURES (Introduced in This Redesign)
- **Enhanced Initiative Discovery & Smart Opportunity Finder** (`pages/initiatives.html`): Search and filter by discipline, skills, category, availability, and delivery mode.
- **Interactive Event Calendar** (`pages/announcements.html`): Filter verified recurring schedules and active competitions with genuine registration links.
- **Project Collaboration Board** (`pages/startup-launch.html`): Explore live project tracks, required skills, and submit project interest.
- **Personalized Member Dashboard, Learning & Skill Progress Tracker, Digital Achievement Portfolio & RBAC Admin Console** (`pages/portal.html`): Authenticated workspace separating *Verified Official Achievements* from *Self-Reported Practice* and offering per-item portfolio privacy controls.
- **Global Search (`Ctrl+K` / Search button), Breadcrumb Navigation & Searchable FAQ**.
- **Accessibility**: Skip-to-content link, keyboard-accessible menus/dialogs (`Escape` to close), focus-visible indicators, `aria-live` status regions, and `prefers-reduced-motion` support.

---

## Project Structure

```text
interactup-nova/
├── index.html                  # Home Lounge
├── css/
│   └── styles.css              # Unified Deep Graphite / Cloud White / Sunshine Yellow design system
├── js/
│   ├── data.js                 # Verified official ecosystems, projects, FAQs, gallery, committee data
│   ├── api-client.js           # Backend REST client with static-mode detection
│   └── shared.js               # Header, drawer, global search, particles, sound toggle, modals
├── pages/
│   ├── initiatives.html        # 13 Initiatives + Smart Opportunity Finder
│   ├── immersion.html          # University Immersion (New Delhi Edition)
│   ├── speak-booth.html        # 30-Second Speaker Booth
│   ├── event-gallery.html      # Live Experience Gallery + Lightbox
│   ├── streak-arena.html       # Certificate Streak Simulator, Verification & LinkedIn Builder
│   ├── circle-matches.html     # 3-Stage Circle Matchmaker
│   ├── announcements.html      # Announcements & Interactive Event Calendar
│   ├── committee.html          # National Core Committee & Benefits Charter
│   ├── startup-launch.html     # Startup Launchpad & Project Collaboration Board
│   ├── mind-nutrients.html     # Mind Nutrients Peer-Learning Hub
│   ├── impact-brand.html       # Impact Report & Accountability Policy
│   └── portal.html             # Member Dashboard, Skill Tracker, Portfolio & Admin Console
├── assets/                     # Verified official images (logo, badge, committee, gallery, immersion)
├── backend/
│   ├── server.js               # Zero-dependency Node.js REST API (scrypt + HMAC-SHA256 + RBAC)
│   ├── .env.example            # Environment variable template
│   └── README.md               # Backend setup & deployment guide
├── CONTENT_INVENTORY.md        # Part F content verification & audit
├── TESTING_REPORT.md           # Automated & browser verification report
└── README.md                   # This file
```

---

## Running Locally & Recommended Hosting Architecture

### Static Frontend (Public Site)
Serve the root directory using any static server (e.g. VS Code Live Server or `npx serve .`) on `http://localhost:8080`.

### Backend API (Authenticated Features)
GitHub Pages hosts static files only and **cannot** execute server-side authentication, hash passwords, hide secrets, or persist user/admin databases. To enable full authenticated functionality:
1. Configure `backend/.env` from `backend/.env.example`.
2. Start the backend server with Node.js 18+:
   ```bash
   node backend/server.js
   ```
3. For production deployment, host the static frontend on **GitHub Pages / Vercel / Cloudflare Pages**, deploy `backend/` to **Render / Railway / Fly.io / Cloud Run**, and back persistence with **PostgreSQL (Supabase / Neon)** or **Firebase Auth + Firestore Security Rules**.
