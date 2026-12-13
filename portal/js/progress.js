/* The player's own progress map page (/progress) and account settings. */
(function () {
  const $ = (s) => document.querySelector(s);
  const { P, apply, setLang, lang } = window.PortalI18N;
  apply();
  document.querySelectorAll("[data-lang]").forEach((b) => { b.setAttribute("aria-pressed", String(b.dataset.lang === lang)); b.addEventListener("click", () => setLang(b.dataset.lang)); });
  const get = (u) => fetch(u, { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : Promise.reject(r.status)));
  const send = (u, b) => fetch(u, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) })
    .then(async (r) => { const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || "That did not work."); return d; });

  const learning = get("/api/my/learning");
  Promise.all([get("/api/catalog"), get("/api/me"), get("/api/me/history"), learning.catch(() => null)]).then(([catalog, me, hist, ln]) => {
    showUser(me.user);
    // Names of uploaded quizzes for the recent levels list.
    const quizNames = {};
    for (const s of (ln && ln.sets) || []) for (const it of s.status.items) if (it.kind === "quiz") quizNames["q-" + it.id] = lang === "hi" ? it.title_hi || it.title : it.title;
    ProgressMap.render($("#map"), { catalog, progress: me.progress, log: hist.log, link: true, quizNames });
  }).catch((e) => {
    if (e === 401) location.href = "/login?next=/progress";
    else $("#map").innerHTML = `<p class="msg err">${P("Could not load your map. Please refresh the page.")}</p>`;
  });

  /* Quiz sets: the ones assigned to my groups first (with due dates), then the rest. Certificates below. */
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const hi = lang === "hi", tt = (x) => (hi ? x.title_hi || x.title : x.title);
  learning.then((d) => {
    if (!d.sets.length && !d.certificates.length) return;
    $("#sets").hidden = false;
    const chip = (s) => {
      if (s.status.complete) return `<span class="duechip ok">${esc(P("Finished"))}</span>`;
      if (!s.due) return s.assigned ? `<span class="duechip">${esc(P("Assigned to you"))}</span>` : "";
      const n = s.daysLeft;
      const txt = n < 0 ? P("Overdue since {d}", { d: s.due }) : n === 0 ? P("Due today") : n === 1 ? P("Due tomorrow") : P("Due in {n} days ({d})", { n, d: s.due });
      return `<span class="duechip${n < 0 ? " late" : n <= 3 ? " soon" : ""}">${esc(txt)}</span>`;
    };
    $("#sets-list").innerHTML = d.sets.map((s) => {
      const st = s.status, pct = st.levels ? Math.round((st.levelsDone / st.levels) * 100) : 0;
      return `<article class="qset${s.assigned ? " mine" : ""}">
        <header><h3>${esc(tt(s))}</h3>${chip(s)}</header>
        <p class="tiny">${esc(P("{done} of {total} quizzes finished", { done: st.done, total: st.total }))} · ${esc(P("{n} of {of} levels", { n: st.levelsDone, of: st.levels }))}</p>
        <div class="qbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="width:${pct}%"></span></div>
        <ul class="qitems">${st.items.map((it) => `<li class="qitem${it.done ? " done" : ""}"><a href="${esc(it.href)}">${esc(it.icon || "")} ${esc(tt(it))}</a>
          <span class="tiny">${it.done ? "✔" : esc(P("{n}/{of} levels", { n: it.levelsDone, of: it.levels }))}</span></li>`).join("")}</ul>
        ${s.cert ? `<a class="btn primary small certbtn" href="/certificate/${esc(s.cert)}">🎓 ${esc(P("Open my certificate"))}</a>` : ""}
      </article>`;
    }).join("") || `<p class="empty">${esc(P("No quiz sets yet."))}</p>`;
    if (d.certificates.length) {
      $("#certs-box").hidden = false;
      $("#certs-list").innerHTML = d.certificates.map((c) => `<article class="qset cert"><header><h3>🎓 ${esc(tt(c))}</h3></header>
        <p class="tiny">${esc(new Date(c.completed).toLocaleDateString(hi ? "hi-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric" }))} · ${esc(P("{stars} of {max} stars", { stars: c.stars, max: c.maxStars }))}</p>
        <a class="btn small certbtn" href="/certificate/${esc(c.code)}">${esc(P("Open my certificate"))}</a></article>`).join("");
    }
    if (location.hash === "#sets") $("#sets").scrollIntoView();
  }).catch(() => {});

  function showUser(u) {
    $("#hello").textContent = P("Hi {name}! Here is your learning map", { name: u.name || "" });
    $("#name-form").name.value = u.name || "";
    $("#cur-lab").hidden = !u.hasPassword || u.mustChange;
    $("#pw-note").textContent = P(u.mustChange ? "You signed in with a temporary password. Please choose your own now."
      : u.hasPassword ? "Change the password you use with your email." : "You sign in with Google. You can also add a password to sign in with your email.");
    $("#pw-btn").textContent = P(u.hasPassword ? "Change password" : "Add a password");
  }
  const msg = (ok, text) => { text = P(text); $("#acct-ok").textContent = ok ? text : ""; $("#acct-err").textContent = ok ? "" : text; };

  $("#name-form").addEventListener("submit", (e) => {
    e.preventDefault();
    send("/api/me", { name: e.target.name.value }).then((d) => { showUser(d.user); msg(true, "Name saved."); }).catch((x) => msg(false, x.message));
  });
  $("#pw-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    send("/api/me", { current: f.current.value, password: f.password.value }).then((d) => {
      f.reset(); showUser(d.user); msg(true, "Password saved. Other devices have been signed out.");
      if (window.__ACCOUNT__) window.__ACCOUNT__.user.mustChange = false;
      const w = document.querySelector(".acct-bar .warn"); if (w) w.remove();
    }).catch((x) => msg(false, x.message));
  });
})();
