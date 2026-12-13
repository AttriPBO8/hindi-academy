/* ACCOUNT STORE — where user accounts and game progress are saved.
 *
 * Two back ends, picked automatically:
 *  1. Upstash Redis (free plan) when UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are set.
 *     Talks to Upstash over its plain HTTPS REST API, so there is still nothing to install.
 *     Use this on Render: the Render free plan has no lasting disk, so files are wiped on every restart.
 *  2. A JSON file (DATA_FILE, default live-quiz-arena/data/accounts.json) for running on your own computer.
 *
 * Data layout (the same in both):
 *   users            hash  userId -> user JSON {id, email, name, provider, google, pass, role, disabled, created, lastSeen, ver}
 *   emails           hash  lower-case email -> userId
 *   progress:<id>    hash  "<country>:<gameId>" -> {s:[5 level stars], b:[bonus stars], q:[per level: 1 for each quest quiz cleared], tries, right, asked, first, last}
 *   log:<id>         list  newest-first recent level results (kept to LOG_KEEP)
 * Every key starts with STORE_PREFIX (default empty), so two sites can share one Upstash database. */
"use strict";
const fs = require("fs");
const path = require("path");

const LOG_KEEP = 150;

/* ---------- Upstash Redis over REST ---------- */
function upstash(url, token) {
  url = url.replace(/\/+$/, "");
  async function call(cmds) {
    const r = await fetch(url + "/pipeline", {
      method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify(cmds)
    });
    if (!r.ok) throw new Error("Upstash " + r.status + " " + (await r.text()).slice(0, 200));
    const out = await r.json();
    return out.map((x) => { if (x.error) throw new Error("Upstash: " + x.error); return x.result; });
  }
  const one = async (...cmd) => (await call([cmd]))[0];
  const pairs = (arr) => { const o = {}; for (let i = 0; arr && i < arr.length; i += 2) o[arr[i]] = arr[i + 1]; return o; };
  return {
    kind: "upstash",
    hget: (h, f) => one("HGET", h, f),
    hgetall: async (h) => pairs(await one("HGETALL", h)),
    hset: (h, f, v) => one("HSET", h, f, v),
    hdel: (h, f) => one("HDEL", h, f),
    del: (k) => one("DEL", k),
    lrange: (k, a, b) => one("LRANGE", k, a, b),
    pushLog: (k, v) => call([["LPUSH", k, v], ["LTRIM", k, 0, LOG_KEEP - 1]]),
    batch: (cmds) => call(cmds),
    ping: () => one("PING")
  };
}

/* ---------- local JSON file ---------- */
function fileStore(file) {
  let db = { h: {}, l: {} };
  try { db = JSON.parse(fs.readFileSync(file, "utf8")); db.h = db.h || {}; db.l = db.l || {}; } catch (e) { /* new file */ }
  let timer = null;
  const save = () => {
    if (timer) return;
    timer = setTimeout(() => {
      timer = null;
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file + ".tmp", JSON.stringify(db));
      fs.renameSync(file + ".tmp", file);
    }, 300);
  };
  // Write any pending change before the server stops (Ctrl+C, or the host restarting it).
  const flushNow = () => { if (!timer) return; clearTimeout(timer); timer = null; try { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(db)); } catch (e) {} };
  for (const sig of ["SIGINT", "SIGTERM"]) process.once(sig, () => { flushNow(); process.exit(0); });
  const H = (h) => (db.h[h] = db.h[h] || {});
  const api = {
    kind: "file",
    hget: async (h, f) => (db.h[h] && f in db.h[h] ? db.h[h][f] : null),
    hgetall: async (h) => Object.assign({}, db.h[h] || {}),
    hset: async (h, f, v) => { H(h)[f] = String(v); save(); return 1; },
    hdel: async (h, f) => { if (db.h[h]) delete db.h[h][f]; save(); return 1; },
    del: async (k) => { delete db.h[k]; delete db.l[k]; save(); return 1; },
    lrange: async (k, a, b) => (db.l[k] || []).slice(a, b < 0 ? undefined : b + 1),
    pushLog: async (k, v) => { const l = (db.l[k] = db.l[k] || []); l.unshift(String(v)); l.length = Math.min(l.length, LOG_KEEP); save(); },
    batch: async (cmds) => { for (const [c, ...a] of cmds) await api[{ HSET: "hset", HDEL: "hdel", DEL: "del" }[c]](...a); },
    ping: async () => "PONG"
  };
  return api;
}

function withPrefix(kv, pre) {
  if (!pre) return kv;
  const out = Object.assign({}, kv);
  for (const m of ["hget", "hgetall", "hset", "hdel", "del", "lrange", "pushLog"]) out[m] = (k, ...a) => kv[m](pre + k, ...a);
  out.batch = (cmds) => kv.batch(cmds.map(([c, k, ...a]) => [c, pre + k, ...a]));
  return out;
}
function openStore() {
  const url = process.env.UPSTASH_REDIS_REST_URL, token = process.env.UPSTASH_REDIS_REST_TOKEN;
  const pre = process.env.STORE_PREFIX || "";
  if (url && token) return withPrefix(upstash(url, token), pre);
  const file = path.resolve(process.env.DATA_FILE || path.join(__dirname, "..", "data", "accounts.json"));
  const s = withPrefix(fileStore(file), pre);
  s.file = file;
  return s;
}

/* ---------- accounts and progress on top of either back end ---------- */
function createAccounts(kv) {
  const parse = (s) => { try { return s ? JSON.parse(s) : null; } catch (e) { return null; } };
  const cache = new Map(); // userId -> {u, t}; saves a round trip on every page view
  const CACHE_MS = 30 * 1000;

  async function getUser(id) {
    if (!id) return null;
    const c = cache.get(id);
    if (c && Date.now() - c.t < CACHE_MS) return c.u;
    const u = parse(await kv.hget("users", id));
    cache.set(id, { u, t: Date.now() });
    return u;
  }
  async function saveUser(u) {
    cache.set(u.id, { u, t: Date.now() });
    await kv.batch([["HSET", "users", u.id, JSON.stringify(u)], ["HSET", "emails", u.email, u.id]]);
    return u;
  }
  async function findByEmail(email) {
    const id = await kv.hget("emails", String(email || "").trim().toLowerCase());
    return id ? getUser(id) : null;
  }
  async function listUsers() {
    const all = await kv.hgetall("users");
    return Object.values(all).map(parse).filter(Boolean);
  }
  async function deleteUser(id) {
    const u = await getUser(id);
    cache.delete(id);
    const cmds = [["HDEL", "users", id], ["DEL", "progress:" + id], ["DEL", "log:" + id]];
    if (u) cmds.push(["HDEL", "emails", u.email]);
    await kv.batch(cmds);
  }

  async function getProgress(id) {
    const all = await kv.hgetall("progress:" + id);
    const out = {};
    for (const [k, v] of Object.entries(all)) { const p = parse(v); if (p) out[k] = p; }
    return out;
  }
  async function getLog(id, n = 50) { return ((await kv.lrange("log:" + id, 0, n - 1)) || []).map(parse).filter(Boolean); }

  /* One level attempt from a game. Stars only ever go up; every attempt is counted. */
  async function recordLevel(id, r) {
    const key = r.country + ":" + r.game;
    const p = parse(await kv.hget("progress:" + id, key)) || { s: [0, 0, 0, 0, 0], b: [], tries: 0, right: 0, asked: 0, first: r.t };
    if (r.bonus) { while (p.b.length <= r.level) p.b.push(0); p.b[r.level] = Math.max(p.b[r.level], r.stars); }
    else p.s[r.level] = Math.max(p.s[r.level] || 0, r.stars);
    if (!r.bonus && r.quiz !== null && r.quizzes > 1 && r.stars > 0) {
      // Hindi quests: each level has up to 5 short quizzes; remember which ones are cleared.
      p.q = p.q || [];
      const row = p.q[r.level] || [];
      while (row.length < r.quizzes) row.push(0);
      row[r.quiz] = 1; p.q[r.level] = row;
    }
    p.tries++; p.right += r.score; p.asked += r.of; p.last = r.t;
    await kv.hset("progress:" + id, key, JSON.stringify(p));
    await kv.pushLog("log:" + id, JSON.stringify({ t: r.t, c: r.country, g: r.game, l: r.level, x: r.bonus ? 1 : 0, sc: r.score, of: r.of, st: r.stars, qz: r.quizzes > 1 ? r.quiz : null }));
    return p;
  }

  /* Stars a player earned in this browser before signing in: keep the higher number for each level. */
  async function importStars(id, items) {
    const cur = await getProgress(id);
    const cmds = [];
    for (const it of items) {
      const key = it.country + ":" + it.game;
      const p = cur[key] || { s: [0, 0, 0, 0, 0], b: [], tries: 0, right: 0, asked: 0, first: Date.now(), last: Date.now() };
      let changed = !cur[key];
      it.s.forEach((v, i) => { if (v > (p.s[i] || 0)) { p.s[i] = v; changed = true; } });
      (it.b || []).forEach((v, i) => { if (v > (p.b[i] || 0)) { p.b[i] = v; changed = true; } });
      (it.q || []).forEach((row, i) => (row || []).forEach((v, k) => {
        if (v && !((p.q || [])[i] || [])[k]) { p.q = p.q || []; p.q[i] = p.q[i] || []; while (p.q[i].length <= k) p.q[i].push(0); p.q[i][k] = 1; changed = true; }
      }));
      if (changed && (p.s.some(Boolean) || p.b.some(Boolean) || (p.q || []).some((r) => r && r.some(Boolean)))) { cur[key] = p; cmds.push(["HSET", "progress:" + id, key, JSON.stringify(p)]); }
    }
    if (cmds.length) await kv.batch(cmds);
    return cur;
  }

  return { kv, getUser, saveUser, findByEmail, listUsers, deleteUser, getProgress, getLog, recordLevel, importStars };
}

module.exports = { openStore, createAccounts };
