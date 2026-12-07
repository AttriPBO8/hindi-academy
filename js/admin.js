/* ADMIN REPORT CARD — turns the empathy-test log into three lists:
 *   1. Behaviours to encourage   2. What works well   3. Fix or remove
 * plus an English vs Hindi comparison and the A/B feedback-design test. This site is India only.
 * Data comes from this device's log plus any exported files you import. Nothing is uploaded.
 * The rules (thresholds) are in RULES below so you can tune them. */
(function () {
  const RULES = {
    minVotes: 3,        // likes + dislikes needed before we judge an item on likes
    minAnswers: 6,      // answers needed before we judge a question on accuracy
    minStarts: 5,       // level starts needed before we judge quitting
    worksLike: 0.75,    // like share at or above this = works well
    fixLike: 0.5,       // like share at or below this = needs fixing
    removeLike: 0.25,   // like share at or below this (with 5+ votes) = consider removing
    tooHard: 0.35,      // share right below this = too hard
    tooEasy: 0.97,      // share right above this (with 10+ answers) and "Too easy" votes = too easy
    quitHigh: 0.35,     // share of level starts abandoned
    clipLow: 0.4        // share of story plays watched to the end
  };
  const SUGGEST = {
    "Too hard": "Add a worked hint or picture, or move it to a later level.",
    "Too easy": "Use bigger numbers or a two-step version, or move it earlier.",
    "Confusing": "Reword in fewer words and check the picture matches the question.",
    "Boring": "Add a story hook, a character or a more surprising picture.",
    "Too long": "Cut the clip to under 30 seconds and show the action sooner."
  };
  /* India only. Players choose English or Hindi, so the report splits by language.
   * Events saved before the language was recorded show as "Not recorded". */
  const LANG_NAMES = { en: "English", hi: "Hindi (हिंदी)" };
  const langOf = (e) => (e.lg === "hi" || e.lg === "en" ? e.lg : "none");
  const GAME = Object.fromEntries(window.GAMES.map((g) => [g.id, g]));
  const LEVELS = Academy.LEVELS;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  const pct = (x) => (x == null || isNaN(x) ? "–" : Math.round(x * 100) + "%");
  const $ = (s) => document.querySelector(s);

  let imported = [];      // events from imported files
  let demo = null;        // demo events (never saved)
  const filter = { lg: "all", x: "all" };

  function localEvents() { return Empathy.exportData().events; }
  function allEvents() {
    const src = demo ? demo : localEvents().concat(imported);
    const seen = new Set(), out = [];
    for (const e of src) { const k = e.d + ":" + e.n; if (!seen.has(k)) { seen.add(k); out.push(e); } }
    return out.sort((a, b) => a.t - b.t);
  }
  const levelLabel = (g, l) => (l >= LEVELS ? "Bonus: " + Empathy.BONUS[l - LEVELS].name : `Level ${+l + 1}: ${window.QUESTION_BANK[g][l].name}`);

  /* ---------- aggregate ---------- */
  function aggregate(evs) {
    const items = {}, lv = {}, beh = { failEnds: 0, retries: 0, starts: 0, ends: 0, votes: 0, downs: 0, reasons: 0, plays: 0, dones: 0, bonusStarts: 0, answers: 0, qVotes: 0 };
    const devDays = {}, devGames = {}, lastVote = {};
    const item = (id, meta) => (items[id] = items[id] || Object.assign({ id, up: 0, down: 0, reasons: {}, n: 0, right: 0, ms: 0, plays: 0, dones: 0, skips: 0 }, meta));
    const norm = (id) => String(id).replace(/:gen~.*$/, ":gen");
    for (const e0 of evs) {
      const e = e0.item ? Object.assign({}, e0, { item: norm(e0.item) }) : e0;
      (devDays[e.d] = devDays[e.d] || new Set()).add(new Date(e.t).toDateString());
      if (e.g) (devGames[e.d] = devGames[e.d] || new Set()).add(e.g);
      if (e.e === "vote") lastVote[e.d + "|" + e.item] = e;
      else if (e.e === "answer") {
        const [, g, l] = e.item.split(":");
        const it = item(e.item, { kind: "question", g, l: +l });
        it.n++; it.right += e.ok; it.ms += e.ms || 0; beh.answers++;
      } else if (e.e === "level_start") {
        const k = e.g + ":" + e.l, L = (lv[k] = lv[k] || { starts: 0, ends: 0, pass: 0, quits: 0, quitAt: [0, 0, 0, 0, 0] });
        L.starts++; beh.starts++; if (e.retry === 1) beh.retries++; if (e.l >= LEVELS) beh.bonusStarts++;
      } else if (e.e === "level_end") {
        const L = lv[e.g + ":" + e.l]; if (L) { L.ends++; L.pass += e.pass; }
        beh.ends++; if (!e.pass) beh.failEnds++;
      } else if (e.e === "level_quit") {
        const L = lv[e.g + ":" + e.l]; if (L) { L.quits++; L.quitAt[Math.min(e.at, 4)]++; }
      } else if (e.e.startsWith("video_")) {
        const it = item(e.item, { kind: "video", g: e.g, label: (GAME[e.g] || {}).title + " story clip" });
        if (e.e === "video_play") { it.plays++; beh.plays++; } else if (e.e === "video_done") { it.dones++; beh.dones++; } else it.skips++;
      }
    }
    for (const e of Object.values(lastVote)) {           // only the latest vote per device counts
      const it = item(e.item, { kind: e.k, g: e.g, l: e.l });
      if (e.label && (!it.label || (e.lg === "en" && it.lg !== "en"))) { it.label = e.label; it.lg = e.lg; }   // prefer English wording
      if (e.v === 1) it.up++; else { it.down++; beh.downs++; }
      if (e.r) { it.reasons[e.r] = (it.reasons[e.r] || 0) + 1; beh.reasons++; }
      beh.votes++; if (e.k === "question") beh.qVotes++;
    }
    for (const [k, L] of Object.entries(lv)) {          // attach level stats to level items
      const [g, l] = k.split(":");
      Object.assign(item("l:" + k, { kind: "level", g, l: +l }), L);
    }
    for (const it of Object.values(items)) {
      if (!it.label) it.label = it.kind === "game" ? (GAME[it.g] || {}).title : it.kind === "level" ? `${(GAME[it.g] || {}).title} · ${levelLabel(it.g, it.l)}` : it.id.endsWith(":gen") ? `${levelLabel(it.g, it.l)} (number questions)` : "(question)";
      if (it.kind === "game") { const ls = Object.entries(lv).filter(([k]) => k.startsWith(it.g + ":")).map(([, L]) => L);
        it.starts = ls.reduce((a, L) => a + L.starts, 0); it.quits = ls.reduce((a, L) => a + L.quits, 0); }
    }
    const devices = Object.keys(devDays);
    beh.devices = devices.length;
    beh.returners = devices.filter((d) => devDays[d].size > 1).length;
    beh.explorers = devices.filter((d) => devGames[d] && devGames[d].size > 1).length;
    return { items: Object.values(items), beh };
  }

  /* ---------- judge each item ---------- */
  function judge(it) {
    const votes = it.up + it.down, like = votes ? it.up / votes : null, flags = [];
    const topReason = Object.entries(it.reasons).filter(([r]) => !["Fun", "I learned something", "Nice pictures"].includes(r)).sort((a, b) => b[1] - a[1])[0];
    const goodReason = Object.entries(it.reasons).filter(([r]) => ["Fun", "I learned something", "Nice pictures"].includes(r)).sort((a, b) => b[1] - a[1])[0];
    if (votes >= RULES.minVotes && like <= RULES.fixLike) flags.push(`Only ${pct(like)} liked it (${it.up} 👍, ${it.down} 👎)`);
    if (it.kind === "question" && it.n >= RULES.minAnswers) {
      const acc = it.right / it.n;
      if (acc < RULES.tooHard) flags.push(`Too hard: only ${pct(acc)} got it right`);
      if (acc > RULES.tooEasy && it.n >= 10 && (it.reasons["Too easy"] || 0) > 0) flags.push(`Too easy: ${pct(acc)} right and marked "Too easy"`);
    }
    if ((it.kind === "level" || it.kind === "game") && it.starts >= RULES.minStarts && it.quits / it.starts >= RULES.quitHigh)
      flags.push(`${pct(it.quits / it.starts)} of players left part-way`);
    if (it.kind === "video" && it.plays >= RULES.minStarts && it.dones / it.plays < RULES.clipLow) flags.push(`Only ${pct(it.dones / it.plays)} watched to the end`);
    let bucket = "watch", action = "";
    if (flags.length) {
      bucket = votes >= 5 && like <= RULES.removeLike ? "remove" : "fix";
      const hint = topReason ? SUGGEST[topReason[0]] : flags[0].startsWith("Too hard") ? SUGGEST["Too hard"] : flags[0].includes("left part-way") ? "Find the question where most players stop and make it easier or clearer." : "";
      action = bucket === "remove" ? "Replace it with a new item, or rebuild it from scratch. " + (hint || "") : hint;
    } else if (votes >= RULES.minVotes && like >= RULES.worksLike) {
      bucket = "works";
      action = goodReason ? `Players say "${goodReason[0]}". Reuse this pattern in other games.` : "Reuse this pattern in other games.";
    } else if (votes < RULES.minVotes) action = `Needs ${RULES.minVotes - votes} more vote${RULES.minVotes - votes === 1 ? "" : "s"}.`;
    return Object.assign(it, { votes, like, flags, bucket, action, topReason: topReason && topReason[0] });
  }

  /* ---------- behaviours to encourage ---------- */
  function behaviours(b) {
    const r = (n, d) => (d ? n / d : null);
    const levelsPlayed = b.starts;
    const list = [
      { name: "Trying again after a miss", v: r(b.retries, b.failEnds), target: 0.6, why: "Shows a growth mindset. Keep the 'new questions every try' message and the gentle wrong-answer animations.", n: b.failEnds },
      { name: "Finishing the levels they start", v: r(b.ends, b.starts), target: 0.8, why: "Short 3-question levels work. If this drops, look at the Fix list for levels where players leave.", n: b.starts },
      { name: "Giving feedback", v: r(b.votes, levelsPlayed), target: 1, fmt: (x) => x.toFixed(1) + " per level", why: "Feedback-earned bonus levels drive this. Keep likes and dislikes worth the same.", n: levelsPlayed },
      { name: "Saying honestly when something is not for them", v: r(b.downs, b.votes), range: [0.1, 0.6], why: "A healthy share of 👎 means kids trust it is safe to be honest. Near 0% suggests they are only tapping 👍 for rewards.", n: b.votes },
      { name: "Saying why (tapping a reason)", v: r(b.reasons, b.votes), target: 0.35, why: "Reasons turn a 👎 into a fix. Keep the chips optional and short.", n: b.votes },
      { name: "Watching the story clip to the end", v: r(b.dones, b.plays), target: 0.6, why: "Stories give the questions meaning. Short clips keep attention.", n: b.plays },
      { name: "Playing bonus levels", v: r(b.bonusStarts, levelsPlayed), target: 0.1, why: "Shows the feedback reward is valued. Mention bonus levels on the level map.", n: levelsPlayed },
      { name: "Trying more than one game", v: r(b.explorers, b.devices), target: 0.5, why: "Curiosity across subjects is the best sign for enrolling in the full academy.", n: b.devices },
      { name: "Coming back on another day", v: r(b.returners, b.devices), target: 0.3, why: "Return visits are the strongest signal of real interest. Saved stars and earned badges support it.", n: b.devices }
    ];
    return list.map((x) => {
      let grade = "–";
      if (x.v != null && x.n >= 5) {
        const score = x.range ? (x.v >= x.range[0] && x.v <= x.range[1] ? 1 : x.v < x.range[0] ? x.v / x.range[0] : x.range[1] / x.v) : x.v / x.target;
        grade = score >= 1 ? "A" : score >= 0.75 ? "B" : score >= 0.5 ? "C" : "D";
      }
      return Object.assign(x, { grade, shown: x.v == null ? "–" : x.fmt ? x.fmt(x.v) : pct(x.v) });
    });
  }

  /* ---------- render ---------- */
  function filtered(evs) { return evs.filter((e) => (filter.lg === "all" || langOf(e) === filter.lg) && (filter.x === "all" || e.x === filter.x)); }
  const kindIcon = { question: "❓", level: "🪜", game: "🎮", video: "🎬" };

  function itemCard(it) {
    const g = GAME[it.g] || {};
    const stats = [it.votes ? `${it.up} 👍 · ${it.down} 👎` : "no votes yet"];
    if (it.kind === "question" && it.n) stats.push(`${pct(it.right / it.n)} right of ${it.n}`, `${(it.ms / it.n / 1000).toFixed(1)}s to answer`);
    if ((it.kind === "level" || it.kind === "game") && it.starts) stats.push(`${it.starts} starts`, `${pct(it.quits / it.starts)} left early`);
    if (it.kind === "video" && it.plays) stats.push(`${it.plays} plays`, `${pct(it.dones / it.plays)} watched`);
    const reasons = Object.entries(it.reasons).sort((a, b) => b[1] - a[1]).map(([r, n]) => `<span class="tag">${esc(r)} ×${n}</span>`).join("");
    return `<article class="card ${it.bucket}">
      <p class="card-kind">${kindIcon[it.kind] || ""} ${esc(it.kind)} · ${esc(g.title || "")}${it.bucket === "remove" ? ' <span class="tag bad">Consider removing</span>' : ""}</p>
      <p class="card-label">${esc(it.label)}</p>
      <p class="card-stats">${stats.map(esc).join(" · ")}</p>
      ${it.flags.length ? `<ul class="card-flags">${it.flags.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>` : ""}
      ${reasons ? `<p class="card-reasons">${reasons}</p>` : ""}
      ${it.action ? `<p class="card-action"><strong>Do next:</strong> ${esc(it.action)}</p>` : ""}
    </article>`;
  }

  function compareRows(evs, key, keys, label) {
    return keys.map((k) => {
      const sub = evs.filter((e) => e[key] === k);
      const { items, beh } = aggregate(sub);
      const v = items.filter((i) => i.up + i.down);
      const up = v.reduce((a, i) => a + i.up, 0), all = v.reduce((a, i) => a + i.up + i.down, 0);
      const quits = sub.filter((e) => e.e === "level_quit").length;
      return { k, label: label(k), devices: beh.devices, levels: beh.starts, done: beh.starts ? beh.ends / beh.starts : null, quit: beh.starts ? quits / beh.starts : null,
               like: all ? up / all : null, fbLevel: beh.starts ? beh.votes / beh.starts : null, qfb: beh.answers ? beh.qVotes / beh.answers : null, retry: beh.failEnds ? beh.retries / beh.failEnds : null };
    });
  }
  const table = (rows, first) => `<div class="tbl-wrap"><table><thead><tr><th>${first}</th><th>Devices</th><th>Levels played</th><th>Finished</th><th>Left early</th><th>Liked</th><th>Votes per level</th><th>Questions voted on</th><th>Retry after miss</th></tr></thead><tbody>
    ${rows.map((r) => `<tr><th>${esc(r.label)}</th><td>${r.devices}</td><td>${r.levels}</td><td>${pct(r.done)}</td><td>${pct(r.quit)}</td><td>${pct(r.like)}</td><td>${r.fbLevel == null ? "–" : r.fbLevel.toFixed(1)}</td><td>${pct(r.qfb)}</td><td>${pct(r.retry)}</td></tr>`).join("")}
    </tbody></table></div>`;

  function abVerdict(rows) {
    const [a, b] = rows;
    if (!a || !b || a.levels < 20 || b.levels < 20) return "Not enough data yet. Aim for at least 20 levels played in each design (ideally 50+) before deciding.";
    const lines = [];
    const cmp = (name, x, y, better) => {
      if (x == null || y == null) return;
      const d = x - y; if (Math.abs(d) < 0.08) { lines.push(`${name}: about the same.`); return; }
      const win = (better === "high" ? d > 0 : d < 0) ? "A" : "B";
      lines.push(`${name}: design ${win} is better (${pct(x)} vs ${pct(y)}).`);
    };
    cmp("Questions voted on", a.qfb, b.qfb, "high");
    cmp("Finishing levels", a.done, b.done, "high");
    cmp("Leaving early", a.quit, b.quit, "low");
    cmp("Liking", a.like, b.like, "high");
    return lines.join(" ") + " If B keeps finishing rates higher with similar feedback, prefer B: it interrupts play less.";
  }

  function render() {
    const evs = allEvents(), sub = filtered(evs);
    const { items, beh } = aggregate(sub);
    items.forEach(judge);
    const by = (b) => items.filter((i) => i.bucket === b);
    const fixes = by("remove").concat(by("fix")).sort((x, y) => (y.bucket === "remove") - (x.bucket === "remove") || (x.like ?? 1) - (y.like ?? 1));
    const works = by("works").sort((x, y) => y.like - x.like || y.votes - x.votes);
    const watch = by("watch").sort((x, y) => y.votes - x.votes);
    const bh = behaviours(beh);
    const langs = Object.keys(LANG_NAMES).concat(evs.some((e) => langOf(e) === "none") ? ["none"] : []);
    const langName = (k) => LANG_NAMES[k] || "Not recorded";
    const devs = new Set(evs.map((e) => e.d)).size;

    $("#source").innerHTML = demo
      ? `<span class="tag bad">DEMO DATA</span> Made-up players so you can see how the report works. <button class="btn ghost" id="demo-off">Hide demo</button>`
      : `${evs.length} events from ${devs} device${devs === 1 ? "" : "s"} (this device${imported.length ? ` + ${imported.length} imported events` : ""}).`;
    const off = $("#demo-off"); if (off) off.onclick = () => { demo = null; render(); };

    $("#report").innerHTML = `
      <section class="kpis">
        <div><b>${beh.devices}</b><span>devices</span></div>
        <div><b>${beh.starts}</b><span>levels played</span></div>
        <div><b>${beh.votes}</b><span>votes</span></div>
        <div><b>${pct(beh.votes ? (beh.votes - beh.downs) / beh.votes : null)}</b><span>liked</span></div>
        <div><b>${pct(beh.starts ? beh.ends / beh.starts : null)}</b><span>levels finished</span></div>
      </section>
      <section class="rc">
        <h2><span class="rc-n">1</span> Behaviours to encourage</h2>
        <p class="muted">Graded against a target. A = keep doing what you are doing, D = needs a nudge.</p>
        <div class="beh">${bh.map((x) => `<article class="beh-row g-${x.grade}"><span class="grade">${x.grade}</span>
          <div><p class="beh-name">${esc(x.name)} <span class="beh-v">${x.shown}</span></p><p class="muted">${esc(x.why)}</p></div></article>`).join("")}</div>
      </section>
      <section class="rc">
        <h2><span class="rc-n">2</span> Designs and ideas that work <span class="count">${works.length}</span></h2>
        <p class="muted">Liked by at least ${pct(RULES.worksLike)} of voters, with no problem signals.</p>
        <div class="cards">${works.slice(0, 30).map(itemCard).join("") || '<p class="empty">Nothing has enough votes yet.</p>'}</div>
      </section>
      <section class="rc">
        <h2><span class="rc-n">3</span> Fix or remove <span class="count">${fixes.length}</span></h2>
        <p class="muted">Disliked, too hard, too easy, or where players leave. Worst first.</p>
        <div class="cards">${fixes.slice(0, 40).map(itemCard).join("") || '<p class="empty">No problems found yet.</p>'}</div>
      </section>
      <details class="rc"><summary><h2>Watching: not enough data yet <span class="count">${watch.length}</span></h2></summary>
        <div class="cards">${watch.slice(0, 60).map(itemCard).join("")}</div></details>
      <section class="rc">
        <h2>English vs Hindi</h2>
        <p class="muted">How players who chose English compare with players who chose Hindi.</p>
        ${table(compareRows((filter.x === "all" ? evs : evs.filter((e) => e.x === filter.x)).map((e) => Object.assign({}, e, { lg: langOf(e) })), "lg", langs, langName), "Language")}
      </section>
      <section class="rc">
        <h2>A/B test: when to ask for feedback</h2>
        <p class="muted"><b>Design A</b> shows 👍 👎 under every question. <b>Design B</b> shows one short review at the end of each level. Each device is put in one design at random (set in js/empathy.js).</p>
        ${(() => { const rows = compareRows(filter.lg === "all" ? evs : evs.filter((e) => langOf(e) === filter.lg), "x", ["A", "B"], (k) => "Design " + k); return table(rows, "Design") + `<p class="verdict">${esc(abVerdict(rows))}</p>`; })()}
      </section>`;
    window._lastItems = items;
  }

  /* ---------- demo data (in memory only, never saved) ---------- */
  function makeDemo() {
    const out = [], now = Date.now(), rnd = Math.random;
    const bad = (id) => parseInt(Empathy.hash(id), 36) % 7 === 0;   // some items are "designed" to be disliked
    const hard = (id) => parseInt(Empathy.hash(id + "h"), 36) % 9 === 0;
    for (let p = 0; p < 160; p++) {
      const d = "demo-" + p, c = "in", lg = p % 3 ? "en" : "hi", x = p % 2 ? "A" : "B";
      let n = 0, t = now - (14 - (p % 14)) * 864e5;
      const s = "s-" + p;
      const push = (e, data) => out.push(Object.assign({ t: (t += 4000 + rnd() * 9000), n: ++n, d, s, c, lg, x, e }, data));
      const vote = (item, k, g, l, label, pLike, reasonsDown) => {
        const v = rnd() < pLike ? 1 : -1;
        const r = rnd() < 0.4 ? (v === 1 ? ["Fun", "I learned something", "Nice pictures"][Math.floor(rnd() * 3)] : reasonsDown[Math.floor(rnd() * reasonsDown.length)]) : null;
        push("vote", { item, k, g, l, label, v, r });
      };
      const days = rnd() < 0.35 ? 2 : 1;
      for (let day = 0; day < days; day++) {
        if (day) t += 864e5;
        push("hub_view");
        const games = window.GAMES.filter(() => rnd() < 0.18).slice(0, 4);
        if (!games.length) games.push(window.GAMES[p % 18]);
        for (const g of games) {
          push("game_open", { g: g.id });
          if (rnd() < 0.5) { const it = "v:" + g.id; push("video_play", { item: it, g: g.id }); push(rnd() < (bad(it) ? 0.25 : 0.75) ? "video_done" : "video_skip", { item: it, g: g.id });
            if (rnd() < 0.4) vote(it, "video", g.id, null, g.title + " story clip", bad(it) ? 0.2 : 0.8, ["Too long", "Boring", "Confusing"]); }
          for (let l = 0; l < LEVELS; l++) {
            let passed = false, tries = 0;
            while (!passed && tries < 3) {
              push("level_start", { g: g.id, l, retry: tries ? 1 : 0 });
              const qs = Academy._drawLevel(g.id, l, c);
              let score = 0, quit = false;
              for (let i = 0; i < qs.length; i++) {
                const q = qs[i], item = `q:${g.id}:${l}:${q.key}`, label = q.key === "gen" ? `${levelLabel(g.id, l)} (number questions)` : q.q;
                if (rnd() < (bad(item) ? 0.12 : 0.03)) { push("level_quit", { g: g.id, l, at: i, how: "left" }); quit = true; break; }
                const ok = rnd() < (hard(item) ? 0.25 : 0.82 - l * 0.05) ? 1 : 0; score += ok;
                push("answer", { g: g.id, l, item, ok, ms: 3000 + rnd() * 9000 });
                if (rnd() < (x === "A" ? 0.45 : 0.3)) vote(item, "question", g.id, l, label, bad(item) ? 0.2 : hard(item) ? 0.45 : 0.85, hard(item) ? ["Too hard", "Confusing"] : ["Boring", "Too easy", "Confusing"]);
              }
              if (quit) { tries = 9; break; }
              passed = score >= 2;
              push("level_end", { g: g.id, l, score, of: 3, pass: passed ? 1 : 0, stars: passed ? score === 3 ? 3 : 2 : 0 });
              if (rnd() < 0.5) { const it = `l:${g.id}:${l}`; vote(it, "level", g.id, l, `${g.title} · ${levelLabel(g.id, l)}`, bad(it) ? 0.25 : 0.8, ["Too hard", "Boring", "Confusing"]); }
              tries++;
              if (!passed && rnd() > 0.7 - l * 0.05) tries = 9;
            }
            if (!passed || rnd() < 0.25) break;
            if (l === LEVELS - 1) push("game_finish", { g: g.id });
          }
          if (rnd() < 0.3) push("level_start", { g: g.id, l: LEVELS, retry: 0 });
          if (rnd() < 0.35) { const it = "g:" + g.id; vote(it, "game", g.id, null, g.title, bad(it) ? 0.3 : 0.85, ["Too hard", "Boring", "Confusing"]); }
        }
      }
    }
    return out;
  }

  /* ---------- controls ---------- */
  function download(name, text, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function csv() {
    const rows = [["bucket", "kind", "game", "level", "item", "likes", "dislikes", "like_share", "answers", "right_share", "starts", "left_early", "plays", "watched", "top_reason", "flags", "do_next"]];
    for (const it of window._lastItems || []) rows.push([it.bucket, it.kind, it.g, it.l == null ? "" : it.l + 1, it.label, it.up, it.down, it.like == null ? "" : it.like.toFixed(2),
      it.n, it.n ? (it.right / it.n).toFixed(2) : "", it.starts || "", it.quits || "", it.plays || "", it.dones || "", it.topReason || "", it.flags.join("; "), it.action]);
    return rows.map((r) => r.map((v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`).join(",")).join("\n");
  }

  function init() {
    const tabs = (id, opts, key) => {
      const el = $(id);
      el.innerHTML = opts.map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${filter[key] === v}">${l}</button>`).join("");
      el.onclick = (e) => { const b = e.target.closest("button"); if (!b) return; filter[key] = b.dataset.v; el.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); render(); };
    };
    tabs("#f-lang", [["all", "Both languages"]].concat(Object.entries(LANG_NAMES)), "lg");
    tabs("#f-variant", [["all", "Both designs"], ["A", "Design A"], ["B", "Design B"]], "x");
    $("#btn-demo").onclick = () => { demo = makeDemo(); render(); };
    $("#btn-export").onclick = () => { const d = Empathy.exportData(); d.events = d.events.concat(imported); download(`empathy-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(d), "application/json"); };
    $("#btn-csv").onclick = () => download(`report-card-${new Date().toISOString().slice(0, 10)}.csv`, csv(), "text/csv");
    $("#file").onchange = async (e) => {
      let added = 0, bad = 0;
      for (const f of e.target.files) {
        try { const j = JSON.parse(await f.text()); if (j.format !== "gfa-empathy-v1" || !Array.isArray(j.events)) throw 0; imported = imported.concat(j.events); added += j.events.length; } catch (err) { bad++; }
      }
      $("#import-msg").textContent = `Imported ${added} events.${bad ? ` ${bad} file(s) were not empathy exports and were skipped.` : ""}`;
      demo = null; render(); e.target.value = "";
    };
    $("#btn-clear").onclick = () => { if (confirm("Delete this device's test log? Stars and bonus levels are kept. Export first if you need it.")) { Empathy.clearData(); imported = []; render(); } };
    render();
  }
  window.AdminReport = { init, RULES };
})();
