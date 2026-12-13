/* SIGN-IN, SESSIONS AND THE ACCOUNT API
 *
 * Ways to sign in:
 *   - Google ("Sign in with Google", OAuth 2.0 / OpenID Connect). Needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.
 *   - Email and password (stored as a salted scrypt hash, never as the password itself).
 *
 * Sessions are a signed cookie (HMAC-SHA256 with SESSION_SECRET), so they survive server restarts and
 * Render's free-plan sleeps. Signing out everywhere, disabling or deleting an account bumps `ver`, which
 * ends that user's old cookies.
 *
 * Admins: anyone whose Google email is listed in ADMIN_EMAILS, plus anyone an admin promotes in the portal.
 * The emails in ADMIN_EMAILS can only sign in with Google, so nobody can claim them with a password.
 *
 * Who may sign in: `gate` (server/learning.js) holds the academy's list of people. Anyone not on the list, and not
 * an admin, is turned away at sign-in and loses access if removed. Invite links (sealed with SESSION_SECRET) let a
 * listed person create their account with one click. */
"use strict";
const crypto = require("crypto");

const COOKIE = "gfa_session";
const OAUTH_COOKIE = "gfa_oauth";
const SESSION_DAYS = 30;
const MIN_PASSWORD = 8;

function createAuth({ accounts, gate = null, log = console.log }) {
  let SECRET = process.env.SESSION_SECRET;
  if (!SECRET) {
    SECRET = crypto.randomBytes(32).toString("hex");
    log("⚠️  SESSION_SECRET is not set: everyone will be signed out whenever the server restarts. Set it in your host's environment settings.");
  }
  const GOOGLE_ID = process.env.GOOGLE_CLIENT_ID || "";
  const GOOGLE_SECRET = process.env.GOOGLE_CLIENT_SECRET || "";
  const googleOn = !!(GOOGLE_ID && GOOGLE_SECRET);
  const ADMIN_EMAILS = new Set(String(process.env.ADMIN_EMAILS || "").split(/[,\s]+/).map((e) => e.trim().toLowerCase()).filter(Boolean));
  const emailSignup = process.env.EMAIL_SIGNUP !== "off";
  const publicUrl = () => (process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || "").replace(/\/+$/, "");

  /* ---------- small helpers ---------- */
  const b64 = (buf) => Buffer.from(buf).toString("base64url");
  const sign = (s) => crypto.createHmac("sha256", SECRET).update(s).digest("base64url");
  const safeEq = (a, b) => { a = Buffer.from(String(a)); b = Buffer.from(String(b)); return a.length === b.length && crypto.timingSafeEqual(a, b); };
  const seal = (obj) => { const body = b64(JSON.stringify(obj)); return body + "." + sign(body); };
  const unseal = (tok) => {
    const [body, mac] = String(tok || "").split(".");
    if (!body || !mac || !safeEq(sign(body), mac)) return null;
    try { const o = JSON.parse(Buffer.from(body, "base64url").toString()); return o.exp > Date.now() ? o : null; } catch (e) { return null; }
  };
  const cookies = (req) => Object.fromEntries(String(req.headers.cookie || "").split(";").map((c) => c.trim().split("=")).filter((x) => x[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join("="))]));
  const isHttps = (req) => (req.headers["x-forwarded-proto"] || "").split(",")[0].trim() === "https" || /^https:/.test(publicUrl());
  function setCookie(req, res, name, value, maxAgeSec) {
    const prev = res.getHeader("Set-Cookie") || [];
    const c = `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${isHttps(req) ? "; Secure" : ""}`;
    res.setHeader("Set-Cookie", [].concat(prev, c));
  }
  const origin = (req) => publicUrl() || `${isHttps(req) ? "https" : "http"}://${req.headers.host}`;
  const newId = () => "u_" + crypto.randomBytes(9).toString("base64url");
  const cleanEmail = (e) => String(e || "").trim().toLowerCase().slice(0, 200);
  const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
  const cleanName = (n, email) => String(n || "").replace(/[<>\u0000-\u001f]/g, "").trim().slice(0, 60) || email.split("@")[0];
  const safeNext = (n) => (typeof n === "string" && /^\/(?!\/)[^\s\\]*$/.test(n) ? n : "/");

  const hashPassword = (pw) => new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16);
    crypto.scrypt(pw, salt, 64, { N: 16384, r: 8, p: 1 }, (err, key) => err ? reject(err) : resolve(`scrypt$${b64(salt)}$${b64(key)}`));
  });
  const checkPassword = (pw, stored) => new Promise((resolve) => {
    const [kind, salt, key] = String(stored || "").split("$");
    if (kind !== "scrypt" || !salt || !key) return resolve(false);
    crypto.scrypt(pw, Buffer.from(salt, "base64url"), 64, { N: 16384, r: 8, p: 1 }, (err, k) => resolve(!err && safeEq(b64(k), key)));
  });

  /* ---------- attempt limits (per IP + email) ---------- */
  const tries = new Map();
  function tooMany(key, limit = 10, windowMs = 15 * 60 * 1000) {
    const t = Date.now(), list = (tries.get(key) || []).filter((x) => t - x < windowMs);
    list.push(t); tries.set(key, list);
    return list.length > limit;
  }
  setInterval(() => { const t = Date.now(); for (const [k, l] of tries) if (!l.some((x) => t - x < 3600e3)) tries.delete(k); }, 600e3).unref();

  /* ---------- sessions ---------- */
  const isAdmin = (u) => !!u && (u.role === "admin" || !!(u.google && ADMIN_EMAILS.has(u.email)));
  const NOT_LISTED = "This email is not on the academy's list. Please ask your teacher or the academy admin to add you.";
  // Admins always get in; everyone else must be on the list (when the list is switched on).
  const allowed = async (u, email) => isAdmin(u) || (!!u && u.role === "admin") || ADMIN_EMAILS.has(email) || !gate || !!(await gate.listed(email));
  async function currentUser(req) {
    const s = unseal(cookies(req)[COOKIE]);
    if (!s) return null;
    const u = await accounts.getUser(s.u);
    if (!u || u.disabled || (u.ver || 0) !== (s.v || 0)) return null;
    if (!(await allowed(u, u.email))) return null;
    return u;
  }
  /* Use the first and last name from the academy's list when the account has no real name yet. */
  async function applyListedName(u) {
    const r = gate && (await gate.listed(u.email));
    const full = r ? [r.first, r.last].filter(Boolean).join(" ").trim() : "";
    if (full && (!u.name || u.name === u.email.split("@")[0] || u.nameFromList)) { u.name = full.slice(0, 60); u.nameFromList = true; }
  }
  async function startSession(req, res, u) {
    u.lastSeen = Date.now();
    await accounts.saveUser(u);
    setCookie(req, res, COOKIE, seal({ u: u.id, v: u.ver || 0, exp: Date.now() + SESSION_DAYS * 864e5 }), SESSION_DAYS * 86400);
  }
  const endSession = (req, res) => setCookie(req, res, COOKIE, "", 0);
  const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, provider: u.google ? (u.pass ? "google+email" : "google") : "email", admin: isAdmin(u), mustChange: !!u.mustChange, hasPassword: !!u.pass, created: u.created, lastSeen: u.lastSeen, disabled: !!u.disabled });

  /* ---------- Google ---------- */
  function googleStart(req, res, url) {
    const state = b64(crypto.randomBytes(18));
    setCookie(req, res, OAUTH_COOKIE, seal({ state, next: safeNext(url.searchParams.get("next")), exp: Date.now() + 10 * 60 * 1000 }), 600);
    const q = new URLSearchParams({
      client_id: GOOGLE_ID, redirect_uri: origin(req) + "/auth/google/callback", response_type: "code",
      scope: "openid email profile", state, prompt: "select_account"
    });
    res.writeHead(302, { Location: "https://accounts.google.com/o/oauth2/v2/auth?" + q });
    res.end();
  }
  async function googleCallback(req, res, url) {
    const back = (msg) => { res.writeHead(302, { Location: "/login?error=" + encodeURIComponent(msg) }); res.end(); };
    const st = unseal(cookies(req)[OAUTH_COOKIE]);
    setCookie(req, res, OAUTH_COOKIE, "", 0);
    if (url.searchParams.get("error")) return back("Google sign-in was cancelled.");
    if (!st || !url.searchParams.get("state") || !safeEq(st.state, url.searchParams.get("state"))) return back("That sign-in link expired. Please try again.");
    let claims;
    try {
      const r = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ code: url.searchParams.get("code") || "", client_id: GOOGLE_ID, client_secret: GOOGLE_SECRET, redirect_uri: origin(req) + "/auth/google/callback", grant_type: "authorization_code" })
      });
      const tok = await r.json();
      if (!r.ok || !tok.id_token) throw new Error(tok.error_description || tok.error || "no id_token");
      // The ID token came straight from Google's token endpoint over HTTPS, so its signature does not need re-checking
      // (Google's OpenID Connect guide); we still check who it was issued to and by whom.
      claims = JSON.parse(Buffer.from(tok.id_token.split(".")[1], "base64url").toString());
      if (claims.aud !== GOOGLE_ID || !/^(https:\/\/)?accounts\.google\.com$/.test(claims.iss) || claims.exp * 1000 < Date.now()) throw new Error("bad token claims");
    } catch (e) {
      log("Google sign-in failed:", e.message);
      return back("Google sign-in did not work. Please try again.");
    }
    if (!claims.email || claims.email_verified === false) return back("Your Google account has no confirmed email address.");
    const email = cleanEmail(claims.email);
    let u = (await listGoogle(claims.sub)) || (await accounts.findByEmail(email));
    if (u && u.disabled) return back("This account is switched off. Please contact the academy.");
    if (!(await allowed(u, email))) return back(NOT_LISTED);
    if (!u) u = { id: newId(), email, created: Date.now(), role: "student", ver: 0 };
    if (u.pass && !u.google) {
      // An email+password account with this address existed before Google confirmed who owns it.
      // Google now proves ownership, so the old password is removed in case someone else set it.
      delete u.pass; u.ver = (u.ver || 0) + 1;
    }
    u.google = claims.sub; u.email = email; u.name = u.name || cleanName(claims.name, email);
    await applyListedName(u);
    await startSession(req, res, u);
    if (gate) await gate.signedIn(u);
    await accounts.kv.hset("google", claims.sub, u.id);
    res.writeHead(302, { Location: st.next || "/" });
    res.end();
  }
  async function listGoogle(sub) {
    const id = await accounts.kv.hget("google", sub);
    if (id) return accounts.getUser(id);
    return null;
  }

  /* ---------- request handler for /auth/* and /api/me|progress|admin ---------- */
  async function handle(req, res, url, p, ip, { sendJSON, readBody }) {
    if (p === "/api/auth/config") return sendJSON(res, 200, { google: googleOn, emailSignup }), true;
    if (p === "/auth/google") {
      if (!googleOn) { res.writeHead(302, { Location: "/login?error=" + encodeURIComponent("Google sign-in is not set up yet.") }); res.end(); return true; }
      return googleStart(req, res, url), true;
    }
    if (p === "/auth/google/callback") {
      if (!googleOn) { res.writeHead(302, { Location: "/login" }); res.end(); return true; }
      await googleCallback(req, res, url);
      return true;
    }

    // Every other POST must come from this site (cookies are SameSite=Lax; this also stops cross-site form posts).
    if (req.method === "POST") {
      const o = req.headers.origin;
      if (o && o !== origin(req) && o !== `${isHttps(req) ? "https" : "http"}://${req.headers.host}`) return sendJSON(res, 403, { error: "Wrong origin." }), true;
    }

    if (p === "/auth/login" && req.method === "POST") {
      const b = (await readBody(req)) || {};
      const email = cleanEmail(b.email);
      if (tooMany("login:" + ip + ":" + email)) return sendJSON(res, 429, { error: "Too many tries. Please wait 15 minutes." }), true;
      const u = await accounts.findByEmail(email);
      if (!u || !u.pass || !(await checkPassword(String(b.password || ""), u.pass))) {
        return sendJSON(res, 401, { error: u && u.google && !u.pass ? "This email uses Sign in with Google." : "That email and password do not match." }), true;
      }
      if (u.disabled) return sendJSON(res, 403, { error: "This account is switched off. Please contact the academy." }), true;
      if (!(await allowed(u, u.email))) return sendJSON(res, 403, { error: NOT_LISTED }), true;
      await applyListedName(u);
      await startSession(req, res, u);
      if (gate) await gate.signedIn(u);
      return sendJSON(res, 200, { ok: true, next: safeNext(b.next) }), true;
    }

    /* ----- invite links: /login?invite=TOKEN ----- */
    if (p === "/api/invite") {
      const inv = readInvite(url.searchParams.get("token"));
      if (!inv) return sendJSON(res, 400, { error: "This invite link has expired. Please ask for a new one." }), true;
      const r = gate && (await gate.listed(inv.email));
      if (!r && !ADMIN_EMAILS.has(inv.email)) return sendJSON(res, 403, { error: NOT_LISTED }), true;
      const u = await accounts.findByEmail(inv.email);
      return sendJSON(res, 200, { email: inv.email, first: r ? r.first : "", last: r ? r.last : "", hasAccount: !!u, hasPassword: !!(u && u.pass), google: googleOn }), true;
    }
    if (p === "/auth/accept-invite" && req.method === "POST") {
      const b = (await readBody(req)) || {};
      const inv = readInvite(b.token);
      if (!inv) return sendJSON(res, 400, { error: "This invite link has expired. Please ask for a new one." }), true;
      if (ADMIN_EMAILS.has(inv.email)) return sendJSON(res, 400, { error: "This email signs in with Google. Please use the Google button." }), true;
      if (gate && !(await gate.listed(inv.email))) return sendJSON(res, 403, { error: NOT_LISTED }), true;
      const pw = String(b.password || "");
      if (pw.length < MIN_PASSWORD) return sendJSON(res, 400, { error: `Please use at least ${MIN_PASSWORD} characters for the password.` }), true;
      let u = await accounts.findByEmail(inv.email);
      if (u && u.disabled) return sendJSON(res, 403, { error: "This account is switched off. Please contact the academy." }), true;
      if (u && u.pass) return sendJSON(res, 400, { error: "There is already an account with this email. Sign in instead." }), true;
      // The invite went to this inbox, so whoever holds it owns the email: they may set the first password.
      if (!u) u = { id: newId(), email: inv.email, name: "", role: "student", created: Date.now(), ver: 0 };
      u.pass = await hashPassword(pw); u.verified = true;
      await applyListedName(u);
      if (!u.name) u.name = cleanName(b.name, inv.email);
      await startSession(req, res, u);
      if (gate) await gate.signedIn(u);
      return sendJSON(res, 200, { ok: true, next: safeNext(b.next) }), true;
    }

    if (p === "/auth/signup" && req.method === "POST") {
      if (!emailSignup) return sendJSON(res, 403, { error: "New accounts use Sign in with Google." }), true;
      const b = (await readBody(req)) || {};
      const email = cleanEmail(b.email), pw = String(b.password || "");
      if (tooMany("signup:" + ip, 20, 3600e3)) return sendJSON(res, 429, { error: "Too many new accounts from this network. Try again later." }), true;
      if (!validEmail(email)) return sendJSON(res, 400, { error: "Please type a full email address." }), true;
      if (pw.length < MIN_PASSWORD) return sendJSON(res, 400, { error: `Please use at least ${MIN_PASSWORD} characters for the password.` }), true;
      if (ADMIN_EMAILS.has(email)) return sendJSON(res, 400, { error: "This email signs in with Google. Please use the Google button." }), true;
      if (await accounts.findByEmail(email)) return sendJSON(res, 400, { error: "There is already an account with this email. Sign in instead." }), true;
      if (!(await allowed(null, email))) return sendJSON(res, 403, { error: NOT_LISTED }), true;
      const u = { id: newId(), email, name: cleanName(b.name, email), pass: await hashPassword(pw), role: "student", created: Date.now(), ver: 0 };
      if (!String(b.name || "").trim()) u.name = "";
      await applyListedName(u);
      if (!u.name) u.name = cleanName(b.name, email);
      await startSession(req, res, u);
      if (gate) await gate.signedIn(u);
      return sendJSON(res, 200, { ok: true, next: safeNext(b.next) }), true;
    }

    if (p === "/auth/logout") {
      endSession(req, res);
      if (req.method === "POST") return sendJSON(res, 200, { ok: true }), true;
      res.writeHead(302, { Location: "/login?out=1" }); res.end(); return true;
    }

    if (!p.startsWith("/api/me") && !p.startsWith("/api/progress") && !p.startsWith("/api/admin")) return false;

    const me = await currentUser(req);
    if (!me) return sendJSON(res, 401, { error: "Please sign in." }), true;

    if (p === "/api/me" && req.method === "GET") {
      return sendJSON(res, 200, { user: publicUser(me), progress: await accounts.getProgress(me.id) }), true;
    }
    if (p === "/api/me" && req.method === "POST") {
      const b = (await readBody(req)) || {};
      if (b.name) me.name = cleanName(b.name, me.email);
      if (b.password !== undefined) {
        if (String(b.password).length < MIN_PASSWORD) return sendJSON(res, 400, { error: `Please use at least ${MIN_PASSWORD} characters.` }), true;
        if (me.pass && !me.mustChange && !(await checkPassword(String(b.current || ""), me.pass))) return sendJSON(res, 400, { error: "Your current password is not right." }), true;
        me.pass = await hashPassword(String(b.password)); me.mustChange = false;
        me.ver = (me.ver || 0) + 1; // sign out other devices
        await startSession(req, res, me);
      } else await accounts.saveUser(me);
      return sendJSON(res, 200, { user: publicUser(me) }), true;
    }
    if (p === "/api/me/history") return sendJSON(res, 200, { log: await accounts.getLog(me.id, 40) }), true;

    if (p === "/api/progress" && req.method === "POST") {
      const b = (await readBody(req)) || {};
      const r = validResult(b);
      if (!r) return sendJSON(res, 400, { error: "Bad result." }), true;
      if (tooMany("progress:" + me.id, 240, 3600e3)) return sendJSON(res, 429, { error: "Slow down." }), true;
      const prog = await accounts.recordLevel(me.id, r);
      if (Date.now() - (me.lastSeen || 0) > 60e3) { me.lastSeen = Date.now(); await accounts.saveUser(me); }
      // A finished set of quizzes earns a certificate straight away.
      const certificates = gate ? await gate.afterProgress(me).catch((e) => { log("Certificate check failed:", e.message); return []; }) : [];
      return sendJSON(res, 200, { ok: true, progress: prog, certificates }), true;
    }
    if (p === "/api/progress/import" && req.method === "POST") {
      const b = (await readBody(req)) || {};
      const items = (Array.isArray(b.items) ? b.items : []).slice(0, 200).map(validImport).filter(Boolean);
      return sendJSON(res, 200, { progress: await accounts.importStars(me.id, items) }), true;
    }

    /* ----- admin ----- */
    if (!isAdmin(me)) return sendJSON(res, 403, { error: "Only admins can see this." }), true;
    if (p === "/api/admin/users") {
      const users = await accounts.listUsers();
      const rows = await Promise.all(users.map(async (u) => ({ ...publicUser(u), summary: summarise(await accounts.getProgress(u.id)) })));
      rows.sort((a, b) => (b.summary.last || b.lastSeen || 0) - (a.summary.last || a.lastSeen || 0));
      return sendJSON(res, 200, { users: rows, store: accounts.kv.kind, adminEmails: [...ADMIN_EMAILS] }), true;
    }
    const m = p.match(/^\/api\/admin\/user\/(u_[\w-]{6,20})$/);
    if (m) {
      const u = await accounts.getUser(m[1]);
      if (!u) return sendJSON(res, 404, { error: "No such user." }), true;
      if (req.method === "GET") {
        const progress = await accounts.getProgress(u.id);
        return sendJSON(res, 200, { user: publicUser(u), progress, summary: summarise(progress), log: await accounts.getLog(u.id, 60) }), true;
      }
      if (req.method === "POST") {
        const b = (await readBody(req)) || {};
        const self = u.id === me.id;
        let extra = {};
        switch (b.action) {
          case "make-admin": u.role = "admin"; break;
          case "remove-admin":
            if (u.google && ADMIN_EMAILS.has(u.email)) return sendJSON(res, 400, { error: "This person is an admin through ADMIN_EMAILS in the server settings. Remove them there." }), true;
            if (self) return sendJSON(res, 400, { error: "You cannot remove your own admin access." }), true;
            u.role = "student"; break;
          case "disable": if (self) return sendJSON(res, 400, { error: "You cannot switch off your own account." }), true; u.disabled = true; u.ver = (u.ver || 0) + 1; break;
          case "enable": u.disabled = false; break;
          case "sign-out": u.ver = (u.ver || 0) + 1; break;
          case "reset-password": {
            const temp = crypto.randomBytes(6).toString("base64url").replace(/[-_]/g, "x");
            u.pass = await hashPassword(temp); u.mustChange = true; u.ver = (u.ver || 0) + 1;
            extra = { tempPassword: temp }; break;
          }
          case "delete":
            if (self) return sendJSON(res, 400, { error: "You cannot delete your own account here." }), true;
            await accounts.deleteUser(u.id);
            if (gate) await gate.userDeleted(u);
            if (u.google) await accounts.kv.hdel("google", u.google);
            return sendJSON(res, 200, { ok: true, deleted: true }), true;
          default: return sendJSON(res, 400, { error: "Unknown action." }), true;
        }
        await accounts.saveUser(u);
        return sendJSON(res, 200, { ok: true, user: publicUser(u), ...extra }), true;
      }
    }
    return sendJSON(res, 404, { error: "Not found." }), true;
  }

  const COUNTRY = /^[a-z]{2}$/, GAME = /^[a-z0-9-]{3,40}$/;
  const int = (v, lo, hi) => (Number.isInteger(+v) && +v >= lo && +v <= hi ? +v : null);
  function validResult(b) {
    if (!COUNTRY.test(b.country) || !GAME.test(b.game)) return null;
    const r = { country: b.country, game: b.game, bonus: !!b.bonus, level: int(b.level, 0, 4), score: int(b.score, 0, 30), of: int(b.of, 1, 30), stars: int(b.stars, 0, 3), t: Date.now(),
      quizzes: int(b.quizzes, 1, 10) || 1, quiz: b.quiz === undefined || b.quiz === null ? null : int(b.quiz, 0, 9) };
    if (r.quiz !== null && r.quiz >= r.quizzes) r.quiz = null;
    return r.level === null || r.score === null || r.of === null || r.stars === null || r.score > r.of ? null : r;
  }
  function validImport(it) {
    if (!it || !COUNTRY.test(it.country) || !GAME.test(it.game) || !Array.isArray(it.s)) return null;
    const s = it.s.slice(0, 5).map((v) => int(v, 0, 3) || 0);
    while (s.length < 5) s.push(0);
    const q = (Array.isArray(it.q) ? it.q : []).slice(0, 5).map((row) => (Array.isArray(row) ? row.slice(0, 10).map((v) => (v ? 1 : 0)) : []));
    return { country: it.country, game: it.game, s, b: (Array.isArray(it.b) ? it.b : []).slice(0, 5).map((v) => int(v, 0, 3) || 0), q };
  }

  /* Invite tokens: signed, carry only the email, last INVITE_DAYS days. */
  const INVITE_DAYS = 30;
  const makeInvite = (email) => seal({ inv: cleanEmail(email), exp: Date.now() + INVITE_DAYS * 864e5 });
  const readInvite = (tok) => { const o = unseal(tok); return o && o.inv ? { email: o.inv } : null; };
  const sameOrigin = (req) => { const o = req.headers.origin; return !o || o === origin(req) || o === `${isHttps(req) ? "https" : "http"}://${req.headers.host}`; };
  const certCode = (userId, setId) => crypto.createHmac("sha256", SECRET).update("cert:" + userId + ":" + setId).digest("hex").slice(0, 10).toUpperCase();
  const cronOk = (key) => !!process.env.CRON_KEY && !!key && safeEq(key, process.env.CRON_KEY);

  return { handle, currentUser, isAdmin, publicUser, googleOn, ADMIN_EMAILS, makeInvite, readInvite, origin, sameOrigin, certCode, cronOk, cleanEmail, validEmail };
}

/* Totals for one user's progress, for the admin list. */
function summarise(progress) {
  const s = { stars: 0, levels: 0, games: 0, finished: 0, tries: 0, right: 0, asked: 0, last: 0, quizzes: 0, countries: [] };
  const cs = new Set();
  for (const [key, p] of Object.entries(progress)) {
    const done = p.s.filter((x) => x > 0).length;
    s.stars += p.s.reduce((a, b) => a + b, 0) + (p.b || []).reduce((a, b) => a + b, 0);
    s.levels += done; s.games += 1; if (done === 5) s.finished += 1;
    s.tries += p.tries || 0; s.right += p.right || 0; s.asked += p.asked || 0;
    s.last = Math.max(s.last, p.last || 0);
    s.quizzes += (p.q || []).reduce((a, row) => a + (row || []).filter(Boolean).length, 0);
    cs.add(key.split(":")[0]);
  }
  s.countries = [...cs];
  return s;
}

module.exports = { createAuth, summarise };
