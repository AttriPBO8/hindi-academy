/* ACCOUNT BAR + PROGRESS SYNC — added by the server to every page when someone is signed in.
 *
 * - Shows a slim bar at the top: who is signed in, My progress map, Admin portal (admins only), Sign out.
 * - On the game pages: puts the player's saved stars into this browser before the game starts, so their
 *   progress follows them to any device. Stars from another person on a shared computer are cleared.
 * - window.Account.levelDone(result) is called by quiz-engine.js after every level and saves it to the account.
 *   If the network drops, results wait in this browser and are sent next time. */
(function () {
  const A = window.__ACCOUNT__;
  if (!A || !A.user) return;
  const U = A.user;
  const PROG = /^gfa:([a-z]{2}):([a-z0-9-]+)(:bonus|:quests)?$/;
  const P = window.PortalI18N ? window.PortalI18N.P : (s) => s;
  const ls = {
    get(k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} },
    keys() { try { return Object.keys(localStorage); } catch (e) { return []; } }
  };
  const post = (url, body) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", keepalive: true, body: JSON.stringify(body) })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)));

  /* ---------- sync saved stars into this browser (game pages only) ---------- */
  function clearLocalProgress() { for (const k of ls.keys()) if (PROG.test(k)) ls.del(k); }
  if (A.progress) {
    const owner = ls.get("gfa:owner");
    const server = A.progress;
    const local = {};
    for (const k of ls.keys()) {
      const m = k.match(PROG); if (!m) continue;
      const key = m[1] + ":" + m[2], v = ls.get(k);
      if (!Array.isArray(v)) continue;
      local[key] = local[key] || { country: m[1], game: m[2], s: [0, 0, 0, 0, 0], b: [], q: [] };
      if (m[3] === ":bonus") local[key].b = v; else if (m[3] === ":quests") local[key].q = v.map((row) => (Array.isArray(row) ? row.map((x) => (x ? 1 : 0)) : [])); else local[key].s = v;
    }
    // Stars earned here by this same person (or before anyone signed in on this browser) are kept and sent up.
    // Recovery: a brand-new account with nothing saved yet also keeps stars left by an older account on this browser.
    // This brings progress back after the account store was wiped (for example Render restarting without Upstash).
    const freshAccount = !Object.keys(server).length && U.created && Date.now() - U.created < 24 * 3600 * 1000;
    const mine = owner === U.id || owner === null || freshAccount;
    const up = [];
    if (mine) for (const [key, it] of Object.entries(local)) {
      const sv = server[key] || { s: [], b: [], q: [] };
      const newQuiz = it.q.some((row, i) => row.some((v, k) => v && !(((sv.q || [])[i] || [])[k])));
      if (it.s.some((v, i) => v > (sv.s[i] || 0)) || it.b.some((v, i) => v > ((sv.b || [])[i] || 0)) || newQuiz) up.push(it);
    }
    clearLocalProgress();
    const merged = {};
    for (const [key, p] of Object.entries(server)) merged[key] = { s: p.s.slice(), b: (p.b || []).slice(), q: (p.q || []).map((r) => (r || []).slice()) };
    for (const it of up) {
      const key = it.country + ":" + it.game, m = (merged[key] = merged[key] || { s: [0, 0, 0, 0, 0], b: [], q: [] });
      it.s.forEach((v, i) => { m.s[i] = Math.max(m.s[i] || 0, v); });
      it.b.forEach((v, i) => { m.b[i] = Math.max(m.b[i] || 0, v); });
      it.q.forEach((row, i) => row.forEach((v, k) => { if (v) { m.q[i] = m.q[i] || []; m.q[i][k] = 1; } }));
    }
    for (const [key, p] of Object.entries(merged)) {
      ls.set("gfa:" + key, p.s);
      if (p.b.length) ls.set("gfa:" + key + ":bonus", p.b);
      // quiz-engine.js keeps quest ticks as true/false per quiz
      if (p.q.some((r) => r && r.some(Boolean))) ls.set("gfa:" + key + ":quests", Array.from({ length: 5 }, (_, i) => Array.from((p.q[i] || []), (v) => !!v)));
    }
    ls.set("gfa:owner", U.id);
    if (up.length) post("/api/progress/import", { items: up }).catch(() => {});
    // Results that could not be sent last time.
    const pending = ls.get("gfa:pending") || [];
    if (pending.length) {
      ls.del("gfa:pending");
      pending.reduce((p, r) => p.then(() => post("/api/progress", r)).catch(() => queue(r)), Promise.resolve());
    }
  }
  function queue(r) { const q = ls.get("gfa:pending") || []; q.push(r); ls.set("gfa:pending", q.slice(-100)); }

  window.Account = {
    user: U,
    levelDone(r) { post("/api/progress", r).catch(() => queue(r)); },
    signOut() {
      fetch("/auth/logout", { method: "POST", credentials: "same-origin" }).finally(() => {
        clearLocalProgress(); ls.del("gfa:owner"); ls.del("gfa:pending");
        location.href = "/login?out=1";
      });
    }
  };

  /* ---------- the bar ---------- */
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const css = `
  .acct-bar{position:relative;z-index:50;display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:4px 6px;
    max-width:980px;margin:0 auto;padding:6px 0;font:700 .86rem/1.2 var(--body,"Nunito","Segoe UI",system-ui,sans-serif)}
  .acct-bar .who{margin-right:auto;display:inline-flex;align-items:center;gap:8px;min-width:0;color:var(--muted,#59647f)}
  .acct-bar .who b{color:var(--ink,#1b2540);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:22ch}
  .acct-bar .av{width:26px;height:26px;border-radius:50%;display:inline-grid;place-items:center;flex:none;
    background:var(--maths,#3461d9);color:#fff;font:700 .8rem "Fredoka",system-ui,sans-serif}
  .acct-bar a,.acct-bar button{display:inline-flex;align-items:center;gap:5px;min-height:34px;padding:5px 12px;border-radius:999px;
    border:2px solid var(--line,#dbe2ef);background:var(--surface,#fff);color:var(--ink,#1b2540);text-decoration:none;font:inherit;cursor:pointer}
  .acct-bar a:hover,.acct-bar button:hover{border-color:var(--maths,#3461d9)}
  .acct-bar a[aria-current="page"]{background:var(--maths,#3461d9);border-color:var(--maths,#3461d9);color:#fff}
  .acct-bar .warn{border-color:#e8a400;background:#fff6d8;color:#5a4100}
  @media (max-width:560px){.acct-bar .lbl{display:none}.acct-bar .who b{max-width:14ch}}`;
  function mount() {
    if (document.querySelector(".acct-bar")) return;
    const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    const here = location.pathname;
    const cur = (p) => (here === p || here === p + "/" ? ' aria-current="page"' : "");
    const bar = document.createElement("nav");
    bar.className = "acct-bar"; bar.setAttribute("aria-label", P("Your account"));
    const initial = (U.name || U.email || "?").trim()[0].toUpperCase();
    const inGames = here === "/" || /^\/(index|hub)\.html$/.test(here) || here.startsWith("/games/");
    bar.innerHTML = `
      <span class="who"><span class="av" aria-hidden="true">${esc(initial)}</span><span class="lbl">${esc(P("Signed in as"))}</span> <b title="${esc(U.email)}">${esc(U.name || U.email)}</b></span>
      ${U.mustChange ? `<a class="warn" href="/progress#account">🔑 <span>${esc(P("Set a new password"))}</span></a>` : ""}
      <a href="/hub.html" aria-label="${esc(P("Games"))}"${inGames ? ' aria-current="page"' : ""}>🎮 <span class="lbl">${esc(P("Games"))}</span></a>
      <a href="/progress"${cur("/progress")}>🗺️ <span>${esc(P("My progress"))}</span></a>
      ${U.admin ? `<a href="/admin"${cur("/admin")}>🛡️ <span>${esc(P("Admin"))}</span></a>` : ""}
      <button type="button" data-signout aria-label="${esc(P("Sign out"))}">↩ <span class="lbl">${esc(P("Sign out"))}</span></button>`;
    bar.querySelector("[data-signout]").addEventListener("click", () => window.Account.signOut());
    document.body.prepend(bar);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();
