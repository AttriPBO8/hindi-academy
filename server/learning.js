/* THE ACADEMY'S PEOPLE, GROUPS, QUIZZES, QUIZ SETS, REMINDERS AND CERTIFICATES
 *
 *   People list ("roster")  Only people on this list (and admins) can sign in. Admins add people with first name,
 *                           last name and email, one at a time or as a CSV, and can send each an invite link.
 *                           Everyone who already had an account is added to the list automatically, once.
 *   Groups                  Named groups of people, e.g. "Class 6 A".
 *   Quizzes                 The 18 built-in games, plus quizzes an admin uploads as CSV or JSON.
 *   Quiz sets               A titled bundle of quizzes, e.g. "Classes 1–4 · Explorers" (one is made per class group to
 *                           start with). A certificate is earned by finishing every quiz in a set.
 *   Assignments             Quiz sets given to groups in one go, with an optional start and due date and reminder rules:
 *                           some days before the due date, on the due date, some days after the first quiz, and every
 *                           other day until finished.
 *   Certificates            Worked out from the progress already saved, so people who finished a set before this
 *                           feature existed get theirs too. Each has a code that can be checked at /verify/<code>.
 *
 * Everything is saved in the same store as the accounts (Upstash on Render). */
"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const LEVELS = 5;                 // built-in games
const MAX_QUIZ_LEVELS = 5;        // uploaded quizzes
const MAX_QUESTIONS = 60;         // per level of an uploaded quiz
const PER_ATTEMPT = 10;           // questions drawn per attempt of an uploaded quiz level
const PASS = 0.6;                 // share of right answers to clear an uploaded quiz level
const BAND_KEYS = ["1-4", "5-8", "9-12"];

function createLearning({ accounts, auth, catalog, mailer, siteDir, log = console.log }) {
  const kv = accounts.kv;
  const parse = (s) => { try { return s ? JSON.parse(s) : null; } catch (e) { return null; } };
  const TZ = process.env.TIMEZONE || "Asia/Kolkata";
  const RESTRICT = process.env.RESTRICT_LOGIN !== "off";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clean = (s, n) => String(s == null ? "" : s).replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
  const newId = (p) => p + crypto.randomBytes(5).toString("hex");
  const slug = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 24);
  const GAMES = Object.fromEntries(catalog.games.map((g) => [g.id, g]));
  const COUNTRY = Object.keys(catalog.countries)[0] || "in";
  let lastOrigin = (process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || "").replace(/\/+$/, "");

  /* ---------- dates in the academy's time zone ---------- */
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
  const localDate = (t) => fmt.format(new Date(t));
  const dayNum = (d) => Math.round(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 864e5);
  const daysBetween = (a, b) => dayNum(b) - dayNum(a);
  const validDate = (d) => (typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d)) ? d : "");
  const localHour = () => +new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", hour12: false }).format(new Date());

  /* ---------- simple hash-of-JSON tables ---------- */
  const table = (name) => ({
    all: async () => Object.values(await kv.hgetall(name)).map(parse).filter(Boolean),
    map: async () => { const o = {}; for (const [k, v] of Object.entries(await kv.hgetall(name))) { const x = parse(v); if (x) o[k] = x; } return o; },
    get: async (id) => parse(await kv.hget(name, id)),
    put: (id, v) => kv.hset(name, id, JSON.stringify(v)),
    del: (id) => kv.hdel(name, id)
  });
  const roster = table("roster"), groups = table("groups"), quizzes = table("quizzes"), sets = table("sets"),
    assignments = table("assignments"), certs = table("certs"), remlog = table("remlog");

  /* ---------- the people list, cached for sign-in checks ---------- */
  let rosterCache = null, rosterAt = 0;
  async function rosterMap() {
    if (rosterCache && Date.now() - rosterAt < 20000) return rosterCache;
    rosterCache = await roster.map(); rosterAt = Date.now();
    return rosterCache;
  }
  const dropCache = () => { rosterCache = null; };
  async function listed(email) {
    if (!RESTRICT) return { email };
    return (await rosterMap())[String(email || "").toLowerCase()] || null;
  }

  /* Once: everyone who already has an account goes on the list, and one quiz set is made per class group. */
  async function setup() {
    if (!(await kv.hget("meta", "rosterImported"))) {
      const users = await accounts.listUsers();
      for (const u of users) {
        if (await roster.get(u.email)) continue;
        const parts = String(u.name || "").trim().split(/\s+/);
        await roster.put(u.email, { email: u.email, first: clean(parts[0] || "", 40), last: clean(parts.slice(1).join(" "), 40), added: Date.now(), source: "existing account", groups: [] });
      }
      await kv.hset("meta", "rosterImported", String(Date.now()));
      if (users.length) log(`People list: added ${users.length} existing account(s).`);
    }
    if (!(await kv.hget("meta", "setsSeeded"))) {
      const hi = ["कक्षा 1–4 · खोजी", "कक्षा 5–8 · पथ-प्रदर्शक", "कक्षा 9–12 · अग्रणी"];
      const en = ["Classes 1–4 · Explorers", "Classes 5–8 · Navigators", "Classes 9–12 · Pioneers"];
      for (const b of [0, 1, 2]) {
        const id = "set-classes-" + BAND_KEYS[b];
        if (await sets.get(id)) continue;
        await sets.put(id, { id, title: en[b], title_hi: hi[b], band: b, items: catalog.games.filter((g) => g.band === b).map((g) => ({ kind: "game", id: g.id })), created: Date.now(), builtin: true });
      }
      await kv.hset("meta", "setsSeeded", String(Date.now()));
    }
    dropCache();
  }

  /* ---------- quizzes: CSV / JSON upload ---------- */
  function parseCSV(text) {
    const rows = []; let row = [], cell = "", q = false;
    text = String(text).replace(/^﻿/, "");
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c;
      } else if (c === '"') q = true;
      else if (c === ",") { row.push(cell); cell = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
      else cell += c;
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.some((x) => String(x).trim() !== ""));
  }
  const KEY = (h) => String(h).trim().toLowerCase().replace(/[\s.]+/g, "_").replace(/[^a-z0-9_]/g, "");
  const ALIAS = { quiz: "title", quiz_title: "title", quiz_name: "title", quiz_title_hi: "title_hi", quiz_name_hi: "title_hi",
    question: "q", question_hi: "q_hi", grade: "band", class: "band", class_group: "band", classes: "band",
    a: "option_a", b: "option_b", c: "option_c", d: "option_d", option1: "option_a", option2: "option_b", option3: "option_c", option4: "option_d",
    choice1: "option_a", choice2: "option_b", choice3: "option_c", choice4: "option_d", correct: "answer", correct_answer: "answer",
    a_hi: "option_a_hi", b_hi: "option_b_hi", c_hi: "option_c_hi", d_hi: "option_d_hi", explain: "explanation", explain_hi: "explanation_hi" };
  const normRow = (o) => { const r = {}; for (const [k, v] of Object.entries(o || {})) { const kk = KEY(k); r[ALIAS[kk] || kk] = v == null ? "" : String(v); } return r; };
  function bandOf(v) {
    const s = String(v == null ? "" : v).trim().toLowerCase();
    if (s === "") return null;
    if (/^[0-2]$/.test(s)) return +s;
    const n = +(s.match(/\d+/) || [])[0];
    if (!n) return null;
    return n <= 4 ? 0 : n <= 8 ? 1 : 2;
  }
  const SUBJ = (v) => { const s = String(v || "").toLowerCase(); return /math|गणित/.test(s) ? "maths" : /sci|विज्ञान/.test(s) ? "science" : /geo|भूगोल/.test(s) ? "geography" : s ? "other" : "other"; };

  /* Rows (from CSV, or JSON rows) → quizzes. One quiz per title; "level" (1–5) splits a quiz into levels. */
  function rowsToQuizzes(rows) {
    const byTitle = new Map(), errors = [];
    rows.forEach((raw, i) => {
      const r = normRow(raw), line = i + 2;
      const title = clean(r.title, 80);
      if (!title) return errors.push(`Row ${line}: no quiz title.`);
      if (!byTitle.has(title)) byTitle.set(title, { title, title_hi: clean(r.title_hi, 80), subject: SUBJ(r.subject), band: bandOf(r.band), levels: [] });
      const quiz = byTitle.get(title);
      if (!quiz.title_hi && r.title_hi) quiz.title_hi = clean(r.title_hi, 80);
      const lv = Math.max(1, Math.min(MAX_QUIZ_LEVELS, parseInt(r.level, 10) || 1)) - 1;
      while (quiz.levels.length <= lv) quiz.levels.push({ name: "", name_hi: "", questions: [] });
      if (r.level_name) quiz.levels[lv].name = clean(r.level_name, 60);
      if (r.level_name_hi) quiz.levels[lv].name_hi = clean(r.level_name_hi, 60);
      const options = ["option_a", "option_b", "option_c", "option_d", "option_e", "option_f"].map((k) => clean(r[k], 160)).filter(Boolean);
      const options_hi = ["option_a_hi", "option_b_hi", "option_c_hi", "option_d_hi", "option_e_hi", "option_f_hi"].map((k) => clean(r[k], 160)).filter(Boolean);
      quiz.levels[lv].questions.push({ q: r.q, q_hi: r.q_hi, options, options_hi, answer: r.answer, explain: r.explanation, explain_hi: r.explanation_hi, _line: line });
    });
    return { quizzes: [...byTitle.values()], errors };
  }
  function answerIndex(ans, options) {
    const s = String(ans == null ? "" : ans).trim();
    if (/^[A-Fa-f]$/.test(s)) return s.toUpperCase().charCodeAt(0) - 65;
    if (/^[1-6]$/.test(s)) return +s - 1;
    const i = options.findIndex((o) => o.trim().toLowerCase() === s.toLowerCase());
    return i;
  }
  /* Checks one quiz and returns it cleaned, with a list of problems. */
  function checkQuiz(qz, where) {
    const errors = [], out = { title: clean(qz.title, 80), title_hi: clean(qz.title_hi, 80), subject: SUBJ(qz.subject), band: bandOf(qz.band), levels: [] };
    if (!out.title) errors.push(`${where}: the quiz has no title.`);
    let levels = Array.isArray(qz.levels) ? qz.levels : Array.isArray(qz.questions) ? [{ questions: qz.questions }] : [];
    if (!levels.length) errors.push(`${where}: no questions.`);
    if (levels.length > MAX_QUIZ_LEVELS) { errors.push(`${where}: at most ${MAX_QUIZ_LEVELS} levels; the rest were left out.`); levels = levels.slice(0, MAX_QUIZ_LEVELS); }
    levels.forEach((lv, li) => {
      const qs = (Array.isArray(lv.questions) ? lv.questions : []).slice(0, MAX_QUESTIONS);
      const L = { name: clean(lv.name, 60), name_hi: clean(lv.name_hi, 60), questions: [] };
      qs.forEach((x, qi) => {
        const at = x._line ? `Row ${x._line}` : `${where}, level ${li + 1}, question ${qi + 1}`;
        const q = clean(x.q || x.question, 400), q_hi = clean(x.q_hi || x.question_hi, 400);
        const options = (Array.isArray(x.options) ? x.options : Array.isArray(x.choices) ? x.choices : []).map((o) => clean(o, 160)).filter(Boolean).slice(0, 6);
        const options_hi = (Array.isArray(x.options_hi) ? x.options_hi : Array.isArray(x.choices_hi) ? x.choices_hi : []).map((o) => clean(o, 160)).filter(Boolean).slice(0, 6);
        if (!q) return errors.push(`${at}: the question is empty.`);
        if (options.length < 2) return errors.push(`${at}: needs at least 2 answer choices.`);
        const ai = answerIndex(x.answer !== undefined ? x.answer : x.correct, options);
        if (ai < 0 || ai >= options.length) return errors.push(`${at}: the answer must be A–${String.fromCharCode(64 + options.length)}, 1–${options.length}, or the exact text of a choice.`);
        const item = { q, options, answer: ai };
        if (q_hi) item.q_hi = q_hi;
        if (options_hi.length === options.length) item.options_hi = options_hi;
        else if (options_hi.length) errors.push(`${at}: Hindi choices left out (need ${options.length}, found ${options_hi.length}).`);
        const ex = clean(x.explain || x.explanation, 300), exh = clean(x.explain_hi || x.explanation_hi, 300);
        if (ex) item.explain = ex; if (exh) item.explain_hi = exh;
        L.questions.push(item);
      });
      if (L.questions.length) out.levels.push(L);
      else errors.push(`${where}, level ${li + 1}: no usable questions.`);
    });
    return { quiz: out, errors };
  }
  function parseUpload(text, format) {
    text = String(text || "");
    const fmtGuess = format === "csv" || format === "json" ? format : /^\s*[[{]/.test(text) ? "json" : "csv";
    let list = [], errors = [];
    if (fmtGuess === "json") {
      let data;
      try { data = JSON.parse(text); } catch (e) { return { quizzes: [], errors: ["This is not valid JSON: " + e.message] }; }
      const arr = Array.isArray(data) ? data : Array.isArray(data.quizzes) ? data.quizzes : [data];
      if (arr.length && arr.every((x) => x && (x.question || x.q) && !x.levels && !x.questions)) {
        ({ quizzes: list, errors } = rowsToQuizzes(arr));     // flat rows, like the CSV
      } else list = arr;
    } else {
      const rows = parseCSV(text);
      if (rows.length < 2) return { quizzes: [], errors: ["The CSV needs a header row and at least one question row."] };
      const head = rows[0];
      ({ quizzes: list, errors } = rowsToQuizzes(rows.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])))));
    }
    const out = [];
    list.slice(0, 50).forEach((qz, i) => {
      const { quiz, errors: e } = checkQuiz(qz || {}, `Quiz ${i + 1}${qz && qz.title ? ` ("${clean(qz.title, 40)}")` : ""}`);
      errors.push(...e);
      if (quiz.title && quiz.levels.length) out.push(quiz);
    });
    return { quizzes: out, errors, format: fmtGuess };
  }
  async function saveQuizzes(list, by) {
    const existing = await quizzes.all(), result = [];
    for (const qz of list) {
      const same = existing.find((x) => x.title.toLowerCase() === qz.title.toLowerCase());
      const id = same ? same.id : (slug(qz.title) || "quiz") + "-" + crypto.randomBytes(2).toString("hex");
      const rec = { ...qz, id, created: same ? same.created : Date.now(), updated: Date.now(), by };
      await quizzes.put(id, rec);
      result.push({ id, title: qz.title, updated: !!same, levels: qz.levels.length, questions: qz.levels.reduce((a, l) => a + l.questions.length, 0) });
    }
    return result;
  }
  const quizMeta = (q) => ({ id: q.id, title: q.title, title_hi: q.title_hi || "", subject: q.subject, band: q.band, levels: q.levels.length,
    questions: q.levels.reduce((a, l) => a + l.questions.length, 0), hindi: q.levels.every((l) => l.questions.every((x) => x.q_hi)), created: q.created, updated: q.updated });

  /* ---------- progress → finished quizzes and sets ---------- */
  const gameKey = (it) => (it.kind === "quiz" ? "q-" + it.id : it.id);
  function itemTitle(it, qmap) {
    if (it.kind === "game") { const g = GAMES[it.id]; return g ? { title: g.title, title_hi: g.title_hi, icon: g.icon, subject: g.subject } : null; }
    const q = qmap[it.id]; return q ? { title: q.title, title_hi: q.title_hi || q.title, icon: "📝", subject: q.subject } : null;
  }
  function itemStatus(progress, it, qmap) {
    const levels = it.kind === "game" ? LEVELS : qmap[it.id] ? qmap[it.id].levels.length : 0;
    const p = progress[COUNTRY + ":" + gameKey(it)] || Object.entries(progress).find(([k]) => k.split(":")[1] === gameKey(it))?.[1];
    const s = p ? p.s.slice(0, levels) : [];
    const levelsDone = s.filter((x) => x > 0).length;
    return { levels, levelsDone, done: levels > 0 && levelsDone >= levels, stars: s.reduce((a, b) => a + (b || 0), 0),
      right: p ? p.right || 0 : 0, asked: p ? p.asked || 0 : 0, first: p && (p.tries || levelsDone) ? p.first || 0 : 0, last: p ? p.last || 0 : 0 };
  }
  function setStatus(progress, set, qmap) {
    const items = set.items.filter((it) => itemTitle(it, qmap)).map((it) => ({ ...it, ...itemTitle(it, qmap), ...itemStatus(progress, it, qmap),
      href: it.kind === "game" ? `/games/${it.id}.html` : `/quiz/${it.id}` }));
    const done = items.filter((x) => x.done).length;
    const firsts = items.map((x) => x.first).filter(Boolean);
    return { items, done, total: items.length, complete: items.length > 0 && done === items.length,
      levelsDone: items.reduce((a, x) => a + x.levelsDone, 0), levels: items.reduce((a, x) => a + x.levels, 0),
      stars: items.reduce((a, x) => a + x.stars, 0), right: items.reduce((a, x) => a + x.right, 0), asked: items.reduce((a, x) => a + x.asked, 0),
      first: firsts.length ? Math.min(...firsts) : 0, last: Math.max(0, ...items.map((x) => x.last)) };
  }

  /* ---------- certificates ---------- */
  async function issueCerts(user, progress, allSets, qmap) {
    const fresh = [];
    for (const set of allSets) {
      const st = setStatus(progress, set, qmap);
      if (!st.complete) continue;
      const key = user.id + ":" + set.id;
      if (await certs.get(key)) continue;
      const r = (await rosterMap())[user.email];
      const name = r && (r.first || r.last) ? [r.first, r.last].filter(Boolean).join(" ") : user.name || user.email.split("@")[0];
      const code = auth.certCode(user.id, set.id);
      const cert = { code, uid: user.id, email: user.email, sid: set.id, name, title: set.title, title_hi: set.title_hi || set.title,
        items: st.items.map((x) => ({ title: x.title, title_hi: x.title_hi, icon: x.icon, stars: x.stars, levels: x.levels })),
        completed: st.last || Date.now(), issued: Date.now(), stars: st.stars, maxStars: st.levels * 3, right: st.right, asked: st.asked };
      await certs.put(key, cert);
      await kv.hset("certcodes", code, key);
      fresh.push(cert);
    }
    return fresh;
  }
  const certPublic = (c) => ({ code: c.code, name: c.name, title: c.title, title_hi: c.title_hi, items: c.items, completed: c.completed, issued: c.issued,
    stars: c.stars, maxStars: c.maxStars, right: c.right, asked: c.asked, sid: c.sid, uid: c.uid, email: c.email });
  async function scanAllCerts() {
    const [users, allSets, qmap] = await Promise.all([accounts.listUsers(), sets.all(), quizzes.map()]);
    let n = 0;
    for (const u of users) n += (await issueCerts(u, await accounts.getProgress(u.id), allSets, qmap)).length;
    return n;
  }

  /* ---------- who has which sets ---------- */
  async function assignedFor(email) {
    const [gs, as] = await Promise.all([groups.all(), assignments.all()]);
    const mine = new Set(gs.filter((g) => (g.members || []).includes(email)).map((g) => g.id));
    const out = {};
    for (const a of as) {
      if (!a.groups.some((g) => mine.has(g))) continue;
      for (const sid of a.sets) {
        const prev = out[sid];
        // If a set comes from two assignments, the earlier due date wins.
        if (!prev || (a.due && (!prev.due || a.due < prev.due))) out[sid] = { aid: a.id, due: a.due || "", start: a.start || "" };
      }
    }
    return out;
  }
  async function myLearning(user) {
    const [allSets, qmap, progress, assigned] = await Promise.all([sets.all(), quizzes.map(), accounts.getProgress(user.id), assignedFor(user.email)]);
    await issueCerts(user, progress, allSets, qmap);
    const mineCerts = (await certs.all()).filter((c) => c.uid === user.id);
    const today = localDate(Date.now());
    const list = allSets.map((s) => {
      const st = setStatus(progress, s, qmap), a = assigned[s.id];
      const cert = mineCerts.find((c) => c.sid === s.id);
      return { id: s.id, title: s.title, title_hi: s.title_hi || s.title, assigned: !!a, due: a ? a.due : "", start: a ? a.start : "",
        daysLeft: a && a.due ? daysBetween(today, a.due) : null, status: st, cert: cert ? cert.code : null };
    }).filter((s) => s.status.total > 0)
      .sort((x, y) => (y.assigned - x.assigned) || ((x.due || "9999") < (y.due || "9999") ? -1 : (x.due || "9999") > (y.due || "9999") ? 1 : 0) || x.title.localeCompare(y.title));
    return { sets: list, certificates: mineCerts.map(certPublic).sort((a, b) => b.completed - a.completed), today };
  }

  /* ---------- email messages ---------- */
  const siteUrl = (req) => (req ? auth.origin(req) : "") || lastOrigin;
  function inviteMessage(r, link) {
    const name = r.first || "";
    const subject = "Your invitation to Games for All Graders · आपका आमंत्रण";
    const text = `Hello ${name},\n\nYou have been invited to Games for All Graders, our Maths, Science and Geography learning games in English and Hindi.\n\nOpen this link to join: ${link}\nYou can sign in with Google using ${r.email}, or set a password.\n\nनमस्ते ${name},\n\nआपको Games for All Graders में आमंत्रित किया गया है: अंग्रेज़ी और हिन्दी में गणित, विज्ञान और भूगोल के खेल।\nजुड़ने के लिए यह लिंक खोलें: ${link}\nआप ${r.email} से Google द्वारा साइन इन कर सकते हैं, या पासवर्ड बना सकते हैं।`;
    const html = mailHtml(`<p>Hello ${esc(name)},</p><p>You have been invited to <b>Games for All Graders</b>: Maths, Science and Geography learning games in English and Hindi.</p>
      ${button(link, "Join now · अभी जुड़ें")}
      <p>Sign in with Google using <b>${esc(r.email)}</b>, or set a password.</p><hr>
      <p lang="hi">नमस्ते ${esc(name)},</p><p lang="hi">आपको <b>Games for All Graders</b> में आमंत्रित किया गया है: अंग्रेज़ी और हिन्दी में गणित, विज्ञान और भूगोल के खेल। ऊपर के बटन से जुड़ें। आप <b>${esc(r.email)}</b> से Google द्वारा साइन इन कर सकते हैं, या पासवर्ड बना सकते हैं।</p>
      <p style="color:#59647f;font-size:13px">${esc(link)}</p>`);
    return { subject, text, html };
  }
  function reminderMessage(r, rows, link, kind) {
    const name = r.first || "";
    const lead = { due: "is due today", after: "is waiting for you to finish", alt: "is not finished yet" }[kind] || (kind && kind[0] === "b" ? `is due in ${kind.slice(1)} day${kind.slice(1) === "1" ? "" : "s"}` : "is not finished yet");
    const leadHi = { due: "आज पूरा करना है", after: "पूरा होने का इंतज़ार कर रहा है", alt: "अभी पूरा नहीं हुआ है" }[kind] || (kind && kind[0] === "b" ? `${kind.slice(1)} दिन में पूरा करना है` : "अभी पूरा नहीं हुआ है");
    const subject = rows.length === 1 ? `Reminder: ${rows[0].title} ${lead} · याद दिलाना` : `Reminder: ${rows.length} quiz sets to finish · याद दिलाना`;
    const line = (x) => `${x.title}: ${x.done} of ${x.total} quizzes done${x.due ? `, due ${x.due}` : ""}`;
    const lineHi = (x) => `${x.title_hi}: ${x.total} में से ${x.done} क्विज़ पूरी${x.due ? `, अंतिम तिथि ${x.due}` : ""}`;
    const text = `Hello ${name},\n\nA friendly reminder: your quiz set ${lead}.\n${rows.map((x) => "- " + line(x)).join("\n")}\n\nCarry on here: ${link}\nFinish every quiz in a set to earn your certificate.\n\nनमस्ते ${name},\nयाद दिलाना: आपका क्विज़ सेट ${leadHi}।\n${rows.map((x) => "- " + lineHi(x)).join("\n")}\nयहाँ जारी रखें: ${link}\nसेट की हर क्विज़ पूरी करके प्रमाणपत्र पाएँ।`;
    const html = mailHtml(`<p>Hello ${esc(name)},</p><p>A friendly reminder: your quiz set ${esc(lead)}.</p><ul>${rows.map((x) => `<li>${esc(line(x))}</li>`).join("")}</ul>
      ${button(link, "Carry on · जारी रखें")}<p>Finish every quiz in a set to earn your certificate. 🎓</p><hr>
      <p lang="hi">नमस्ते ${esc(name)},</p><p lang="hi">याद दिलाना: आपका क्विज़ सेट ${esc(leadHi)}।</p><ul lang="hi">${rows.map((x) => `<li>${esc(lineHi(x))}</li>`).join("")}</ul>
      <p lang="hi">सेट की हर क्विज़ पूरी करके प्रमाणपत्र पाएँ। 🎓</p>`);
    return { subject, text, html };
  }
  const button = (href, label) => `<p><a href="${esc(href)}" style="display:inline-block;background:#3461d9;color:#fff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px">${esc(label)}</a></p>`;
  const mailHtml = (body) => `<!doctype html><html><body style="margin:0;background:#f2f5fb;padding:24px;font-family:Segoe UI,Arial,sans-serif;color:#1b2540"><div style="max-width:560px;margin:0 auto;background:#fff;border-radius:16px;padding:24px;line-height:1.55">
    <p style="font-size:20px;font-weight:700;margin:0 0 12px">🎓 Games for All Graders · India</p>${body}</div></body></html>`;

  async function deliver(r, msg, kind, extra = {}) {
    const res = await mailer.send({ to: r.email, name: [r.first, r.last].filter(Boolean).join(" "), ...msg });
    const entry = { t: Date.now(), to: r.email, name: [r.first, r.last].filter(Boolean).join(" "), kind, subject: msg.subject,
      status: res.ok ? "sent" : res.provider === "none" ? "not-sent" : "failed", error: res.ok ? "" : res.error, text: msg.text.slice(0, 1800), ...extra };
    await kv.pushLog("outbox", JSON.stringify(entry));
    return entry;
  }
  async function sendInvites(emails, req) {
    const map = await rosterMap(), out = [];
    for (const email of emails) {
      const r = map[email]; if (!r) continue;
      const link = siteUrl(req) + "/login?invite=" + encodeURIComponent(auth.makeInvite(email));
      const entry = await deliver(r, inviteMessage(r, link), "invite");
      r.invited = Date.now(); r.inviteCount = (r.inviteCount || 0) + 1; r.inviteStatus = entry.status;
      await roster.put(email, r);
      out.push({ email, link, status: entry.status, error: entry.error });
    }
    dropCache();
    return out;
  }

  /* ---------- reminders ---------- */
  let running = null;
  async function runReminders({ req = null, force = false, only = null, now = Date.now() } = {}) {
    if (running) return running;
    running = (async () => {
      const today = localDate(now);
      const [as, gs, allSets, qmap, map, logs] = await Promise.all([assignments.all(), groups.map(), sets.map(), quizzes.map(), rosterMap(), remlog.map()]);
      const summary = { checked: 0, sent: 0, notSent: 0, failed: 0, skipped: 0, today };
      // Gather, per person, the unfinished sets of every assignment that wants a reminder today.
      const perPerson = new Map();
      for (const a of as) {
        if (only && a.id !== only) continue;
        if (a.start && today < a.start && !force) continue;
        const rules = a.rules || {};
        const emails = new Set(a.groups.flatMap((g) => (gs[g] ? gs[g].members || [] : [])));
        for (const email of emails) {
          const r = map[email]; if (!r) continue;
          summary.checked++;
          const user = await accounts.findByEmail(email);
          const progress = user ? await accounts.getProgress(user.id) : {};
          const open = a.sets.map((sid) => allSets[sid]).filter(Boolean).map((s) => ({ s, st: setStatus(progress, s, qmap) })).filter((x) => x.st.total && !x.st.complete);
          if (!open.length) continue;
          const lk = a.id + ":" + email, L = logs[lk] || { kinds: {}, lastDay: "" };
          if (L.lastDay === today && !force) { summary.skipped++; continue; }
          let kind = force ? "now" : null;
          const daysLeft = a.due ? daysBetween(today, a.due) : null;
          if (!kind && a.due && (rules.before || []).includes(daysLeft) && !L.kinds["b" + daysLeft]) kind = "b" + daysLeft;
          if (!kind && a.due && rules.onDue && daysLeft === 0 && !L.kinds.due) kind = "due";
          const first = Math.min(...open.map((x) => x.st.first || Infinity));
          if (!kind && rules.afterFirst > 0 && isFinite(first) && daysBetween(localDate(first), today) >= rules.afterFirst && !L.kinds.after) kind = "after";
          if (!kind && rules.alternate) {
            const stop = rules.until || a.due || "";
            const begin = a.start || localDate(a.created);
            const onTime = today >= begin && (!stop || today <= stop) && daysBetween(begin, today) <= 120;
            if (onTime && (!L.lastDay || daysBetween(L.lastDay, today) >= 2)) kind = "alt";
          }
          if (!kind) continue;
          if (!perPerson.has(email)) perPerson.set(email, { r, user, rows: [], kinds: [], keys: [] });
          const pp = perPerson.get(email);
          for (const x of open) pp.rows.push({ title: x.s.title, title_hi: x.s.title_hi || x.s.title, done: x.st.done, total: x.st.total, due: a.due || "" });
          pp.kinds.push(kind); pp.keys.push([lk, L, kind]);
        }
      }
      // One email per person per run, however many assignments are due.
      for (const [email, pp] of perPerson) {
        const base = siteUrl(req);
        const link = pp.user ? base + "/progress#sets" : base + "/login?invite=" + encodeURIComponent(auth.makeInvite(email));
        const kind = pp.kinds.includes("due") ? "due" : pp.kinds.find((k) => k[0] === "b") || pp.kinds[0];
        const entry = await deliver(pp.r, reminderMessage(pp.r, pp.rows, link, kind), "reminder", { rule: kind, link });
        summary[entry.status === "sent" ? "sent" : entry.status === "not-sent" ? "notSent" : "failed"]++;
        for (const [lk, L, k] of pp.keys) { L.kinds[k] = today; L.lastDay = today; L.count = (L.count || 0) + 1; await remlog.put(lk, L); }
      }
      await kv.hset("meta", "lastReminderRun", JSON.stringify({ t: Date.now(), ...summary }));
      return summary;
    })();
    try { return await running; } finally { running = null; }
  }
  // While the server is awake, check once an hour (between 8 am and 8 pm in TIMEZONE). The free plan sleeps,
  // so the GitHub Action in .github/workflows/reminders.yml also wakes it each morning.
  setInterval(() => { const h = localHour(); if (h >= 8 && h < 20) runReminders().catch((e) => log("Reminders failed:", e.message)); }, 3600e3).unref();

  /* ---------- request handling ---------- */
  const PAGES = path.join(siteDir, "portal");
  async function readJSON(req, limit) {
    return new Promise((resolve) => {
      let data = "";
      req.on("data", (ch) => { data += ch; if (data.length > limit) { req.destroy(); resolve(null); } });
      req.on("end", () => { try { resolve(JSON.parse(data || "{}")); } catch (e) { resolve(null); } });
    });
  }
  const send = (res, status, obj) => { res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" }); res.end(JSON.stringify(obj)); };
  const PATHS = /^\/api\/(admin\/(roster|groups|quizzes|quiz\/|sets|assignments|certificates|outbox|reminders)|my\/|quiz\/|certificate\/|cron\/)|^\/verify\//;
  const wants = (p) => PATHS.test(p);

  async function handle(req, res, url, p) {
    if (req.method === "POST" && !auth.sameOrigin(req) && !p.startsWith("/api/cron/")) return send(res, 403, { error: "Wrong origin." });

    /* --- public --- */
    if (p.startsWith("/api/cron/reminders")) {
      if (!auth.cronOk(url.searchParams.get("key") || req.headers["x-cron-key"])) return send(res, 403, { error: "Wrong or missing CRON_KEY." });
      return send(res, 200, await runReminders({ req }));
    }
    const vm = p.match(/^\/verify\/([A-Z0-9]{10})$/i);
    if (vm) return verifyPage(res, vm[1].toUpperCase());

    const me = await auth.currentUser(req);
    if (!me) return send(res, 401, { error: "Please sign in." });
    if (auth.isAdmin(me)) lastOrigin = auth.origin(req);

    /* --- learners --- */
    if (p === "/api/my/learning") return send(res, 200, await myLearning(me));
    if (p === "/api/my/summary") {
      const d = await myLearning(me);
      const open = d.sets.filter((s) => s.assigned && !s.status.complete);
      return send(res, 200, { open: open.length, dueSoon: open.filter((s) => s.daysLeft !== null && s.daysLeft <= 3).map((s) => ({ title: s.title, title_hi: s.title_hi, due: s.due, daysLeft: s.daysLeft })), certificates: d.certificates.length });
    }
    let m = p.match(/^\/api\/quiz\/([a-z0-9-]{3,40})$/);
    if (m) {
      const q = await quizzes.get(m[1]);
      if (!q) return send(res, 404, { error: "Quiz not found." });
      const prog = (await accounts.getProgress(me.id))[COUNTRY + ":q-" + q.id] || null;
      return send(res, 200, { quiz: q, progress: prog, country: COUNTRY, perAttempt: PER_ATTEMPT, pass: PASS });
    }
    m = p.match(/^\/api\/certificate\/([A-Z0-9]{10})$/i);
    if (m) {
      const key = await kv.hget("certcodes", m[1].toUpperCase());
      const c = key && (await certs.get(key));
      if (!c || (c.uid !== me.id && !auth.isAdmin(me))) return send(res, 404, { error: "Certificate not found." });
      return send(res, 200, { certificate: certPublic(c), signatory: process.env.CERT_SIGNATORY || "Academy Director", brand: process.env.CERT_BRAND || "Games for All Graders · India" });
    }

    /* --- admins --- */
    if (!p.startsWith("/api/admin/")) return send(res, 404, { error: "Not found." });
    if (!auth.isAdmin(me)) return send(res, 403, { error: "Only admins can see this." });
    const b = req.method === "POST" ? await readJSON(req, p === "/api/admin/quizzes" ? 3e6 : 3e5) : {};
    if (b === null) return send(res, 400, { error: "That upload is too big or not readable." });

    if (p === "/api/admin/roster") {
      if (req.method === "GET") {
        const [map, users, gs] = await Promise.all([rosterMap(), accounts.listUsers(), groups.all()]);
        const byEmail = Object.fromEntries(users.map((u) => [u.email, u]));
        const people = Object.values(map).map((r) => {
          const u = byEmail[r.email];
          return { ...r, groups: gs.filter((g) => (g.members || []).includes(r.email)).map((g) => g.id), account: u ? { id: u.id, lastSeen: u.lastSeen, provider: auth.publicUser(u).provider, disabled: !!u.disabled, admin: auth.isAdmin(u) } : null };
        }).sort((a, b2) => (a.last + a.first).localeCompare(b2.last + b2.first));
        const unlisted = users.filter((u) => !map[u.email]).map((u) => ({ email: u.email, name: u.name, admin: auth.isAdmin(u) }));
        return send(res, 200, { people, unlisted, restrict: RESTRICT, mail: mailer.provider, mailFrom: mailer.from });
      }
      const now = Date.now(), added = [], problems = [];
      const addOne = async (first, last, email, groupIds, source) => {
        email = auth.cleanEmail(email);
        if (!auth.validEmail(email)) return problems.push(`"${clean(email, 60)}" is not an email address.`);
        const prev = await roster.get(email);
        const r = { ...(prev || { added: now, source }), email, first: clean(first, 40) || (prev ? prev.first : ""), last: clean(last, 40) || (prev ? prev.last : "") };
        await roster.put(email, r);
        for (const gid of groupIds || []) {
          const g = await groups.get(gid);
          if (g && !g.members.includes(email)) { g.members.push(email); await groups.put(gid, g); }
        }
        added.push({ email, updated: !!prev });
      };
      if (b.action === "add") {
        await addOne(b.first, b.last, b.email, b.groups, "admin");
      } else if (b.action === "bulk") {
        // CSV or pasted lines: first name, last name, email, optional group name(s) separated by ";"
        const rows = parseCSV(String(b.text || ""));
        const allGroups = await groups.all();
        const groupId = async (name) => {
          name = clean(name, 60); if (!name) return null;
          let g = allGroups.find((x) => x.name.toLowerCase() === name.toLowerCase());
          if (!g) { g = { id: newId("g_"), name, members: [], created: now }; allGroups.push(g); await groups.put(g.id, g); }
          return g.id;
        };
        for (const [i, row] of rows.entries()) {
          const cells = row.map((x) => String(x).trim());
          if (i === 0 && /first|name/i.test(cells[0] || "") && !/@/.test(cells.join(""))) continue; // header row
          const at = cells.findIndex((x) => /@/.test(x));
          if (at < 0) { problems.push(`Line ${i + 1}: no email address.`); continue; }
          const names = cells.slice(0, at), more = cells.slice(at + 1);
          const gids = [];
          for (const gname of (more.join(";")).split(";")) { const id = await groupId(gname); if (id) gids.push(id); }
          for (const gid of b.groups || []) gids.push(gid);
          await addOne(names[0] || "", names.slice(1).join(" "), cells[at], gids, "admin (list)");
          if (added.length > 2000) break;
        }
      } else if (b.action === "update") {
        const r = await roster.get(auth.cleanEmail(b.email));
        if (!r) return send(res, 404, { error: "Not on the list." });
        r.first = clean(b.first, 40); r.last = clean(b.last, 40); await roster.put(r.email, r);
        const u = await accounts.findByEmail(r.email);
        if (u && (u.nameFromList || !u.name || u.name === u.email.split("@")[0])) { u.name = [r.first, r.last].filter(Boolean).join(" ") || u.name; u.nameFromList = true; await accounts.saveUser(u); }
      } else if (b.action === "remove") {
        const list = (b.emails || []).map(auth.cleanEmail);
        for (const email of list) await roster.del(email);
        for (const g of await groups.all()) { const keep = g.members.filter((e) => !list.includes(e)); if (keep.length !== g.members.length) { g.members = keep; await groups.put(g.id, g); } }
        dropCache();
        return send(res, 200, { ok: true, removed: list.length });
      } else if (b.action === "invite") {
        dropCache();
        return send(res, 200, { ok: true, invites: await sendInvites((b.emails || []).map(auth.cleanEmail), req), mail: mailer.provider });
      } else if (b.action === "invite-link") {
        const email = auth.cleanEmail(b.email);
        if (!(await roster.get(email))) return send(res, 404, { error: "Not on the list." });
        return send(res, 200, { link: siteUrl(req) + "/login?invite=" + encodeURIComponent(auth.makeInvite(email)) });
      } else return send(res, 400, { error: "Unknown action." });
      dropCache();
      let invites = [];
      if (b.invite && added.length) invites = await sendInvites(added.filter((a) => !a.updated || b.action === "add").map((a) => a.email), req);
      return send(res, 200, { ok: true, added, problems, invites, mail: mailer.provider });
    }

    if (p === "/api/admin/groups") {
      if (req.method === "GET") return send(res, 200, { groups: (await groups.all()).sort((a, b2) => a.name.localeCompare(b2.name)) });
      const g = b.id ? await groups.get(b.id) : null;
      if (b.action === "create") {
        const name = clean(b.name, 60); if (!name) return send(res, 400, { error: "Please type a group name." });
        const ng = { id: newId("g_"), name, members: [...new Set((b.members || []).map(auth.cleanEmail))], created: Date.now() };
        await groups.put(ng.id, ng); return send(res, 200, { ok: true, group: ng });
      }
      if (!g) return send(res, 404, { error: "No such group." });
      if (b.action === "rename") { g.name = clean(b.name, 60) || g.name; }
      else if (b.action === "members") { g.members = [...new Set((b.members || []).map(auth.cleanEmail).filter(Boolean))]; }
      else if (b.action === "delete") {
        await groups.del(g.id);
        for (const a of await assignments.all()) if (a.groups.includes(g.id)) { a.groups = a.groups.filter((x) => x !== g.id); await assignments.put(a.id, a); }
        return send(res, 200, { ok: true });
      } else return send(res, 400, { error: "Unknown action." });
      await groups.put(g.id, g); return send(res, 200, { ok: true, group: g });
    }

    if (p === "/api/admin/quizzes") {
      if (req.method === "GET") return send(res, 200, { quizzes: (await quizzes.all()).map(quizMeta).sort((a, b2) => (b2.updated || 0) - (a.updated || 0)), games: catalog.games });
      if (b.action === "upload") {
        const { quizzes: list, errors, format } = parseUpload(b.text, b.format);
        if (b.dryRun || !list.length) return send(res, 200, { ok: !!list.length, preview: list.map((q) => ({ ...quizMeta({ ...q, id: "" }), sample: q.levels[0].questions[0] })), errors, format });
        const saved = await saveQuizzes(list, me.email);
        if (b.addToSet) {
          const s = await sets.get(b.addToSet);
          if (s) { for (const x of saved) if (!s.items.some((it) => it.kind === "quiz" && it.id === x.id)) s.items.push({ kind: "quiz", id: x.id }); await sets.put(s.id, s); }
        }
        return send(res, 200, { ok: true, saved, errors, format });
      }
      if (b.action === "delete") {
        await quizzes.del(b.id);
        for (const s of await sets.all()) { const keep = s.items.filter((it) => !(it.kind === "quiz" && it.id === b.id)); if (keep.length !== s.items.length) { s.items = keep; await sets.put(s.id, s); } }
        return send(res, 200, { ok: true });
      }
      return send(res, 400, { error: "Unknown action." });
    }
    m = p.match(/^\/api\/admin\/quiz\/([a-z0-9-]{3,40})$/);
    if (m) { const q = await quizzes.get(m[1]); return q ? send(res, 200, { quiz: q }) : send(res, 404, { error: "Quiz not found." }); }

    if (p === "/api/admin/sets") {
      if (req.method === "GET") return send(res, 200, { sets: await sets.all() });
      if (b.action === "save") {
        const title = clean(b.title, 90); if (!title) return send(res, 400, { error: "Please give the quiz set a title." });
        const qmap = await quizzes.map();
        const items = (b.items || []).filter((it) => it && ((it.kind === "game" && GAMES[it.id]) || (it.kind === "quiz" && qmap[it.id]))).map((it) => ({ kind: it.kind, id: it.id }));
        const prev = b.id ? await sets.get(b.id) : null;
        const s = { ...(prev || { id: (slug(title) || "set") + "-" + crypto.randomBytes(2).toString("hex"), created: Date.now() }), title, title_hi: clean(b.title_hi, 90), items, updated: Date.now() };
        await sets.put(s.id, s); return send(res, 200, { ok: true, set: s });
      }
      if (b.action === "delete") {
        await sets.del(b.id);
        for (const a of await assignments.all()) if (a.sets.includes(b.id)) { a.sets = a.sets.filter((x) => x !== b.id); await assignments.put(a.id, a); }
        return send(res, 200, { ok: true });
      }
      return send(res, 400, { error: "Unknown action." });
    }

    if (p === "/api/admin/assignments") {
      if (req.method === "GET") {
        const [as, gs, allSets, qmap, map] = await Promise.all([assignments.all(), groups.map(), sets.map(), quizzes.map(), rosterMap()]);
        const users = Object.fromEntries((await accounts.listUsers()).map((u) => [u.email, u]));
        const progCache = {};
        const rows = [];
        for (const a of as) {
          const emails = [...new Set(a.groups.flatMap((g) => (gs[g] ? gs[g].members : [])))].filter((e) => map[e]);
          let finished = 0, started = 0;
          const people = [];
          for (const e of emails) {
            const u = users[e];
            const prog = u ? (progCache[u.id] = progCache[u.id] || await accounts.getProgress(u.id)) : {};
            const st = a.sets.map((sid) => allSets[sid]).filter(Boolean).map((s) => setStatus(prog, s, qmap));
            const done = st.length && st.every((x) => x.complete);
            if (done) finished++; if (st.some((x) => x.first)) started++;
            people.push({ email: e, name: [map[e].first, map[e].last].filter(Boolean).join(" "), done, sets: st.map((x) => `${x.done}/${x.total}`), account: !!u });
          }
          rows.push({ ...a, people, finished, started, total: emails.length });
        }
        const last = parse(await kv.hget("meta", "lastReminderRun"));
        return send(res, 200, { assignments: rows.sort((x, y) => (y.created || 0) - (x.created || 0)), lastRun: last, mail: mailer.provider, cron: !!process.env.CRON_KEY, today: localDate(Date.now()), tz: TZ });
      }
      if (b.action === "create" || b.action === "update") {
        const allSets = await sets.map(), gs = await groups.map();
        const setIds = (b.sets || []).filter((x) => allSets[x]), groupIds = (b.groups || []).filter((x) => gs[x]);
        if (!setIds.length || !groupIds.length) return send(res, 400, { error: "Pick at least one quiz set and one group." });
        const r = b.rules || {};
        const rules = {
          before: String(r.before || "").split(/[,\s]+/).map((x) => parseInt(x, 10)).filter((x) => x > 0 && x <= 60).slice(0, 5),
          onDue: !!r.onDue, afterFirst: Math.max(0, Math.min(90, parseInt(r.afterFirst, 10) || 0)), alternate: !!r.alternate, until: validDate(r.until)
        };
        const prev = b.action === "update" ? await assignments.get(b.id) : null;
        if (b.action === "update" && !prev) return send(res, 404, { error: "No such assignment." });
        const a = { ...(prev || { id: newId("a_"), created: Date.now(), by: me.email }), sets: setIds, groups: groupIds, start: validDate(b.start), due: validDate(b.due), rules };
        if (a.due && a.start && a.due < a.start) return send(res, 400, { error: "The due date is before the start date." });
        await assignments.put(a.id, a); return send(res, 200, { ok: true, assignment: a });
      }
      if (b.action === "delete") { await assignments.del(b.id); return send(res, 200, { ok: true }); }
      if (b.action === "remind") return send(res, 200, { ok: true, summary: await runReminders({ req, force: true, only: b.id }) });
      return send(res, 400, { error: "Unknown action." });
    }
    if (p === "/api/admin/reminders" && req.method === "POST") return send(res, 200, { ok: true, summary: await runReminders({ req }) });

    if (p === "/api/admin/certificates") {
      if (req.method === "POST" && b.action === "scan") await scanAllCerts();
      else await scanAllCerts();
      return send(res, 200, { certificates: (await certs.all()).map(certPublic).sort((a, b2) => b2.completed - a.completed) });
    }
    if (p === "/api/admin/outbox") return send(res, 200, { outbox: ((await kv.lrange("outbox", 0, 149)) || []).map(parse).filter(Boolean), mail: mailer.provider, from: mailer.from });

    return send(res, 404, { error: "Not found." });
  }

  /* Public check page for a certificate code: shows the name (first name + initial), the set and the date only. */
  async function verifyPage(res, code) {
    const key = await kv.hget("certcodes", code);
    const c = key && (await certs.get(key));
    const short = c ? c.name.split(/\s+/).map((w, i) => (i === 0 ? w : w[0] + ".")).join(" ") : "";
    const body = c ? `<p class="ok">✔ Valid certificate · मान्य प्रमाणपत्र</p><h1>${esc(short)}</h1><p>completed · पूरा किया</p><h2>${esc(c.title)}<br><span lang="hi">${esc(c.title_hi)}</span></h2>
      <p>${esc(new Date(c.completed).toLocaleDateString("en-IN", { timeZone: TZ, day: "numeric", month: "long", year: "numeric" }))} · ${esc(code)}</p>`
      : `<p class="bad">✘ No certificate with this code · इस कोड का कोई प्रमाणपत्र नहीं</p><p>${esc(code)}</p>`;
    res.writeHead(c ? 200 : 404, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
    res.end(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Certificate check</title>
      <style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f2f5fb;color:#1b2540;font:16px/1.5 system-ui,sans-serif;padding:16px}main{background:#fff;border:2px solid #dbe2ef;border-radius:20px;padding:28px;max-width:460px;text-align:center}
      .ok{color:#17864c;font-weight:800}.bad{color:#b4480f;font-weight:800}h1{margin:8px 0 0}h2{font-size:1.15rem}@media(prefers-color-scheme:dark){body{background:#0f1528;color:#eef2fb}main{background:#182039;border-color:#2b3557}}</style></head>
      <body><main>${body}</main></body></html>`);
  }

  return { handle, wants, listed, setup, afterProgress, signedIn, userDeleted, runReminders, pageFor };

  /* hooks used by auth.js */
  async function afterProgress(user) {
    const [allSets, qmap, progress] = await Promise.all([sets.all(), quizzes.map(), accounts.getProgress(user.id)]);
    return (await issueCerts(user, progress, allSets, qmap)).map((c) => ({ code: c.code, title: c.title, title_hi: c.title_hi }));
  }
  async function signedIn(u) {
    const r = await roster.get(u.email);
    if (r && !r.joined) { r.joined = Date.now(); await roster.put(u.email, r); dropCache(); }
  }
  async function userDeleted(u) {
    for (const c of await certs.all()) if (c.uid === u.id) { await certs.del(u.id + ":" + c.sid); await kv.hdel("certcodes", c.code); }
  }
  /* Which portal page serves a path, if any. */
  function pageFor(p) {
    if (/^\/quiz\/[a-z0-9-]{3,40}\/?$/.test(p)) return path.join(PAGES, "quiz.html");
    if (/^\/certificate\/[A-Z0-9]{10}\/?$/i.test(p)) return path.join(PAGES, "certificate.html");
    return null;
  }
}

module.exports = { createLearning };
