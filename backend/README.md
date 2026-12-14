# InteractUp Backend API Service

Zero-dependency Node.js backend providing secure authentication, salted `scrypt` password hashing, role-based access control (`member` vs `admin`), and persistent data storage for the Member Portal, Skill Progress Tracker, Digital Achievement Portfolio, Project Collaboration Board, and Certificate Verification.

## Setup

1. Install Node.js 18+ (LTS).
2. Copy `.env.example` to `.env` and set strong values for `AUTH_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.
3. Start the API server:
   ```bash
   node backend/server.js
   ```
4. Serve the static frontend (e.g. `npx serve .` or `python -m http.server 8080` or VS Code Live Server on `http://localhost:8080`) and open `pages/portal.html`.

## API Endpoints

- **Public**: `GET /api/health`, `GET /api/public/leaderboard`, `GET /api/certificates/verify/:id`, `GET /api/portfolio/public/:memberId`
- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`
- **Member (Bearer Token)**: `GET /api/member/dashboard`, `POST /api/member/initiatives`, `POST /api/member/progress`, `DELETE /api/member/progress/:id`, `POST /api/member/portfolio`, `PATCH /api/member/portfolio/:id`, `DELETE /api/member/portfolio/:id`, `POST /api/projects/interest`, `POST /api/portal/tasks/:id/claim`, `POST /api/portal/reviews`
- **Admin RBAC (Admin Role)**: `GET /api/admin/overview`, `POST /api/admin/members`, `POST /api/admin/appreciations`, `POST /api/admin/certificates`, `PATCH /api/admin/applications/:id`, `PATCH /api/admin/progress/:id`, `POST /api/admin/demerits`

## Production Deployment Recommendation

GitHub Pages serves static files only and **cannot** run this backend or securely store secrets. For production:
- Host the static frontend on **GitHub Pages**, **Vercel**, or **Cloudflare Pages**.
- Deploy `backend/server.js` (or migrate its endpoints to Express/Fastify) on **Render**, **Railway**, **Fly.io**, or **Google Cloud Run**.
- Replace the local JSON file store (`backend/data/db.json`) with **PostgreSQL** (Supabase / Neon) or **Firebase Auth + Firestore with strict Security Rules**.
