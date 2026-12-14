/**
 * InteractUp Ecosystem — Zero-Dependency Secure Reference Backend API
 * Uses Node.js built-in modules (http, crypto, fs, path) so it runs without npm install.
 * - Salted scrypt password hashing (no plaintext passwords stored)
 * - HMAC-SHA256 signed bearer tokens
 * - Role-based access control (member vs admin)
 * - Private member data (demerits, peer reviews) isolated from public endpoints
 */

"use strict";

const http = require("node:http");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

function loadDotEnv() {
  const envPath = path.join(__dirname, ".env");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!(key in process.env)) process.env[key] = val;
  }
}

loadDotEnv();

const PORT = Number(process.env.PORT || 4000);
const CORS_ORIGIN = process.env.CORS_ORIGIN || "*";
const AUTH_SECRET = process.env.AUTH_SECRET || crypto.randomBytes(32).toString("hex");
const DATA_DIR = path.join(__dirname, "data");
const DB_PATH = path.join(DATA_DIR, "db.json");

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, keyHex] = String(stored || "").split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function signToken(payload) {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + 1000 * 60 * 60 * 24 * 7 })).toString("base64url");
  const sig = crypto.createHmac("sha256", AUTH_SECRET).update(body).digest("base64url");
  return `${body}.${sig}`;
}

function verifyToken(token) {
  const [body, sig] = String(token || "").split(".");
  if (!body || !sig) return null;
  const expected = crypto.createHmac("sha256", AUTH_SECRET).update(body).digest("base64url");
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (parsed.exp && parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

function initDb() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(DB_PATH)) return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));

  const users = [];
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    users.push({
      id: "usr-admin-1",
      name: process.env.ADMIN_NAME || "InteractUp Admin",
      email: process.env.ADMIN_EMAIL.toLowerCase(),
      passwordHash: hashPassword(process.env.ADMIN_PASSWORD),
      role: "admin",
      roleTitle: "Master Administrator",
      tenure: "Tenure 2026 - 2027",
      appreciationPoints: 0,
      joinedInitiatives: ["National Core Committee"]
    });
  }

  const initial = {
    users,
    tasks: [
      {
        id: "task-1",
        title: "Design 5 Promo Posts for Impromptu Debate Showcase",
        points: 50,
        desc: "Create social media flyers highlighting speaker topics and registration links.",
        claimedBy: []
      },
      {
        id: "task-2",
        title: "Coordinate Speaker Timing & Feedback Forms",
        points: 40,
        desc: "Manage timer bell for live speaking cohorts and distribute review links.",
        claimedBy: []
      }
    ],
    progress: [],
    portfolio: [],
    applications: [],
    certificates: [],
    peerRatings: [],
    demerits: [],
    appreciations: []
  };
  fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), "utf8");
  return initial;
}

function readDb() {
  return initDb();
}

function writeDb(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf8");
}

function sendJson(res, status, data) {
  const headers = {
    "Access-Control-Allow-Origin": CORS_ORIGIN,
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS"
  };
  if (status === 204) {
    res.writeHead(204, headers);
    return res.end();
  }
  headers["Content-Type"] = "application/json; charset=utf-8";
  res.writeHead(status, headers);
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    let rejected = false;
    req.on("data", (chunk) => {
      if (rejected) return;
      raw += chunk;
      if (raw.length > 1e6) {
        rejected = true;
        req.destroy();
        reject(new Error("Payload too large"));
      }
    });
    req.on("end", () => {
      if (rejected) return;
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
  });
}

function requireAuth(req, db) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  const claims = verifyToken(token);
  if (!claims) return null;
  return db.users.find((u) => u.id === claims.sub) || null;
}

function safeUser(u) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    roleTitle: u.roleTitle,
    tenure: u.tenure,
    appreciationPoints: u.appreciationPoints || 0,
    joinedInitiatives: u.joinedInitiatives || []
  };
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") return sendJson(res, 204, {});

  const url = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = url.pathname;
  const db = readDb();

  try {
    if (req.method === "GET" && pathname === "/api/health") {
      return sendJson(res, 200, { ok: true, storage: "Local JSON File Store (dev) / PostgreSQL-ready" });
    }

    if (req.method === "GET" && pathname === "/api/public/leaderboard") {
      const leaderboard = db.users
        .map((u) => ({ name: u.name, tenure: u.tenure, appreciationPoints: u.appreciationPoints || 0 }))
        .sort((a, b) => b.appreciationPoints - a.appreciationPoints);
      return sendJson(res, 200, { leaderboard });
    }

    if (req.method === "GET" && pathname.startsWith("/api/certificates/verify/")) {
      const id = decodeURIComponent(pathname.replace("/api/certificates/verify/", "")).trim().toUpperCase();
      const cert = db.certificates.find((c) => String(c.id).toUpperCase() === id);
      if (!cert) return sendJson(res, 404, { error: "Certificate ID not found in database." });
      return sendJson(res, 200, { certificate: cert });
    }

    if (req.method === "GET" && pathname.startsWith("/api/portfolio/public/")) {
      const memberId = decodeURIComponent(pathname.replace("/api/portfolio/public/", "")).trim();
      const owner = db.users.find((u) => u.id === memberId);
      if (!owner) return sendJson(res, 404, { error: "Member portfolio not found." });
      const items = db.portfolio.filter((p) => p.userId === memberId && p.isPublic);
      return sendJson(res, 200, {
        member: { id: owner.id, name: owner.name, roleTitle: owner.roleTitle, tenure: owner.tenure },
        items
      });
    }

    if (req.method === "POST" && pathname === "/api/auth/register") {
      const body = await readBody(req);
      const name = String(body.name || "").trim();
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      if (!name || !email || password.length < 8) {
        return sendJson(res, 400, { error: "Name, valid email, and password (min 8 chars) are required." });
      }
      if (db.users.some((u) => u.email === email)) {
        return sendJson(res, 409, { error: "An account with this email already exists." });
      }
      const user = {
        id: `usr-${crypto.randomUUID()}`,
        name,
        email,
        passwordHash: hashPassword(password),
        role: "member",
        roleTitle: "Community Member",
        tenure: "Tenure 2026 - 2027",
        appreciationPoints: 0,
        joinedInitiatives: []
      };
      db.users.push(user);
      writeDb(db);
      return sendJson(res, 201, { token: signToken({ sub: user.id, role: user.role }), user: safeUser(user) });
    }

    if (req.method === "POST" && pathname === "/api/auth/login") {
      const body = await readBody(req);
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const user = db.users.find((u) => u.email === email);
      if (!user || !verifyPassword(password, user.passwordHash)) {
        return sendJson(res, 401, { error: "Invalid email or password." });
      }
      return sendJson(res, 200, { token: signToken({ sub: user.id, role: user.role }), user: safeUser(user) });
    }

    const user = requireAuth(req, db);
    if (!user) return sendJson(res, 401, { error: "Authentication required." });

    if (req.method === "GET" && pathname === "/api/member/dashboard") {
      return sendJson(res, 200, {
        user: safeUser(user),
        progress: db.progress.filter((p) => p.userId === user.id),
        portfolio: db.portfolio.filter((p) => p.userId === user.id),
        applications: db.applications.filter((a) => a.userId === user.id),
        certificates: db.certificates.filter((c) => c.userId === user.id),
        demerits: db.demerits.filter((d) => d.userId === user.id),
        tasks: db.tasks.map((t) => ({
          id: t.id,
          title: t.title,
          points: t.points,
          desc: t.desc,
          claimedByMe: (t.claimedBy || []).includes(user.id)
        }))
      });
    }

    if (req.method === "POST" && pathname === "/api/member/initiatives") {
      const body = await readBody(req);
      const name = String(body.name || "").trim();
      if (!name) return sendJson(res, 400, { error: "Initiative name required." });
      user.joinedInitiatives = user.joinedInitiatives || [];
      if (body.joined === false) {
        user.joinedInitiatives = user.joinedInitiatives.filter((i) => i !== name);
      } else if (!user.joinedInitiatives.includes(name)) {
        user.joinedInitiatives.push(name);
      }
      writeDb(db);
      return sendJson(res, 200, { joinedInitiatives: user.joinedInitiatives });
    }

    if (req.method === "POST" && pathname === "/api/member/progress") {
      const body = await readBody(req);
      const title = String(body.title || "").trim();
      const category = String(body.category || "Skill Milestone").trim();
      if (!title) return sendJson(res, 400, { error: "Milestone description required." });
      const entry = {
        id: `prg-${crypto.randomUUID()}`,
        userId: user.id,
        category,
        title,
        verified: false,
        createdAt: new Date().toISOString()
      };
      db.progress.unshift(entry);
      writeDb(db);
      return sendJson(res, 201, { entry });
    }

    if (req.method === "DELETE" && pathname.startsWith("/api/member/progress/")) {
      const id = decodeURIComponent(pathname.replace("/api/member/progress/", ""));
      const idx = db.progress.findIndex((p) => p.id === id && p.userId === user.id);
      if (idx === -1) return sendJson(res, 404, { error: "Progress entry not found." });
      if (db.progress[idx].verified) return sendJson(res, 403, { error: "Verified official records cannot be deleted by members." });
      db.progress.splice(idx, 1);
      writeDb(db);
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === "POST" && pathname === "/api/member/portfolio") {
      const body = await readBody(req);
      const title = String(body.title || "").trim();
      const summary = String(body.summary || "").trim();
      if (!title || !summary) return sendJson(res, 400, { error: "Title and summary required." });
      const item = {
        id: `pf-${crypto.randomUUID()}`,
        userId: user.id,
        kind: String(body.kind || "Achievement"),
        title,
        summary,
        isPublic: Boolean(body.isPublic),
        createdAt: new Date().toISOString()
      };
      db.portfolio.unshift(item);
      writeDb(db);
      return sendJson(res, 201, { item });
    }

    if (req.method === "PATCH" && pathname.startsWith("/api/member/portfolio/")) {
      const id = decodeURIComponent(pathname.replace("/api/member/portfolio/", ""));
      const item = db.portfolio.find((p) => p.id === id && p.userId === user.id);
      if (!item) return sendJson(res, 404, { error: "Portfolio item not found." });
      const body = await readBody(req);
      item.isPublic = Boolean(body.isPublic);
      writeDb(db);
      return sendJson(res, 200, { item });
    }

    if (req.method === "DELETE" && pathname.startsWith("/api/member/portfolio/")) {
      const id = decodeURIComponent(pathname.replace("/api/member/portfolio/", ""));
      const idx = db.portfolio.findIndex((p) => p.id === id && p.userId === user.id);
      if (idx === -1) return sendJson(res, 404, { error: "Portfolio item not found." });
      db.portfolio.splice(idx, 1);
      writeDb(db);
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === "POST" && pathname === "/api/projects/interest") {
      const body = await readBody(req);
      const track = String(body.track || "").trim();
      const city = String(body.city || "").trim();
      const skills = String(body.skills || "").trim();
      if (!track || !city || !skills) return sendJson(res, 400, { error: "Track, city, and skills are required." });
      const app = {
        id: `app-${crypto.randomUUID()}`,
        userId: user.id,
        track,
        city,
        skills,
        role: String(body.role || "Contributor"),
        notes: String(body.notes || ""),
        status: "Submitted",
        createdAt: new Date().toISOString()
      };
      db.applications.unshift(app);
      writeDb(db);
      return sendJson(res, 201, { application: app });
    }

    if (req.method === "POST" && pathname.startsWith("/api/portal/tasks/") && pathname.endsWith("/claim")) {
      const id = pathname.split("/")[4];
      const task = db.tasks.find((t) => t.id === id);
      if (!task) return sendJson(res, 404, { error: "Task not found." });
      task.claimedBy = task.claimedBy || [];
      if (!task.claimedBy.includes(user.id)) task.claimedBy.push(user.id);
      writeDb(db);
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === "POST" && pathname === "/api/portal/reviews") {
      const body = await readBody(req);
      const target = String(body.target || "").trim();
      const project = String(body.project || "").trim();
      const notes = String(body.notes || "").trim();
      const stars = Math.max(1, Math.min(5, Number(body.stars || 5)));
      if (!target || !project || !notes) return sendJson(res, 400, { error: "Target, project, and feedback are required." });
      db.peerRatings.unshift({
        id: `rev-${crypto.randomUUID()}`,
        fromUserId: user.id,
        fromName: user.name,
        target,
        project,
        stars,
        notes,
        createdAt: new Date().toISOString()
      });
      writeDb(db);
      return sendJson(res, 201, { ok: true });
    }

    /* Admin-only RBAC routes */
    if (pathname.startsWith("/api/admin/")) {
      if (user.role !== "admin") return sendJson(res, 403, { error: "Admin authorization required." });

      if (req.method === "GET" && pathname === "/api/admin/overview") {
        const userMap = Object.fromEntries(db.users.map((m) => [m.id, m]));
        return sendJson(res, 200, {
          members: db.users.map(safeUser),
          peerRatings: db.peerRatings,
          applications: db.applications.map((a) => ({
            ...a,
            applicantName: userMap[a.userId] ? userMap[a.userId].name : "Member",
            applicantEmail: userMap[a.userId] ? userMap[a.userId].email : ""
          })),
          certificates: db.certificates,
          progress: db.progress.map((p) => ({
            ...p,
            memberName: userMap[p.userId] ? userMap[p.userId].name : "Member",
            memberEmail: userMap[p.userId] ? userMap[p.userId].email : ""
          })),
          demerits: db.demerits.map((d) => ({
            ...d,
            memberEmail: userMap[d.userId] ? userMap[d.userId].email : ""
          }))
        });
      }

      if (req.method === "POST" && pathname === "/api/admin/certificates") {
        const body = await readBody(req);
        const email = String(body.email || "").trim().toLowerCase();
        const title = String(body.title || "").trim();
        const tier = String(body.tier || "Bronze 2").trim();
        const target = db.users.find((u) => u.email === email);
        if (!target) return sendJson(res, 404, { error: "Recipient member email not found." });
        if (!title) return sendJson(res, 400, { error: "Certificate title is required." });
        const customId = String(body.id || "").trim().toUpperCase();
        const id = customId || `IU-${new Date().getFullYear()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
        if (db.certificates.some((c) => String(c.id).toUpperCase() === id)) {
          return sendJson(res, 409, { error: "Certificate ID already exists." });
        }
        const cert = {
          id,
          userId: target.id,
          recipientName: target.name,
          title,
          tier,
          issuedAt: new Date().toISOString().slice(0, 10)
        };
        db.certificates.unshift(cert);
        writeDb(db);
        return sendJson(res, 201, { certificate: cert });
      }

      if (req.method === "PATCH" && pathname.startsWith("/api/admin/applications/")) {
        const id = decodeURIComponent(pathname.replace("/api/admin/applications/", ""));
        const app = db.applications.find((a) => a.id === id);
        if (!app) return sendJson(res, 404, { error: "Application not found." });
        const body = await readBody(req);
        const allowed = ["Submitted", "Under Review", "Accepted", "Completed"];
        const status = String(body.status || "").trim();
        if (!allowed.includes(status)) return sendJson(res, 400, { error: "Invalid application status." });
        app.status = status;
        writeDb(db);
        return sendJson(res, 200, { application: app });
      }

      if (req.method === "PATCH" && pathname.startsWith("/api/admin/progress/")) {
        const id = decodeURIComponent(pathname.replace("/api/admin/progress/", ""));
        const entry = db.progress.find((p) => p.id === id);
        if (!entry) return sendJson(res, 404, { error: "Milestone not found." });
        const body = await readBody(req);
        entry.verified = body.verified !== false;
        writeDb(db);
        return sendJson(res, 200, { entry });
      }

      if (req.method === "POST" && pathname === "/api/admin/demerits") {
        const body = await readBody(req);
        const target = db.users.find((u) => u.email === String(body.email || "").trim().toLowerCase());
        if (!target) return sendJson(res, 404, { error: "Member email not found." });
        const points = Number(body.points || 0);
        const reason = String(body.reason || "").trim();
        if (points <= 0 || !reason) return sendJson(res, 400, { error: "Positive points and reason are required." });
        const demerit = {
          id: `dem-${crypto.randomUUID()}`,
          userId: target.id,
          points,
          reason,
          issuedAt: new Date().toISOString().slice(0, 10)
        };
        db.demerits.unshift(demerit);
        writeDb(db);
        return sendJson(res, 201, { demerit });
      }

      if (req.method === "POST" && pathname === "/api/admin/members") {
        const body = await readBody(req);
        const email = String(body.email || "").trim().toLowerCase();
        const password = String(body.password || "");
        if (!body.name || !email || password.length < 8) {
          return sendJson(res, 400, { error: "Name, email, and password (min 8 chars) required." });
        }
        if (db.users.some((u) => u.email === email)) return sendJson(res, 409, { error: "Email already exists." });
        const created = {
          id: `usr-${crypto.randomUUID()}`,
          name: String(body.name).trim(),
          email,
          passwordHash: hashPassword(password),
          role: "member",
          roleTitle: String(body.roleTitle || "Core Member").trim(),
          tenure: String(body.tenure || "Tenure 2026 - 2027").trim(),
          appreciationPoints: 0,
          joinedInitiatives: []
        };
        db.users.push(created);
        writeDb(db);
        return sendJson(res, 201, { user: safeUser(created) });
      }

      if (req.method === "POST" && pathname === "/api/admin/appreciations") {
        const body = await readBody(req);
        const target = db.users.find((u) => u.email === String(body.email || "").trim().toLowerCase());
        if (!target) return sendJson(res, 404, { error: "Member email not found." });
        const pts = Number(body.points || 0);
        if (pts <= 0) return sendJson(res, 400, { error: "Positive points required." });
        target.appreciationPoints = (target.appreciationPoints || 0) + pts;
        db.appreciations.unshift({
          id: `appr-${crypto.randomUUID()}`,
          userId: target.id,
          points: pts,
          reason: String(body.reason || "Contribution"),
          issuedAt: new Date().toISOString()
        });
        writeDb(db);
        return sendJson(res, 200, { ok: true, appreciationPoints: target.appreciationPoints });
      }
    }

    return sendJson(res, 404, { error: "Endpoint not found." });
  } catch (err) {
    return sendJson(res, 500, { error: err.message || "Internal server error" });
  }
});

initDb();
server.listen(PORT, () => {
  console.log(`InteractUp backend API listening on http://localhost:${PORT}`);
});
