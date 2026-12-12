/* ADMIN PORTAL (/admin): every user, their progress, their own progress map, and account actions.
 * Only admins can load it: the server checks on every request. */
(function () {
  const $ = (s) => document.querySelector(s);
  const { P, apply, setLang, lang } = window.PortalI18N;
  apply();
  document.querySelectorAll("[data-lang]").forEach((b) => { b.setAttribute("aria-pressed", String(b.dataset.lang === lang)); b.addEventListener("click", () => setLang(b.dataset.lang)); });
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const get = (u) => fetch(u, { credentials: "same-origin" }).then(async (r) => { const d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(P(d.error || "Could not load.")), { status: r.status }); return d; });
  const send = (u, b) => fetch(u, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) })
    .then(async (r) => { const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(P(d.error || "That did not work.")); return d; });
  const ago = (t) => ProgressMap.ago(t);
  const date = (t) => (t ? new Date(t).toLocaleDateString(lang === "hi" ? "hi-IN" : undefined) : "");
  const WEEK = 7 * 864e5;

  let catalog = null, users = [], sort = { key: "last", dir: -1 }, filter = "all", selected = null;
  const totalLevels = () => (catalog ? catalog.games.length * catalog.levels : 90);

  function load() {
    $("#err").textContent = "";
    return Promise.all([catalog ? Promise.resolve(catalog) : get("/api/catalog"), get("/api/admin/users")]).then(([c, d]) => {
      catalog = c; users = d.users;
      $("#store-note").textContent = P(d.store === "upstash" ? "Accounts are saved in Upstash Redis."
        : "⚠️ Accounts are saved in a file on the server. On Render's free plan this file is wiped on every restart: set up Upstash (see the README).");
      const warn = $("#store-warn");
      if (warn) {
        warn.hidden = d.store === "upstash";
        warn.textContent = P("⚠️ Learner history is NOT being saved permanently. Upstash is not connected, so every account and star is wiped each time Render restarts or goes to sleep. Add UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN in Render, under Environment.");
      }
      drawKpis(); drawRows();
    }).catch((e) => {
      if (e.status === 401) location.href = "/login?next=/admin";
      $("#err").textContent = e.message;
    });
  }

  function drawKpis() {
    const now = Date.now();
    const active = users.filter((u) => now - (u.summary.last || u.lastSeen || 0) < WEEK).length;
    const levels = users.reduce((a, u) => a + u.summary.levels, 0);
    const right = users.reduce((a, u) => a + u.summary.right, 0), asked = users.reduce((a, u) => a + u.summary.asked, 0);
    $("#kpis").innerHTML = `
      <div class="kpi"><b>${users.length}</b><span>${P("Accounts")}</span></div>
      <div class="kpi"><b>${active}</b><span>${P("Active in the last 7 days")}</span></div>
      <div class="kpi"><b>${users.filter((u) => u.summary.levels).length}</b><span>${P("Have completed a level")}</span></div>
      <div class="kpi"><b>${levels}</b><span>${P("Levels completed in total")}</span></div>
      <div class="kpi"><b>${asked ? Math.round((right / asked) * 100) + "%" : "–"}</b><span>${P("Right answers overall")}</span></div>`;
  }

  const val = (u, k) => ({ name: (u.name || "").toLowerCase(), email: u.email, last: u.summary.last || u.lastSeen || 0, levels: u.summary.levels, stars: u.summary.stars,
    acc: u.summary.asked ? u.summary.right / u.summary.asked : -1, created: u.created || 0 }[k]);
  function visible() {
    const q = $("#search").value.trim().toLowerCase(), now = Date.now();
    return users.filter((u) => (!q || (u.name || "").toLowerCase().includes(q) || u.email.includes(q)) &&
      (filter === "all" || (filter === "admin" && u.admin) || (filter === "off" && u.disabled) || (filter === "active" && now - (u.summary.last || u.lastSeen || 0) < WEEK)))
      .sort((a, b) => { const x = val(a, sort.key), y = val(b, sort.key); return (x > y ? 1 : x < y ? -1 : 0) * sort.dir; });
  }
  function drawRows() {
    const list = visible(), T = totalLevels();
    $("#rows").innerHTML = list.length ? list.map((u) => {
      const s = u.summary, p = Math.round((s.levels / T) * 100);
      return `<tr data-id="${u.id}" tabindex="0" aria-selected="${u.id === selected}">
        <td><b>${esc(u.name)}</b> ${u.admin ? `<span class="tag admin">${P("Admin")}</span>` : ""} ${u.disabled ? `<span class="tag off">${P("Off")}</span>` : ""}</td>
        <td>${esc(u.email)}</td>
        <td>${u.provider.includes("google") ? '<span class="tag g">Google</span> ' : ""}${u.provider.includes("email") ? `<span class="tag">${P("Email")}</span>` : ""}</td>
        <td>${ago(s.last || u.lastSeen)}</td>
        <td><span class="mini"><i style="width:${p}%"></i></span>${s.levels}/${T}</td>
        <td class="num">${s.stars}★</td>
        <td class="num">${s.asked ? Math.round((s.right / s.asked) * 100) + "%" : "–"}</td>
        <td>${date(u.created)}</td></tr>`;
    }).join("") : `<tr><td colspan="8" class="empty">${P(users.length ? "Nobody matches." : "Nobody has signed in yet.")}</td></tr>`;
  }

  async function openUser(id) {
    selected = id; drawRows();
    const box = $("#detail");
    box.hidden = false; box.innerHTML = `<p class="empty">${P("Loading…")}</p>`;
    box.scrollIntoView({ behavior: "smooth", block: "start" });
    try {
      const d = await get("/api/admin/user/" + id);
      const u = d.user, s = d.summary;
      box.innerHTML = `
        <div class="who-head"><h2>${esc(u.name)}</h2><span class="muted">${esc(u.email)}</span>
          ${u.admin ? `<span class="tag admin">${P("Admin")}</span>` : `<span class="tag">${P("Student")}</span>`} ${u.disabled ? `<span class="tag off">${P("Switched off")}</span>` : ""}
          <span class="spacer"></span><button class="btn small ghost" type="button" data-close>✕ ${P("Close")}</button></div>
        <p class="note">${esc(P("Joined {d} · last signed in {t} · signs in with {p} · {g} games started", { d: date(u.created), t: ago(u.lastSeen), p: u.provider.replace("+", " + ").replace("email", P("Email")), g: s.games }))}</p>
        <div class="row" data-actions>
          ${u.admin ? `<button class="btn small" data-act="remove-admin">${P("Remove admin")}</button>` : `<button class="btn small" data-act="make-admin">${P("Make admin")}</button>`}
          ${u.disabled ? `<button class="btn small" data-act="enable">${P("Switch account back on")}</button>` : `<button class="btn small" data-act="disable">${P("Switch account off")}</button>`}
          <button class="btn small" data-act="sign-out">${P("Sign out everywhere")}</button>
          <button class="btn small" data-act="reset-password">${P("Reset password")}</button>
          <button class="btn small danger" data-act="delete">${P("Delete account and progress")}</button>
        </div>
        <p class="msg ok" data-ok role="status"></p><p class="msg err" data-err role="alert"></p>
        <div data-map></div>`;
      ProgressMap.render(box.querySelector("[data-map]"), { catalog, progress: d.progress, log: d.log, link: false });
      box.querySelector("[data-close]").addEventListener("click", () => { box.hidden = true; selected = null; drawRows(); });
      box.querySelector("[data-actions]").addEventListener("click", (e) => { const b = e.target.closest("[data-act]"); if (b) act(u, b.dataset.act, box); });
    } catch (e) { box.innerHTML = `<p class="msg err">${esc(e.message)}</p>`; }
  }

  const CONFIRM = {
    "delete": (u) => P("Delete {name}'s account and all of their progress? This cannot be undone.", { name: u.name }),
    "disable": (u) => P("Switch off {name}'s account? They will be signed out and cannot sign in until you switch it back on.", { name: u.name }),
    "reset-password": (u) => P("Make a new temporary password for {name}? Their old password stops working.", { name: u.name })
  };
  async function act(u, action, box) {
    const ok = box.querySelector("[data-ok]"), err = box.querySelector("[data-err]");
    ok.textContent = ""; err.textContent = "";
    if (CONFIRM[action] && !window.confirm(CONFIRM[action](u))) return;
    try {
      const d = await send("/api/admin/user/" + u.id, { action });
      if (d.deleted) { box.hidden = true; selected = null; await load(); return; }
      await load();
      await openUser(u.id);
      if (d.tempPassword) {
        box.querySelector("[data-ok]").innerHTML = `${esc(P("Temporary password for {email}:", { email: u.email }))} <span class="temp">${esc(d.tempPassword)}</span><br>${esc(P("Give it to them privately. They will be asked to choose their own after signing in. It is not shown again."))}`;
      } else box.querySelector("[data-ok]").textContent = P("Done.");
    } catch (e) { err.textContent = e.message; }
  }

  function csv() {
    const T = totalLevels();
    const head = ["Name", "Email", "Sign-in", "Admin", "Switched off", "Joined", "Last active", "Games started", "Games finished", "Levels done", "Levels total", "Stars", "Right answers", "Questions answered", "Level attempts", "Quest quizzes cleared"];
    const rows = visible().map((u) => { const s = u.summary; return [u.name, u.email, u.provider, u.admin ? "yes" : "", u.disabled ? "yes" : "", u.created ? new Date(u.created).toISOString().slice(0, 10) : "", s.last || u.lastSeen ? new Date(s.last || u.lastSeen).toISOString() : "", s.games, s.finished, s.levels, T, s.stars, s.right, s.asked, s.tries, s.quizzes || 0]; });
    // Cells starting with = + - @ are prefixed so spreadsheets never run them as formulas.
    const cell = (v) => { v = String(v == null ? "" : v); if (/^[=+\-@]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
    const blob = new Blob([[head, ...rows].map((r) => r.map(cell).join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "learner-progress-" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a); a.click(); a.remove();
  }

  $("#search").addEventListener("input", drawRows);
  $("#filter").addEventListener("click", (e) => {
    const b = e.target.closest("[data-f]"); if (!b) return;
    filter = b.dataset.f; document.querySelectorAll("#filter .pill").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); drawRows();
  });
  document.querySelector("table.users thead").addEventListener("click", (e) => {
    const b = e.target.closest("[data-sort]"); if (!b) return;
    sort = { key: b.dataset.sort, dir: sort.key === b.dataset.sort ? -sort.dir : (b.dataset.sort === "name" || b.dataset.sort === "email" ? 1 : -1) }; drawRows();
  });
  $("#rows").addEventListener("click", (e) => { const tr = e.target.closest("tr[data-id]"); if (tr) openUser(tr.dataset.id); });
  $("#rows").addEventListener("keydown", (e) => { const tr = e.target.closest("tr[data-id]"); if (tr && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openUser(tr.dataset.id); } });
  $("#csv").addEventListener("click", csv);
  $("#reload").addEventListener("click", load);
  load();
})();
