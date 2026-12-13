/* Player for quizzes an admin uploaded (/quiz/<id>). Each quiz has up to 5 levels. One try asks up to 10 of the
 * level's questions in a random order with the choices shuffled. 60% or more clears the level (1 to 3 stars).
 * Results are saved to the account like the games' levels, under the game "q-<id>". */
(function () {
  const { P, apply, setLang, lang } = window.PortalI18N;
  apply();
  document.querySelectorAll("[data-lang]").forEach((b) => { b.setAttribute("aria-pressed", String(b.dataset.lang === lang)); b.addEventListener("click", () => setLang(b.dataset.lang)); });
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const hi = lang === "hi";
  const id = location.pathname.split("/").filter(Boolean)[1];
  let Q, prog, cfg;

  fetch("/api/quiz/" + encodeURIComponent(id), { credentials: "same-origin" }).then(async (r) => {
    if (r.status === 401) { location.href = "/login?next=" + encodeURIComponent(location.pathname); return; }
    const d = await r.json();
    if (!r.ok) throw new Error(d.error);
    Q = d.quiz; prog = d.progress || { s: [0, 0, 0, 0, 0] }; cfg = d;
    const title = hi && Q.title_hi ? Q.title_hi : Q.title;
    document.title = title;
    $("#q-title").textContent = title;
    const subj = { maths: "Maths", science: "Science", geography: "Geography" }[Q.subject] || "Quiz";
    const band = ["1–4", "5–8", "9–12"][Q.band];
    $("#q-subject").textContent = [P(subj), band ? P("Classes {b}", { b: band }) : ""].filter(Boolean).join(" · ");
    $("#q-lede").textContent = P("Clear every level to finish this quiz. You need {pct}% right to clear a level.", { pct: Math.round(d.pass * 100) });
    showLevels();
  }).catch((e) => { $("#q-title").textContent = P(e.message || "Quiz not found."); });

  const stars = (n) => "★".repeat(n) + "☆".repeat(3 - n);
  function showLevels() {
    $("#play").hidden = true;
    const box = $("#levels"); box.hidden = false;
    box.innerHTML = `<h2>${esc(P("Levels"))}</h2><ol class="qlevels">${Q.levels.map((L, i) => {
      const s = prog.s[i] || 0, open = i === 0 || (prog.s[i - 1] || 0) > 0;
      const name = (hi && L.name_hi) || L.name || P("Level {n}", { n: i + 1 });
      return `<li><button type="button" class="qlevel${s ? " done" : ""}" data-l="${i}" ${open ? "" : "disabled"}>
        <span class="n">${i + 1}</span><span class="t">${esc(name)}<small>${esc(P("{n} questions", { n: Math.min(L.questions.length, cfg.perAttempt) }))}</small></span>
        <span class="st" aria-label="${esc(P("{n} of 3 stars", { n: s }))}">${open ? stars(s) : "🔒"}</span></button></li>`;
    }).join("")}</ol>`;
    box.querySelectorAll("[data-l]").forEach((b) => b.addEventListener("click", () => play(+b.dataset.l)));
  }

  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function play(level) {
    const L = Q.levels[level];
    const qs = shuffle(L.questions).slice(0, cfg.perAttempt).map((x) => {
      const useHi = hi && x.q_hi && x.options_hi && x.options_hi.length === x.options.length;
      const opts = shuffle(x.options.map((o, i) => ({ text: useHi ? x.options_hi[i] : o, right: i === x.answer })));
      return { q: useHi ? x.q_hi : x.q, opts, explain: (useHi && x.explain_hi) || x.explain || "" };
    });
    let n = 0, score = 0;
    $("#levels").hidden = true;
    const box = $("#play"); box.hidden = false;
    const ask = () => {
      const x = qs[n];
      box.innerHTML = `<p class="qcount">${esc(P("Question {n} of {of}", { n: n + 1, of: qs.length }))} · ${esc(P("Score {s}", { s: score }))}</p>
        <div class="qbar"><span style="width:${(n / qs.length) * 100}%"></span></div>
        <h2 class="qtext">${esc(x.q)}</h2>
        <div class="qopts">${x.opts.map((o, i) => `<button type="button" class="qopt" data-i="${i}"><b>${"ABCDEF"[i]}</b> ${esc(o.text)}</button>`).join("")}</div>
        <p class="qfeedback" role="status"></p>`;
      box.querySelectorAll(".qopt").forEach((b) => b.addEventListener("click", () => {
        const pick = x.opts[+b.dataset.i];
        box.querySelectorAll(".qopt").forEach((o) => { o.disabled = true; if (x.opts[+o.dataset.i].right) o.classList.add("right"); });
        if (pick.right) score++; else b.classList.add("wrong");
        box.querySelector(".qfeedback").innerHTML = `${esc(P(pick.right ? "Correct!" : "Not quite."))} ${esc(x.explain)}
          <br><button type="button" class="btn primary small" id="next">${esc(P(n + 1 < qs.length ? "Next question" : "See my result"))}</button>`;
        const nx = $("#next"); nx.focus();
        nx.addEventListener("click", () => { n++; if (n < qs.length) ask(); else finish(); });
      }));
      box.querySelector(".qopt").focus();
    };
    const finish = () => {
      const pct = score / qs.length, passed = pct >= cfg.pass;
      const earned = !passed ? 0 : score === qs.length ? 3 : pct >= 0.8 ? 2 : 1;
      prog.s[level] = Math.max(prog.s[level] || 0, earned);
      const result = { country: cfg.country, game: "q-" + Q.id, level, score, of: qs.length, stars: earned };
      box.innerHTML = `<div class="qresult"><p class="big">${passed ? "🎉" : "💪"}</p>
        <h2>${esc(P(passed ? "Level cleared!" : "Almost! Try again to clear this level."))}</h2>
        <p class="stars">${stars(earned)}</p><p>${esc(P("You got {s} of {of} right.", { s: score, of: qs.length }))}</p>
        <p class="qcert" id="qcert"></p>
        <p class="row" style="justify-content:center">
          <button type="button" class="btn small" id="again">${esc(P("Play again"))}</button>
          ${passed && level + 1 < Q.levels.length ? `<button type="button" class="btn primary small" id="nextlvl">${esc(P("Next level"))}</button>` : ""}
          <button type="button" class="btn small" id="all">${esc(P("All levels"))}</button></p></div>`;
      $("#again").addEventListener("click", () => play(level));
      $("#all").addEventListener("click", showLevels);
      if ($("#nextlvl")) $("#nextlvl").addEventListener("click", () => play(level + 1));
      fetch("/api/progress", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(result) })
        .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
        .then((d) => {
          if (d.progress) prog = d.progress;
          const c = (d.certificates || [])[0];
          if (c) $("#qcert").innerHTML = `🎓 ${esc(P("You finished the quiz set “{t}” and earned a certificate!", { t: hi ? c.title_hi : c.title }))}
            <br><a class="btn primary small" href="/certificate/${esc(c.code)}">${esc(P("Open my certificate"))}</a>`;
        })
        .catch(() => { if (window.Account) window.Account.levelDone(result); });
    };
    ask();
  }
})();
