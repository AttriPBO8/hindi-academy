/* PROGRESS MAP — draws one learner's progress across every game, subject and class group, in English or Hindi.
 * Used by the learner's own page (/progress) and by the admin portal (/admin).
 *
 *   ProgressMap.render(el, { catalog, progress, log, link })
 *     catalog  from /api/catalog (games with English and Hindi titles, countries, levels)
 *     progress { "<country>:<gameId>": { s:[stars per level], b:[bonus stars], q:[quest quizzes cleared per level], tries, right, asked, first, last } }
 *     log      recent level results (optional)
 *     link     true to make each game open its game page */
(function () {
  const I = window.PortalI18N || { P: (s, v) => (v ? s.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m)) : s), isHi: () => false };
  const P = I.P;
  const SUBJECTS = ["maths", "science", "geography"];
  const SUBJ_NAME = { maths: "Maths", science: "Science", geography: "Geography" };
  const BAND_NAMES = ["Explorers", "Navigators", "Pioneers"];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const sum = (a) => (a || []).reduce((x, y) => x + (y || 0), 0);
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const quizCount = (q) => (q || []).reduce((a, row) => a + (row || []).filter(Boolean).length, 0);
  const ago = (t) => {
    if (!t) return P("never");
    const s = (Date.now() - t) / 1000;
    if (s < 60) return P("just now"); if (s < 3600) return P("{n} min ago", { n: Math.round(s / 60) });
    if (s < 86400) return P("{n} h ago", { n: Math.round(s / 3600) }); if (s < 86400 * 30) return P("{n} days ago", { n: Math.round(s / 86400) });
    return new Date(t).toLocaleDateString(I.isHi() ? "hi-IN" : undefined);
  };
  const gTitle = (g) => (I.isHi() ? g.title_hi || g.title : g.title);
  const gTopic = (g) => (I.isHi() ? g.topic_hi || g.topic : g.topic);

  /* One game's record, combining every country key (this site has one country, India). */
  function gameRecord(progress, id) {
    let out = null;
    for (const [k, p] of Object.entries(progress)) {
      if (k.split(":")[1] !== id) continue;
      if (!out) out = { s: [0, 0, 0, 0, 0], b: [], q: [], tries: 0, right: 0, asked: 0, last: 0 };
      p.s.forEach((v, i) => { out.s[i] = Math.max(out.s[i], v || 0); });
      (p.b || []).forEach((v, i) => { out.b[i] = Math.max(out.b[i] || 0, v || 0); });
      (p.q || []).forEach((row, i) => (row || []).forEach((v, k2) => { if (v) { out.q[i] = out.q[i] || []; out.q[i][k2] = 1; } }));
      out.tries += p.tries || 0; out.right += p.right || 0; out.asked += p.asked || 0; out.last = Math.max(out.last, p.last || 0);
    }
    return out;
  }

  /* A winding trail of 5 stepping stones; each stone shows its stars (and quest quizzes cleared, in Hindi quests). */
  function trail(stars, q) {
    const W = 220, H = 54, n = stars.length;
    const pts = stars.map((_, i) => [14 + (i * (W - 28)) / (n - 1), i % 2 ? 38 : 16]);
    const seg = (a, b) => `M${a[0]},${a[1]} C${(a[0] + b[0]) / 2},${a[1]} ${(a[0] + b[0]) / 2},${b[1]} ${b[0]},${b[1]}`;
    let paths = "";
    for (let i = 0; i < n - 1; i++) paths += `<path class="path${stars[i] && stars[i + 1] ? " done" : ""}" d="${seg(pts[i], pts[i + 1])}"/>`;
    const nodes = pts.map(([x, y], i) => {
      const qd = q && q[i] ? q[i].filter(Boolean).length : 0;
      return `<circle class="node s${stars[i] || 0}" cx="${x}" cy="${y}" r="11"><title>${esc(P("Level {n}: {s} of 3 stars", { n: i + 1, s: stars[i] || 0 }))}${qd ? " · " + esc(P("Quizzes {a}/{b}", { a: qd, b: q[i].length })) : ""}</title></circle><text x="${x}" y="${y}">${stars[i] ? stars[i] + "★" : i + 1}</text>`;
    }).join("");
    return `<svg class="trail" viewBox="-2 0 ${W + 4} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(stars.map((s, i) => P("Level {n}: {s} of 3 stars", { n: i + 1, s: s || 0 })).join(", "))}">${paths}${nodes}</svg>`;
  }

  function render(el, opts) {
    const { catalog, progress = {}, log = [], link = false } = opts;
    const code = Object.keys(catalog.countries)[0];
    const c = catalog.countries[code];
    const L = catalog.levels || 5;
    const games = catalog.games;
    const recs = Object.fromEntries(games.map((g) => [g.id, gameRecord(progress, g.id)]));
    const lv = (id) => (recs[id] ? recs[id].s.filter(Boolean).length : 0);
    const levelsDone = games.reduce((a, g) => a + lv(g.id), 0);
    const totalLevels = games.length * L;
    const stars = games.reduce((a, g) => a + (recs[g.id] ? sum(recs[g.id].s) + sum(recs[g.id].b) : 0), 0);
    const finished = games.filter((g) => lv(g.id) === L).length;
    const right = games.reduce((a, g) => a + (recs[g.id] ? recs[g.id].right : 0), 0);
    const asked = games.reduce((a, g) => a + (recs[g.id] ? recs[g.id].asked : 0), 0);
    const tries = games.reduce((a, g) => a + (recs[g.id] ? recs[g.id].tries : 0), 0);
    const quizzes = games.reduce((a, g) => a + (recs[g.id] ? quizCount(recs[g.id].q) : 0), 0);
    const last = Math.max(0, ...games.map((g) => (recs[g.id] ? recs[g.id].last || 0 : 0)));
    const band = (b) => P(c.bands[b]);
    const subjName = (s, b) => (s === "maths" ? P(c.maths) : c.evs && b === 0 ? P("EVS · " + SUBJ_NAME[s]) : P(SUBJ_NAME[s]));

    const bandStats = [0, 1, 2].map((b) => {
      const gs = games.filter((g) => g.band === b);
      return { done: gs.reduce((a, g) => a + lv(g.id), 0), total: gs.length * L };
    });
    const journey = [0, 1, 2].map((b) => `<div class="stop"><div class="ring" style="--p:${pct(bandStats[b].done, bandStats[b].total)}"><span>${pct(bandStats[b].done, bandStats[b].total)}%</span></div>
        <b>${esc(band(b))}</b><small>${esc(P(BAND_NAMES[b]))} · ${esc(P("{a}/{b} levels", { a: bandStats[b].done, b: bandStats[b].total }))}</small></div>`).join("");

    const regions = [0, 1, 2].map((b) => {
      const isles = SUBJECTS.flatMap((s) => games.filter((g) => g.band === b && g.subject === s)).map((g) => {
        const r = recs[g.id], st = r ? r.s : [0, 0, 0, 0, 0], done = st.filter(Boolean).length;
        const tag = link ? "a" : "div", href = link ? ` href="/games/${g.id}.html"` : "";
        const qd = r ? quizCount(r.q) : 0;
        const extra = (r && sum(r.b) ? " · 🎁 " + P("{n}★ bonus", { n: sum(r.b) }) : "") + (qd ? " · " + P("Quizzes cleared: {n}", { n: qd }) : "");
        const status = done === L ? `<span class="badge">🏆 ${esc(P("Finished"))}</span>` : done ? esc(P("Level {a} of {b}", { a: done, b: L })) : esc(P(link ? "Not started · Play ▶" : "Not started"));
        return `<${tag} class="isle ${g.subject}"${href}>
          <div class="isle-top"><span class="isle-ico" aria-hidden="true">${g.icon}</span><span class="isle-name"><b>${esc(gTitle(g))}</b><small>${esc(subjName(g.subject, b))} · ${esc(gTopic(g))}</small></span></div>
          ${trail(st, r && r.q)}
          <div class="isle-foot"><span>${status}${esc(extra)}</span><span>${r ? `${sum(st)}★ · ${esc(ago(r.last))}` : ""}</span></div>
        </${tag}>`;
      }).join("");
      return `<section class="region"><div class="region-head"><h3>${esc(band(b))} · ${esc(P(BAND_NAMES[b]))}</h3><span class="muted">${esc(P("{a} of {b} levels done", { a: bandStats[b].done, b: bandStats[b].total }))}</span></div><div class="region-grid">${isles}</div></section>`;
    }).join("");

    const subjects = SUBJECTS.map((s) => {
      const gs = games.filter((g) => g.subject === s);
      const done = gs.reduce((a, g) => a + lv(g.id), 0), tot = gs.length * L;
      return `<div class="subj"><span>${esc(s === "maths" ? P(c.maths) : P(SUBJ_NAME[s]))}</span><span class="bar"><i style="width:${pct(done, tot)}%;background:var(--${s})"></i></span><span>${pct(done, tot)}%</span></div>`;
    }).join("");

    const title = (id) => { const g = games.find((x) => x.id === id); return g ? g.icon + " " + esc(gTitle(g)) : /^q-/.test(id) ? "📝 " + esc((opts.quizNames || {})[id] || P("Quiz")) : esc(id); };
    const feed = log.length ? `<ul class="feed">${log.slice(0, 25).map((e) => `<li><span>${title(e.g)} · ${esc(e.x ? P("Bonus {n}", { n: e.l + 1 }) : P("Level {n}", { n: e.l + 1 }))}${e.qz != null ? " · " + esc(P("Quiz {n}", { n: e.qz + 1 })) : ""}</span>
        <span>${esc(P("{a}/{b} right", { a: e.sc, b: e.of }))}</span><span class="st">${e.st ? "★".repeat(e.st) : "🌱 " + esc(P("try again"))}</span><span class="when">${esc(ago(e.t))}</span></li>`).join("")}</ul>` : `<p class="empty">${esc(P("No levels played yet."))}</p>`;

    el.innerHTML = `
      <div class="kpis">
        <div class="kpi"><b>${stars}★</b><span>${esc(P("Stars earned"))}</span></div>
        <div class="kpi"><b>${levelsDone}<small style="font-size:1rem;color:var(--muted)"> / ${totalLevels}</small></b><span>${esc(P("Levels completed"))}</span><span class="bar"><i style="width:${pct(levelsDone, totalLevels)}%"></i></span></div>
        <div class="kpi"><b>${finished}</b><span>${esc(P("Games finished (all 5 levels)"))}</span></div>
        <div class="kpi"><b>${asked ? pct(right, asked) + "%" : "–"}</b><span>${esc(P("Right answers · {a} of {b}", { a: right, b: asked }))}</span></div>
        ${quizzes ? `<div class="kpi"><b>${quizzes}</b><span>${esc(P("Quest quizzes cleared"))}</span></div>` : ""}
        <div class="kpi"><b>${tries}</b><span>${esc(P("Level attempts · last {t}", { t: ago(last) }))}</span></div>
      </div>
      <div class="card"><h2>${esc(P("Learning journey"))}</h2><div class="journey">${journey}</div><div class="subjects">${subjects}</div></div>
      <div class="map">${regions}</div>
      <div class="legend" aria-hidden="true"><span><i class="l0"></i>${esc(P("Not yet"))}</span><span><i class="l1"></i>${esc(P("1 star"))}</span><span><i class="l2"></i>${esc(P("2 stars"))}</span><span><i class="l3"></i>${esc(P("3 stars (perfect)"))}</span></div>
      <div class="card"><h2>${esc(P("Recent levels"))}</h2>${feed}</div>`;
  }

  window.ProgressMap = { render, ago };
})();
