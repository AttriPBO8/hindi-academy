/* INDIA SITE SERVER — serves the English / Hindi games with sign-in, a progress map for each learner and an admin portal.
 *
 * Run it:   npm start            (Node.js 18 or newer; nothing to install)
 * Then open http://localhost:3000
 *
 * The games themselves are still plain files in the folder above this one, and opening index.html straight from a
 * computer still works without an account. Through this server every page needs sign-in, and each level a learner
 * plays is saved to their account.
 *
 * Settings (environment variables):
 *   PORT                                     the port to listen on (hosts set this for you). Default 3000.
 *   GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET   turn on "Sign in with Google"
 *   SESSION_SECRET                           long random text that signs the sign-in cookie
 *   ADMIN_EMAILS                             Google emails that may open the admin portal (comma separated)
 *   UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN   where accounts are saved (needed on Render's free plan)
 *   STORE_PREFIX                             optional, e.g. "india:" to share one Upstash database with another site
 *   EMAIL_SIGNUP=off                         only Google can create new accounts
 *   LOGIN_REQUIRED=off                       let visitors play without signing in (progress stays in the browser)
 *   RESTRICT_LOGIN=off                       let anyone sign in, not only the people on the admin's list
 *   BREVO_API_KEY or RESEND_API_KEY, MAIL_FROM, MAIL_FROM_NAME   send invites and reminders by email (server/mailer.js)
 *   CRON_KEY                                 secret for /api/cron/reminders, which the daily GitHub Action calls
 *   TIMEZONE                                 for due dates and reminders. Default Asia/Kolkata
 *   CERT_SIGNATORY, CERT_BRAND               name under the signature line, and the academy name, on certificates */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { openStore, createAccounts } = require("./accounts/store.js");
const { createAuth } = require("./accounts/auth.js");
const { createLearning } = require("./learning.js");
const { createMailer } = require("./mailer.js");

const PORT = +process.env.PORT || 3000;
const SITE_DIR = path.resolve(__dirname, "..");
const PORTAL_DIR = path.join(SITE_DIR, "portal");
const LOGIN_REQUIRED = process.env.LOGIN_REQUIRED !== "off";

/* ---------- game list (English and Hindi titles) for the progress map ---------- */
function loadCatalog() {
  const mem = {};
  const win = {
    localStorage: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } },
    location: { hash: "", search: "", href: "", pathname: "/" }, navigator: { userAgent: "node" },
    matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {}, console
  };
  win.window = win;
  const ctx = vm.createContext(win);
  for (const f of ["i18n.js", "visual-hints.js", "question-bank.js", "question-bank-hi.js", "games.js", "empathy.js", "quiz-engine.js"]) {
    vm.runInContext(fs.readFileSync(path.join(SITE_DIR, "js", f), "utf8"), ctx, { filename: f });
  }
  const HI = win.GAMES_HI || {};
  const c = win.Academy.COUNTRIES;
  return {
    games: win.GAMES.map(({ id, band, subject, icon, title, topic }) => ({ id, band, subject, icon, title, topic, title_hi: (HI[id] || {}).title || title, topic_hi: (HI[id] || {}).topic || topic })),
    countries: Object.fromEntries(win.Academy.ORDER.map((code) => [code, { name: c[code].short || c[code].name.replace(/^the /, ""), bands: c[code].bands, maths: c[code].maths, evs: !!c[code].evs }])),
    levels: win.Academy.LEVELS
  };
}
const CATALOG = loadCatalog();

const accounts = createAccounts(openStore());
// learning.js keeps the people list, groups, quizzes, quiz sets, reminders and certificates; auth.js asks it who may sign in.
let learning = null;
const gate = {
  listed: (email) => learning.listed(email), signedIn: (u) => learning.signedIn(u),
  afterProgress: (u) => learning.afterProgress(u), userDeleted: (u) => learning.userDeleted(u)
};
const auth = createAuth({ accounts, gate });
learning = createLearning({ accounts, auth, catalog: CATALOG, mailer: createMailer(), siteDir: SITE_DIR });

/* ---------- HTTP ---------- */
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json",
  ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".mp4": "video/mp4", ".webp": "image/webp" };
const HIDDEN = /^\/(server|node_modules|\.git)(\/|$)|\/\.|\.md$|package(-lock)?\.json$|render\.yaml$/;

function sendJSON(res, status, obj) {
  res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(obj));
}
function readBody(req) {
  return new Promise((resolve) => {
    let data = "";
    req.on("data", (ch) => { data += ch; if (data.length > 100000) { req.destroy(); resolve(null); } });
    req.on("end", () => { try { resolve(JSON.parse(data || "{}")); } catch (e) { resolve(null); } });
  });
}
function serveFile(res, base, rel, inject) {
  const file = path.normalize(path.join(base, rel));
  if (!file.startsWith(base)) { res.writeHead(403); return res.end(); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, { "Content-Type": "text/plain" }); return res.end("Not found"); }
    if (inject && path.extname(file).toLowerCase() === ".html") {
      // Signed-in pages get the account bar, and game pages get the learner's saved stars before the game starts.
      return fs.readFile(file, "utf8", (e, html) => {
        if (e) { res.writeHead(500); return res.end(); }
        res.writeHead(200, { "Content-Type": TYPES[".html"], "Cache-Control": "no-store" });
        res.end(html.replace("</head>", inject + "\n</head>"));
      });
    }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream", "Cache-Control": "no-cache" });
    fs.createReadStream(file).pipe(res);
  });
}
const safeNext = (n) => (typeof n === "string" && /^\/(?!\/)[^\s\\]*$/.test(n) ? n : "/");
function accountScript(user, progress) {
  const json = JSON.stringify({ user: auth.publicUser(user), progress }).replace(/</g, "\\u003c").replace(/[\u2028\u2029]/g, "");
  return `<script>window.__ACCOUNT__=${json};</script><script src="/portal/js/portal-i18n.js"></script><script src="/portal/js/account.js"></script>`;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  let p;
  try { p = decodeURIComponent(url.pathname); } catch (e) { res.writeHead(400); return res.end(); }
  const ip = (req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");

  // Visit /healthz to check where accounts are saved: "upstash" lasts, "file" is wiped on every Render restart.
  if (p === "/healthz") return sendJSON(res, 200, { ok: true, store: accounts.kv.kind });

  /* ----- sign-in, accounts, progress and admin ----- */
  try {
    if (learning.wants(p)) return await learning.handle(req, res, url, p);
    if (p.startsWith("/auth/") || p.startsWith("/api/me") || p.startsWith("/api/progress") || p.startsWith("/api/admin") || p === "/api/auth/config" || p === "/api/invite") {
      if (await auth.handle(req, res, url, p, ip, { sendJSON, readBody })) return;
    }
  } catch (e) {
    console.error("Account error:", e);
    return sendJSON(res, 500, { error: "Something went wrong saving to the account store. Please try again." });
  }
  if (p === "/api/catalog") return sendJSON(res, 200, CATALOG);
  if (p === "/login" || p === "/login.html") {
    const u = await auth.currentUser(req).catch(() => null);
    if (u) { res.writeHead(302, { Location: safeNext(url.searchParams.get("next")) }); return res.end(); }
    return serveFile(res, PORTAL_DIR, "login.html");
  }
  if (HIDDEN.test(p)) { res.writeHead(404, { "Content-Type": "text/plain" }); return res.end("Not found"); }

  // Everything else needs a signed-in user. Styles, icons and the sign-in page's own scripts do not.
  const open = /\.(css|ico|png|svg|webp|jpg)$/.test(p) || p === "/portal/js/login.js" || p === "/portal/js/portal-i18n.js";
  let user = null;
  if (!open) {
    try { user = await auth.currentUser(req); } catch (e) { console.error("Account store error:", e.message); }
    if (!user && LOGIN_REQUIRED) {
      if (p.startsWith("/api/")) return sendJSON(res, 401, { error: "Please sign in first." });
      res.writeHead(302, { Location: "/login?next=" + encodeURIComponent(p + url.search) });
      return res.end();
    }
  }
  const adminPage = p === "/admin" || p === "/admin/" || p === "/admin.html";
  if (adminPage && !auth.isAdmin(user)) {
    if (!user) { res.writeHead(302, { Location: "/login?next=" + encodeURIComponent(p) }); return res.end(); }
    res.writeHead(403, { "Content-Type": "text/html; charset=utf-8" });
    return res.end('<p style="font-family:sans-serif;padding:24px">Only admins can open this page. / यह पेज केवल एडमिन खोल सकते हैं। <a href="/progress">Back / वापस</a></p>');
  }
  const isGamePage = p === "/" || /^\/(index|hub)\.html$/.test(p) || /^\/games\/[a-z0-9-]+\.html$/.test(p);
  const inject = user ? accountScript(user, isGamePage ? await accounts.getProgress(user.id) : null) : "";

  if (p === "/progress" || p === "/progress/") return serveFile(res, PORTAL_DIR, "progress.html", inject);
  const page = learning.pageFor(p);
  if (page) return serveFile(res, PORTAL_DIR, path.basename(page), inject);
  if (p === "/admin" || p === "/admin/") return serveFile(res, PORTAL_DIR, "admin.html", inject);
  if (p === "/") return serveFile(res, SITE_DIR, "index.html", inject);
  return serveFile(res, SITE_DIR, p.slice(1), inject);
});

learning.setup().catch((e) => console.error("Setting up the people list failed:", e.message));
server.listen(PORT, () => {
  console.log(`India games site is running on http://localhost:${PORT}`);
  console.log(`Accounts saved in: ${accounts.kv.kind === "upstash" ? "Upstash Redis" : accounts.kv.file + (process.env.RENDER ? "  ⚠️  Render's free plan wipes this file on every restart. Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN." : "")}`);
  console.log(`Sign in with Google: ${auth.googleOn ? "on" : "off (set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET)"} · Login required: ${LOGIN_REQUIRED ? "yes" : "no"} · Admins from ADMIN_EMAILS: ${auth.ADMIN_EMAILS.size}`);
});
