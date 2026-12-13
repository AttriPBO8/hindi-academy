/* ADMIN PORTAL TABS: people and invites, groups, quizzes and quiz sets, assignments and reminders, certificates.
 * The first tab (learners and their progress maps) is admin-portal.js. The server checks admin rights on every call. */
(function () {
  const { P } = window.PortalI18N;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const get = (u) => fetch(u, { credentials: "same-origin" }).then(async (r) => { const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(P(d.error || "Could not load.")); return d; });
  const post = (u, b) => fetch(u, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) })
    .then(async (r) => { const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(P(d.error || "That did not work.")); return d; });
  const hi = () => window.PortalI18N.isHi();
  const T = (o) => (hi() ? o.title_hi || o.title : o.title);
  const day = (t) => (t ? new Date(t).toLocaleDateString(hi() ? "hi-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric" }) : "");
  const ago = (t) => window.ProgressMap.ago(t);
  const BANDS = ["Classes 1–4", "Classes 5–8", "Classes 9–12"];
  const fullName = (r) => [r.first, r.last].filter(Boolean).join(" ") || r.email;
  function flash(box, ok, text) { box.className = "msg " + (ok ? "ok" : "err"); box.textContent = text; if (ok) setTimeout(() => { if (box.textContent === text) box.textContent = ""; }, 6000); }
  const copy = (text, btn) => navigator.clipboard.writeText(text).then(() => { const o = btn.textContent; btn.textContent = P("Copied ✓"); setTimeout(() => (btn.textContent = o), 1500); }).catch(() => {});
  const mailto = (to, subject, body) => `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const MAIL_NOTE = () => P("Emails are not sent automatically yet. Each invite and reminder is listed below with a button that opens it in your own email app. To send them automatically, add a free Brevo key (see the README).");

  /* ---------- tabs ---------- */
  const tabs = $("#admin-tabs");
  const loaders = {};
  let current = null;
  function show(name) {
    if (!loaders[name] && name !== "learners") name = "learners";
    current = name;
    $$("#admin-tabs [data-tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === name)));
    $$("[data-panel]").forEach((el) => { el.hidden = el.dataset.panel !== name; });
    if (location.hash !== "#" + name) history.replaceState(null, "", "#" + name);
    if (loaders[name]) loaders[name]();
  }
  tabs.addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) show(b.dataset.tab); });
  window.addEventListener("hashchange", () => show(location.hash.slice(1)));

  /* shared data */
  let groupsCache = [], peopleCache = [], setsCache = [], quizCache = [], gamesCache = [];
  const loadGroups = () => get("/api/admin/groups").then((d) => (groupsCache = d.groups));
  const groupName = (id) => (groupsCache.find((g) => g.id === id) || {}).name || "?";
  const checks = (name, list, sel, label) => list.length ? list.map((x) => `<label class="chk"><input type="checkbox" name="${name}" value="${esc(x.id)}"${sel.includes(x.id) ? " checked" : ""}> ${label(x)}</label>`).join("") : `<span class="muted">${P("None yet.")}</span>`;
  const picked = (root, name) => $$(`input[name="${name}"]:checked`, root).map((x) => x.value);

  /* ================= PEOPLE AND INVITES ================= */
  const people = $('[data-panel="people"]');
  people.innerHTML = `
    <section class="card"><h2>${P("Who can sign in")}</h2>
      <p class="note" id="pp-rule"></p><p class="note" id="pp-mail"></p></section>
    <section class="card"><h2>${P("Add a person")}</h2>
      <form id="pp-add" class="grid3">
        <label class="lab">${P("First name")}<input class="field" name="first" maxlength="40" required></label>
        <label class="lab">${P("Last name")}<input class="field" name="last" maxlength="40"></label>
        <label class="lab">${P("Email")}<input class="field" name="email" type="email" maxlength="200" required></label>
        <div class="full"><span class="lab">${P("Groups")}</span><div class="chks" id="pp-add-groups"></div></div>
        <label class="chk full"><input type="checkbox" name="invite" checked> ${P("Send an invite now")}</label>
        <div class="full"><button class="btn primary small">${P("Add person")}</button></div>
      </form>
      <p class="msg" id="pp-add-msg" role="status"></p></section>
    <section class="card"><h2>${P("Add many people at once")}</h2>
      <p class="note">${P("One person per line: first name, last name, email, and optionally group names separated by ;. A header row is fine. You can also choose a CSV file.")}</p>
      <textarea class="field" id="pp-bulk" rows="5" placeholder="Meera,Iyer,meera@example.com,Class 6 A&#10;Kabir,Singh,kabir@example.com,Class 6 A;Class 7 B"></textarea>
      <div class="row"><label class="btn small file-btn">📄 ${P("Choose CSV file")}<input type="file" accept=".csv,.txt,text/csv" id="pp-bulk-file"></label>
        <label class="chk"><input type="checkbox" id="pp-bulk-invite"> ${P("Send invites to the new people")}</label>
        <span class="spacer"></span><button class="btn primary small" id="pp-bulk-go">${P("Add list")}</button></div>
      <p class="msg" id="pp-bulk-msg" role="status"></p></section>
    <section class="card"><div class="row"><h2>${P("People on the list")}</h2><span class="spacer"></span>
        <input class="field" id="pp-search" type="search" placeholder="${esc(P("Search by name or email"))}" style="width:auto;min-width:200px"></div>
      <div class="row bulkbar"><span id="pp-count" class="muted"></span><span class="spacer"></span>
        <button class="btn small" data-bulk="invite">✉️ ${P("Send invites")}</button>
        <select class="field" id="pp-to-group" style="width:auto"><option value="">${P("Add to group…")}</option></select>
        <button class="btn small danger" data-bulk="remove">${P("Remove from list")}</button></div>
      <p class="msg" id="pp-msg" role="status"></p>
      <div id="pp-links"></div>
      <div class="tablewrap"><table class="users"><thead><tr><th><input type="checkbox" id="pp-all" aria-label="${esc(P("Select all"))}"></th>
        <th>${P("Name")}</th><th>${P("Email")}</th><th>${P("Groups")}</th><th>${P("Status")}</th><th></th></tr></thead><tbody id="pp-rows"></tbody></table></div>
      <div id="pp-unlisted"></div></section>`;

  async function loadPeople() {
    try {
      const [d] = await Promise.all([get("/api/admin/roster"), loadGroups()]);
      peopleCache = d.people;
      $("#pp-rule").textContent = d.restrict ? P("Only the people on this list, and admins, can sign in. Everyone who already had an account was added to the list.") : P("RESTRICT_LOGIN is off in the server settings, so anyone can sign in. The list is still used for groups and reminders.");
      $("#pp-mail").textContent = d.mail === "none" ? MAIL_NOTE() : P("Invites and reminders are emailed from {from}.", { from: d.mailFrom });
      $("#pp-add-groups").innerHTML = checks("g", groupsCache, [], (g) => esc(g.name));
      $("#pp-to-group").innerHTML = `<option value="">${P("Add to group…")}</option>` + groupsCache.map((g) => `<option value="${g.id}">${esc(g.name)}</option>`).join("");
      drawPeople();
      $("#pp-unlisted").innerHTML = d.unlisted.filter((u) => !u.admin).length ? `<p class="note">⚠️ ${P("These accounts are not on the list, so they cannot sign in:")} ${d.unlisted.filter((u) => !u.admin).map((u) => `<button class="link" data-addback="${esc(u.email)}" data-name="${esc(u.name)}">${esc(u.name)} (${esc(u.email)}) ＋</button>`).join(" ")}</p>` : "";
    } catch (e) { flash($("#pp-msg"), false, e.message); }
  }
  function status(r) {
    if (r.account) return r.account.disabled ? `<span class="tag off">${P("Switched off")}</span>` : `<span class="tag good">${P("Joined")}</span> <span class="muted">${esc(ago(r.account.lastSeen))}</span>`;
    if (r.invited) return `<span class="tag">${P("Invited")} ${esc(day(r.invited))}</span>${r.inviteStatus === "not-sent" ? ` <span class="muted">(${P("not emailed")})</span>` : r.inviteStatus === "failed" ? ` <span class="tag off">${P("email failed")}</span>` : ""}`;
    return `<span class="muted">${P("Not invited yet")}</span>`;
  }
  function drawPeople() {
    const q = $("#pp-search").value.trim().toLowerCase();
    const list = peopleCache.filter((r) => !q || (fullName(r) + " " + r.email).toLowerCase().includes(q));
    $("#pp-rows").innerHTML = list.length ? list.map((r) => `<tr data-email="${esc(r.email)}">
      <td><input type="checkbox" class="pp-sel" value="${esc(r.email)}" aria-label="${esc(fullName(r))}"></td>
      <td><b>${esc(fullName(r))}</b></td><td>${esc(r.email)}</td>
      <td>${r.groups.map((g) => `<span class="tag">${esc(groupName(g))}</span>`).join(" ")}</td>
      <td>${status(r)}</td>
      <td class="acts"><button class="btn small ghost" data-act="invite">${r.invited ? P("Resend invite") : P("Invite")}</button>
        <button class="btn small ghost" data-act="link">🔗 ${P("Copy invite link")}</button>
        <button class="btn small ghost" data-act="edit">✏️</button></td></tr>`).join("")
      : `<tr><td colspan="6" class="empty">${peopleCache.length ? P("Nobody matches.") : P("Nobody is on the list yet.")}</td></tr>`;
    $("#pp-count").textContent = P("{n} people", { n: peopleCache.length });
  }
  function showInviteLinks(invites) {
    const unsent = invites.filter((i) => i.status !== "sent");
    $("#pp-links").innerHTML = unsent.length ? `<div class="linkbox"><p><b>${P("Send these invite links yourself:")}</b></p>${unsent.map((i) => {
      const r = peopleCache.find((x) => x.email === i.email) || { first: "" };
      const body = `${P("Hello")} ${r.first || ""},\n\n${P("You are invited to Games for All Graders. Open this link to join:")}\n${i.link}\n\n${P("Sign in with Google using this email, or set a password.")}`;
      return `<div class="row"><span>${esc(i.email)}</span><span class="spacer"></span><a class="btn small" href="${esc(mailto(i.email, P("Your invitation to Games for All Graders"), body))}">✉️ ${P("Open in my email")}</a><button class="btn small ghost" data-copy="${esc(i.link)}">🔗 ${P("Copy link")}</button></div>`;
    }).join("")}</div>` : "";
  }
  $("#pp-add").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target;
    try {
      const d = await post("/api/admin/roster", { action: "add", first: f.first.value, last: f.last.value, email: f.email.value, groups: picked(f, "g"), invite: f.invite.checked });
      if (d.problems.length) throw new Error(d.problems.join(" "));
      flash($("#pp-add-msg"), true, d.added[0].updated ? P("Updated.") : P("Added.") + (d.invites.length ? " " + (d.invites[0].status === "sent" ? P("Invite emailed.") : P("Invite link ready below.")) : ""));
      f.reset(); f.invite.checked = true;
      await loadPeople(); showInviteLinks(d.invites);
    } catch (x) { flash($("#pp-add-msg"), false, x.message); }
  });
  $("#pp-bulk-file").addEventListener("change", async (e) => { const f = e.target.files[0]; if (f) $("#pp-bulk").value = await f.text(); e.target.value = ""; });
  $("#pp-bulk-go").addEventListener("click", async () => {
    try {
      const d = await post("/api/admin/roster", { action: "bulk", text: $("#pp-bulk").value, invite: $("#pp-bulk-invite").checked });
      flash($("#pp-bulk-msg"), !d.problems.length, P("{a} added or updated.", { a: d.added.length }) + (d.problems.length ? " " + d.problems.join(" ") : ""));
      if (d.added.length) $("#pp-bulk").value = "";
      await loadPeople(); showInviteLinks(d.invites);
    } catch (x) { flash($("#pp-bulk-msg"), false, x.message); }
  });
  $("#pp-search").addEventListener("input", drawPeople);
  $("#pp-all").addEventListener("change", (e) => $$(".pp-sel").forEach((c) => { c.checked = e.target.checked; }));
  const selected = () => $$(".pp-sel:checked").map((c) => c.value);
  people.addEventListener("click", async (e) => {
    const cp = e.target.closest("[data-copy]"); if (cp) return copy(cp.dataset.copy, cp);
    const ab = e.target.closest("[data-addback]");
    if (ab) { const [first, ...rest] = ab.dataset.name.split(" "); await post("/api/admin/roster", { action: "add", first, last: rest.join(" "), email: ab.dataset.addback }); return loadPeople(); }
    const bb = e.target.closest("[data-bulk]");
    if (bb) {
      const emails = selected();
      if (!emails.length) return flash($("#pp-msg"), false, P("Tick some people first."));
      try {
        if (bb.dataset.bulk === "remove") {
          if (!confirm(P("Remove {n} people from the list? They will not be able to sign in. Their progress is kept.", { n: emails.length }))) return;
          await post("/api/admin/roster", { action: "remove", emails }); flash($("#pp-msg"), true, P("Removed."));
        } else {
          const d = await post("/api/admin/roster", { action: "invite", emails });
          flash($("#pp-msg"), true, P("{n} invites ready.", { n: d.invites.length })); showInviteLinks(d.invites);
        }
        await loadPeople();
      } catch (x) { flash($("#pp-msg"), false, x.message); }
      return;
    }
    const tr = e.target.closest("tr[data-email]"), act = e.target.closest("[data-act]");
    if (!tr || !act) return;
    const email = tr.dataset.email, r = peopleCache.find((x) => x.email === email);
    try {
      if (act.dataset.act === "invite") { const d = await post("/api/admin/roster", { action: "invite", emails: [email] }); showInviteLinks(d.invites); flash($("#pp-msg"), true, d.invites[0].status === "sent" ? P("Invite emailed.") : P("Invite link ready below.")); await loadPeople(); }
      if (act.dataset.act === "link") { const d = await post("/api/admin/roster", { action: "invite-link", email }); copy(d.link, act); }
      if (act.dataset.act === "edit") {
        tr.children[1].innerHTML = `<input class="field" value="${esc(r.first)}" data-f="first" style="min-width:90px"> <input class="field" value="${esc(r.last)}" data-f="last" style="min-width:90px">`;
        act.outerHTML = `<button class="btn small primary" data-act="save">${P("Save")}</button>`;
      }
      if (act.dataset.act === "save") { await post("/api/admin/roster", { action: "update", email, first: $('[data-f="first"]', tr).value, last: $('[data-f="last"]', tr).value }); await loadPeople(); }
    } catch (x) { flash($("#pp-msg"), false, x.message); }
  });
  $("#pp-to-group").addEventListener("change", async (e) => {
    const gid = e.target.value, emails = selected(); e.target.value = "";
    if (!gid) return;
    if (!emails.length) return flash($("#pp-msg"), false, P("Tick some people first."));
    const g = groupsCache.find((x) => x.id === gid);
    await post("/api/admin/groups", { action: "members", id: gid, members: [...new Set([...g.members, ...emails])] });
    flash($("#pp-msg"), true, P("Added to {g}.", { g: g.name })); loadPeople();
  });
  loaders.people = loadPeople;

  /* ================= GROUPS ================= */
  const gp = $('[data-panel="groups"]');
  gp.innerHTML = `<section class="card"><h2>${P("Groups")}</h2>
      <form id="gp-new" class="row"><input class="field" name="name" maxlength="60" placeholder="${esc(P("New group name, e.g. Class 6 A"))}" style="flex:1;width:auto;min-width:200px" required><button class="btn primary small">${P("Create group")}</button></form>
      <p class="msg" id="gp-msg" role="status"></p>
      <div class="split"><div class="glist" id="gp-list"></div><div id="gp-edit" class="gedit"></div></div></section>`;
  let gSel = null;
  async function loadGroupsTab() {
    try { await Promise.all([loadGroups(), get("/api/admin/roster").then((d) => (peopleCache = d.people))]); drawGroups(); } catch (e) { flash($("#gp-msg"), false, e.message); }
  }
  function drawGroups() {
    if (gSel && !groupsCache.find((g) => g.id === gSel)) gSel = null;
    if (!gSel && groupsCache[0]) gSel = groupsCache[0].id;
    $("#gp-list").innerHTML = groupsCache.length ? groupsCache.map((g) => `<button class="gitem" data-g="${g.id}" aria-pressed="${g.id === gSel}"><b>${esc(g.name)}</b><span>${P("{n} people", { n: g.members.length })}</span></button>`).join("") : `<p class="empty">${P("No groups yet.")}</p>`;
    const g = groupsCache.find((x) => x.id === gSel);
    if (!g) { $("#gp-edit").innerHTML = ""; return; }
    $("#gp-edit").innerHTML = `<div class="row"><input class="field" id="gp-name" value="${esc(g.name)}" style="flex:1;width:auto"><button class="btn small" id="gp-rename">${P("Rename")}</button><button class="btn small danger" id="gp-del">${P("Delete group")}</button></div>
      <div class="row"><input class="field" id="gp-q" type="search" placeholder="${esc(P("Search by name or email"))}" style="flex:1;width:auto"><button class="btn small ghost" id="gp-tick">${P("Tick all shown")}</button></div>
      <div class="memberlist" id="gp-members">${peopleCache.map((r) => `<label class="chk" data-s="${esc((fullName(r) + " " + r.email).toLowerCase())}"><input type="checkbox" value="${esc(r.email)}"${g.members.includes(r.email) ? " checked" : ""}> ${esc(fullName(r))} <span class="muted">${esc(r.email)}</span></label>`).join("") || `<p class="empty">${P("Add people on the People tab first.")}</p>`}</div>
      <div class="row"><span class="muted" id="gp-n"></span><span class="spacer"></span><button class="btn primary small" id="gp-save">${P("Save members")}</button></div>`;
    const count = () => { $("#gp-n").textContent = P("{n} ticked", { n: $$("#gp-members input:checked").length }); };
    count(); $("#gp-members").addEventListener("change", count);
    $("#gp-q").addEventListener("input", (e) => { const q = e.target.value.toLowerCase(); $$("#gp-members .chk").forEach((l) => { l.hidden = !!q && !l.dataset.s.includes(q); }); });
    $("#gp-tick").addEventListener("click", () => { $$("#gp-members .chk:not([hidden]) input").forEach((c) => { c.checked = true; }); count(); });
    $("#gp-save").addEventListener("click", () => act({ action: "members", id: g.id, members: $$("#gp-members input:checked").map((c) => c.value) }, P("Members saved.")));
    $("#gp-rename").addEventListener("click", () => act({ action: "rename", id: g.id, name: $("#gp-name").value }, P("Renamed.")));
    $("#gp-del").addEventListener("click", () => { if (confirm(P("Delete the group {g}? People stay on the list.", { g: g.name }))) act({ action: "delete", id: g.id }, P("Deleted.")); });
  }
  async function act(body, okText) { try { await post("/api/admin/groups", body); flash($("#gp-msg"), true, okText); await loadGroupsTab(); } catch (x) { flash($("#gp-msg"), false, x.message); } }
  $("#gp-list").addEventListener("click", (e) => { const b = e.target.closest("[data-g]"); if (b) { gSel = b.dataset.g; drawGroups(); } });
  $("#gp-new").addEventListener("submit", async (e) => { e.preventDefault(); try { const d = await post("/api/admin/groups", { action: "create", name: e.target.name.value }); gSel = d.group.id; e.target.reset(); flash($("#gp-msg"), true, P("Group created. Tick its members below.")); await loadGroupsTab(); } catch (x) { flash($("#gp-msg"), false, x.message); } });
  loaders.groups = loadGroupsTab;

  /* ================= QUIZZES AND QUIZ SETS ================= */
  const qp = $('[data-panel="quizzes"]');
  qp.innerHTML = `
    <section class="card"><h2>${P("Quiz sets")}</h2>
      <p class="note">${P("A quiz set is a group of quizzes with one title, for example all the games for one class group. Finishing every quiz in a set earns a certificate.")}</p>
      <div id="qs-list" class="setlist"></div>
      <div><button class="btn small primary" id="qs-new">＋ ${P("New quiz set")}</button></div>
      <div id="qs-edit"></div><p class="msg" id="qs-msg" role="status"></p></section>
    <section class="card"><h2>${P("Add quizzes from a CSV or JSON file")}</h2>
      <p class="note">${P("Each row is one question. Rows with the same quiz title make one quiz; the level column (1–5) splits it into levels. Hindi columns are optional. Uploading a quiz with an existing title replaces it and keeps everyone's progress.")}</p>
      <div class="row"><button class="btn small ghost" id="tpl-csv">⬇ ${P("CSV template")}</button><button class="btn small ghost" id="tpl-json">⬇ ${P("JSON template")}</button></div>
      <div class="row"><label class="btn small file-btn">📄 ${P("Choose file")}<input type="file" accept=".csv,.json,.txt,text/csv,application/json" id="qz-file"></label><span id="qz-fname" class="muted"></span></div>
      <textarea class="field mono" id="qz-text" rows="7" placeholder="${esc(P("…or paste CSV or JSON here"))}"></textarea>
      <div class="row"><label class="lab" style="grid-auto-flow:column;align-items:center">${P("Also add to quiz set")} <select class="field" id="qz-set" style="width:auto"><option value="">${P("(none)")}</option></select></label>
        <span class="spacer"></span><button class="btn small" id="qz-check">${P("Check")}</button><button class="btn small primary" id="qz-save">${P("Save quizzes")}</button></div>
      <div id="qz-result"></div></section>
    <section class="card"><h2>${P("Uploaded quizzes")}</h2><div class="tablewrap"><table class="users"><thead><tr><th>${P("Quiz")}</th><th>${P("Subject")}</th><th>${P("Class group")}</th><th>${P("Levels")}</th><th>${P("Questions")}</th><th>${P("Hindi")}</th><th></th></tr></thead><tbody id="qz-rows"></tbody></table></div></section>`;

  async function loadQuizzes() {
    try {
      const [q, s] = await Promise.all([get("/api/admin/quizzes"), get("/api/admin/sets")]);
      quizCache = q.quizzes; gamesCache = q.games; setsCache = s.sets;
      $("#qz-set").innerHTML = `<option value="">${P("(none)")}</option>` + setsCache.map((x) => `<option value="${x.id}">${esc(T(x))}</option>`).join("");
      $("#qz-rows").innerHTML = quizCache.length ? quizCache.map((x) => `<tr><td><b>${esc(x.title)}</b>${x.title_hi ? `<br><span class="muted" lang="hi">${esc(x.title_hi)}</span>` : ""}</td><td>${esc(P(subjName(x.subject)))}</td><td>${x.band == null ? "–" : esc(P(BANDS[x.band]))}</td>
        <td class="num">${x.levels}</td><td class="num">${x.questions}</td><td>${x.hindi ? "✓" : "–"}</td>
        <td class="acts"><a class="btn small ghost" href="/quiz/${x.id}" target="_blank" rel="noopener">▶ ${P("Try")}</a><button class="btn small danger" data-delq="${x.id}" data-t="${esc(x.title)}">${P("Delete")}</button></td></tr>`).join("")
        : `<tr><td colspan="7" class="empty">${P("No uploaded quizzes yet.")}</td></tr>`;
      drawSets();
    } catch (e) { flash($("#qs-msg"), false, e.message); }
  }
  const subjName = (s) => ({ maths: "Maths", science: "Science", geography: "Geography" }[s] || "Other");
  const itemName = (it) => { if (it.kind === "game") { const g = gamesCache.find((x) => x.id === it.id); return g ? `${g.icon} ${T(g)}` : it.id; } const q = quizCache.find((x) => x.id === it.id); return q ? `📝 ${T(q)}` : it.id; };
  function drawSets() {
    $("#qs-list").innerHTML = setsCache.length ? setsCache.map((s) => `<div class="setcard"><div class="row"><div><b>${esc(s.title)}</b>${s.title_hi ? ` · <span lang="hi">${esc(s.title_hi)}</span>` : ""}<br><span class="muted">${P("{n} quizzes", { n: s.items.length })}</span></div><span class="spacer"></span>
      <button class="btn small" data-edits="${s.id}">✏️ ${P("Edit")}</button><button class="btn small danger" data-dels="${s.id}">${P("Delete")}</button></div>
      <div class="chips">${s.items.map((it) => `<span class="tag">${esc(itemName(it))}</span>`).join(" ")}</div></div>`).join("") : `<p class="empty">${P("No quiz sets yet.")}</p>`;
  }
  function editSet(s) {
    s = s || { id: "", title: "", title_hi: "", items: [] };
    const has = (k, id) => s.items.some((it) => it.kind === k && it.id === id);
    const bandBlock = (b) => `<fieldset class="fs"><legend>${P(BANDS[b])} <button type="button" class="link" data-allband="${b}">${P("tick all")}</button></legend>${gamesCache.filter((g) => g.band === b).map((g) => `<label class="chk"><input type="checkbox" data-k="game" value="${g.id}" data-band="${b}"${has("game", g.id) ? " checked" : ""}> ${g.icon} ${esc(T(g))}</label>`).join("")}</fieldset>`;
    $("#qs-edit").innerHTML = `<form id="qs-form" class="editor"><h3>${s.id ? P("Edit quiz set") : P("New quiz set")}</h3>
      <div class="grid2"><label class="lab">${P("Title (English)")}<input class="field" name="title" maxlength="90" value="${esc(s.title)}" required placeholder="Classes 1–4 · Explorers"></label>
      <label class="lab">${P("Title (Hindi)")}<input class="field" name="title_hi" maxlength="90" value="${esc(s.title_hi)}" lang="hi" placeholder="कक्षा 1–4 · खोजी"></label></div>
      <p class="lab">${P("Built-in games")}</p><div class="grid3">${[0, 1, 2].map(bandBlock).join("")}</div>
      <fieldset class="fs"><legend>${P("Uploaded quizzes")}</legend>${quizCache.map((q) => `<label class="chk"><input type="checkbox" data-k="quiz" value="${q.id}"${has("quiz", q.id) ? " checked" : ""}> 📝 ${esc(T(q))}</label>`).join("") || `<span class="muted">${P("None yet.")}</span>`}</fieldset>
      <div class="row"><button class="btn primary small">${P("Save quiz set")}</button><button type="button" class="btn small ghost" data-cancel>${P("Cancel")}</button></div></form>`;
    const f = $("#qs-form");
    f.addEventListener("click", (e) => {
      const a = e.target.closest("[data-allband]"); if (a) $$(`input[data-band="${a.dataset.allband}"]`, f).forEach((c) => { c.checked = true; });
      if (e.target.closest("[data-cancel]")) $("#qs-edit").innerHTML = "";
    });
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await post("/api/admin/sets", { action: "save", id: s.id, title: f.title.value, title_hi: f.title_hi.value, items: $$("input[data-k]:checked", f).map((c) => ({ kind: c.dataset.k, id: c.value })) });
        $("#qs-edit").innerHTML = ""; flash($("#qs-msg"), true, P("Quiz set saved.")); loadQuizzes();
      } catch (x) { flash($("#qs-msg"), false, x.message); }
    });
    f.title.focus();
  }
  $("#qs-new").addEventListener("click", () => editSet(null));
  qp.addEventListener("click", async (e) => {
    const ed = e.target.closest("[data-edits]"); if (ed) return editSet(setsCache.find((s) => s.id === ed.dataset.edits));
    const ds = e.target.closest("[data-dels]");
    if (ds && confirm(P("Delete this quiz set? Certificates already earned are kept."))) { await post("/api/admin/sets", { action: "delete", id: ds.dataset.dels }); return loadQuizzes(); }
    const dq = e.target.closest("[data-delq]");
    if (dq && confirm(P("Delete the quiz {t}? It is also taken out of every quiz set.", { t: dq.dataset.t }))) { await post("/api/admin/quizzes", { action: "delete", id: dq.dataset.delq }); return loadQuizzes(); }
  });
  $("#qz-file").addEventListener("change", async (e) => { const f = e.target.files[0]; if (!f) return; $("#qz-text").value = await f.text(); $("#qz-fname").textContent = f.name; e.target.value = ""; });
  async function upload(dryRun) {
    const box = $("#qz-result");
    try {
      const d = await post("/api/admin/quizzes", { action: "upload", text: $("#qz-text").value, dryRun, addToSet: $("#qz-set").value });
      const list = dryRun ? d.preview : d.saved;
      box.innerHTML = `${list.length ? `<p class="msg ok">${dryRun ? P("Ready to save: {n} quizzes.", { n: list.length }) : P("Saved {n} quizzes.", { n: list.length })}</p>
        <ul class="plain">${list.map((q) => `<li>📝 <b>${esc(q.title)}</b>${q.title_hi ? ` · <span lang="hi">${esc(q.title_hi)}</span>` : ""} · ${P("{l} levels, {q} questions", { l: q.levels, q: q.questions })}${q.updated ? ` <span class="tag">${P("replaced")}</span>` : ""}${q.sample ? `<br><span class="muted">${P("First question:")} ${esc(q.sample.q)} → ${esc(q.sample.options[q.sample.answer])}</span>` : ""}</li>`).join("")}</ul>` : ""}
        ${d.errors.length ? `<div class="msg err"><b>${P("Problems ({n}):", { n: d.errors.length })}</b><ul class="plain">${d.errors.slice(0, 30).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>${d.errors.length > 30 ? "…" : ""}</div>` : ""}`;
      if (!dryRun && list.length) { $("#qz-text").value = ""; $("#qz-fname").textContent = ""; loadQuizzes(); }
    } catch (x) { box.innerHTML = `<p class="msg err">${esc(x.message)}</p>`; }
  }
  $("#qz-check").addEventListener("click", () => upload(true));
  $("#qz-save").addEventListener("click", () => upload(false));
  const download = (name, text, type) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); };
  $("#tpl-csv").addEventListener("click", () => download("quiz-template.csv", "﻿" + [
    "quiz_title,quiz_title_hi,subject,class_group,level,level_name,question,question_hi,option_a,option_b,option_c,option_d,option_a_hi,option_b_hi,option_c_hi,option_d_hi,answer,explanation",
    'Indian Rivers,भारत की नदियाँ,Geography,5-8,1,Big rivers,Where does the Ganga begin?,गंगा कहाँ से निकलती है?,Gangotri glacier,Wular lake,Amarkantak,Western Ghats,गंगोत्री हिमनद,वुलर झील,अमरकंटक,पश्चिमी घाट,A,"The Ganga starts at the Gangotri glacier, Uttarakhand."',
    "Indian Rivers,भारत की नदियाँ,Geography,5-8,1,Big rivers,Which river flows into the Arabian Sea?,कौन-सी नदी अरब सागर में गिरती है?,Narmada,Godavari,Krishna,Mahanadi,नर्मदा,गोदावरी,कृष्णा,महानदी,Narmada,",
    "Indian Rivers,भारत की नदियाँ,Geography,5-8,2,Dams,Bhakra Nangal dam is on which river?,भाखड़ा नांगल बाँध किस नदी पर है?,Sutlej,Beas,Ravi,Chenab,सतलुज,ब्यास,रावी,चिनाब,1,"].join("\r\n"), "text/csv"));
  $("#tpl-json").addEventListener("click", () => download("quiz-template.json", JSON.stringify({ quizzes: [{
    title: "Indian Rivers", title_hi: "भारत की नदियाँ", subject: "Geography", class_group: "5-8",
    levels: [{ name: "Big rivers", name_hi: "बड़ी नदियाँ", questions: [
      { question: "Where does the Ganga begin?", question_hi: "गंगा कहाँ से निकलती है?", options: ["Gangotri glacier", "Wular lake", "Amarkantak", "Western Ghats"], options_hi: ["गंगोत्री हिमनद", "वुलर झील", "अमरकंटक", "पश्चिमी घाट"], answer: "A", explanation: "The Ganga starts at the Gangotri glacier." },
      { question: "Which river flows into the Arabian Sea?", options: ["Narmada", "Godavari", "Krishna", "Mahanadi"], answer: "Narmada" }] },
      { name: "Dams", questions: [{ question: "Bhakra Nangal dam is on which river?", options: ["Sutlej", "Beas", "Ravi", "Chenab"], answer: 1 }] }]
  }] }, null, 2), "application/json"));
  loaders.quizzes = loadQuizzes;

  /* ================= ASSIGN AND REMIND ================= */
  const ap = $('[data-panel="assign"]');
  ap.innerHTML = `
    <section class="card"><h2>${P("Give quiz sets to groups")}</h2>
      <form id="as-form" class="editor">
        <input type="hidden" name="id">
        <div class="grid2"><fieldset class="fs"><legend>${P("Quiz sets")}</legend><div id="as-sets"></div></fieldset>
          <fieldset class="fs"><legend>${P("Groups")}</legend><div id="as-groups"></div></fieldset></div>
        <div class="grid3"><label class="lab">${P("Start date (optional)")}<input class="field" type="date" name="start"></label>
          <label class="lab">${P("Complete by (optional)")}<input class="field" type="date" name="due"></label></div>
        <fieldset class="fs"><legend>${P("Reminders to people who have not finished")}</legend>
          <label class="chk"><input type="checkbox" name="useBefore" checked> ${P("Before the due date, on these days before:")} <input class="field tiny" name="before" value="3,1" aria-label="${esc(P("days before"))}"></label>
          <label class="chk"><input type="checkbox" name="onDue" checked> ${P("On the due date")}</label>
          <label class="chk"><input type="checkbox" name="useAfter"> ${P("This many days after their first quiz:")} <input class="field tiny" type="number" min="1" max="90" name="afterFirst" value="7" aria-label="${esc(P("days after first quiz"))}"></label>
          <label class="chk"><input type="checkbox" name="alternate"> ${P("Every other day until they finish, stopping on:")} <input class="field" type="date" name="until" style="width:auto" aria-label="${esc(P("stop date"))}"> <span class="muted">${P("(empty = the due date)")}</span></label>
        </fieldset>
        <div class="row"><button class="btn primary small" id="as-submit">${P("Assign")}</button><button type="button" class="btn small ghost" id="as-cancel" hidden>${P("Cancel")}</button></div>
      </form><p class="msg" id="as-msg" role="status"></p></section>
    <section class="card"><div class="row"><h2>${P("Assignments")}</h2><span class="spacer"></span><button class="btn small" id="as-run">⏰ ${P("Send today's due reminders now")}</button></div>
      <p class="note" id="as-status"></p><div id="as-list"></div></section>
    <section class="card"><h2>${P("Sent emails")}</h2><p class="note" id="ob-note"></p><div class="tablewrap"><table class="users"><thead><tr><th>${P("When")}</th><th>${P("To")}</th><th>${P("Type")}</th><th>${P("Status")}</th><th></th></tr></thead><tbody id="ob-rows"></tbody></table></div></section>`;
  let asData = null;
  async function loadAssign() {
    try {
      const [a, s, o] = await Promise.all([get("/api/admin/assignments"), get("/api/admin/sets"), get("/api/admin/outbox"), loadGroups()]);
      asData = a; setsCache = s.sets;
      const f = $("#as-form");
      if (!f.id.value) { $("#as-sets").innerHTML = checks("set", setsCache, [], (x) => esc(T(x))); $("#as-groups").innerHTML = checks("grp", groupsCache, [], (g) => `${esc(g.name)} <span class="muted">(${g.members.length})</span>`); }
      const lr = a.lastRun;
      $("#as-status").textContent = [P("Today is {d} ({tz}).", { d: a.today, tz: a.tz }), lr ? P("Last reminder check: {t}, {n} sent.", { t: ago(lr.t), n: lr.sent + lr.notSent }) : P("No reminder check has run yet."),
        a.cron ? P("A daily check is set up (CRON_KEY).") : P("Set CRON_KEY and the GitHub Action so reminders go out even while the free server sleeps (see the README)."), a.mail === "none" ? MAIL_NOTE() : ""].filter(Boolean).join(" ");
      $("#as-list").innerHTML = a.assignments.length ? a.assignments.map(drawAssignment).join("") : `<p class="empty">${P("Nothing assigned yet.")}</p>`;
      drawOutbox(o);
    } catch (e) { flash($("#as-msg"), false, e.message); }
  }
  function rulesText(r, a) {
    const out = [];
    if (r.before && r.before.length && a.due) out.push(P("{d} days before", { d: r.before.join(", ") }));
    if (r.onDue && a.due) out.push(P("on the due date"));
    if (r.afterFirst) out.push(P("{n} days after the first quiz", { n: r.afterFirst }));
    if (r.alternate) out.push(P("every other day until {d}", { d: r.until || a.due || P("finished") }));
    return out.length ? out.join(" · ") : P("no automatic reminders");
  }
  function drawAssignment(a) {
    const pct = a.total ? Math.round((a.finished / a.total) * 100) : 0;
    const sName = (id) => { const s = setsCache.find((x) => x.id === id); return s ? T(s) : "?"; };
    return `<details class="assign"><summary><div class="row"><div><b>${a.sets.map((x) => esc(sName(x))).join(", ")}</b><br>
        <span class="muted">${P("Groups")}: ${a.groups.map((g) => esc(groupName(g))).join(", ") || "–"}${a.due ? " · " + P("due {d}", { d: esc(a.due) }) : ""}${a.start ? " · " + P("from {d}", { d: esc(a.start) }) : ""}</span><br>
        <span class="muted">⏰ ${esc(rulesText(a.rules || {}, a))}</span></div><span class="spacer"></span>
        <div class="minibar" title="${a.finished}/${a.total}"><span class="mini"><i style="width:${pct}%"></i></span> ${P("{a} of {b} finished", { a: a.finished, b: a.total })}</div></div></summary>
      <div class="row"><button class="btn small" data-remind="${a.id}">✉️ ${P("Remind everyone not finished now")}</button><button class="btn small" data-edita="${a.id}">✏️ ${P("Edit")}</button><button class="btn small danger" data-dela="${a.id}">${P("Delete")}</button></div>
      <div class="tablewrap"><table class="users"><thead><tr><th>${P("Name")}</th><th>${P("Email")}</th>${a.sets.map((s) => `<th>${esc(sName(s))}</th>`).join("")}<th>${P("Status")}</th></tr></thead>
      <tbody>${a.people.map((p) => `<tr><td>${esc(p.name || p.email)}</td><td>${esc(p.email)}</td>${p.sets.map((x) => `<td class="num">${esc(x)}</td>`).join("")}<td>${p.done ? `<span class="tag good">🎓 ${P("Finished")}</span>` : p.account ? P("In progress") : `<span class="muted">${P("Not joined yet")}</span>`}</td></tr>`).join("") || `<tr><td colspan="9" class="empty">${P("No people in these groups yet.")}</td></tr>`}</tbody></table></div></details>`;
  }
  function drawOutbox(o) {
    $("#ob-note").textContent = o.mail === "none" ? MAIL_NOTE() : P("Sent with {p} from {f}.", { p: o.mail === "brevo" ? "Brevo" : "Resend", f: o.from });
    $("#ob-rows").innerHTML = o.outbox.length ? o.outbox.map((m) => `<tr><td>${esc(ago(m.t))}</td><td>${esc(m.name || "")} <span class="muted">${esc(m.to)}</span></td><td>${m.kind === "invite" ? P("Invite") : P("Reminder")}</td>
      <td>${m.status === "sent" ? `<span class="tag good">${P("Sent")}</span>` : m.status === "failed" ? `<span class="tag off" title="${esc(m.error)}">${P("Failed")}</span>` : `<span class="tag">${P("Not sent")}</span>`}</td>
      <td>${m.status !== "sent" ? `<a class="btn small ghost" href="${esc(mailto(m.to, m.subject, m.text))}">✉️ ${P("Open in my email")}</a>` : ""}</td></tr>`).join("") : `<tr><td colspan="5" class="empty">${P("No emails yet.")}</td></tr>`;
  }
  function fillForm(a) {
    const f = $("#as-form");
    f.id.value = a ? a.id : "";
    $("#as-sets").innerHTML = checks("set", setsCache, a ? a.sets : [], (x) => esc(T(x)));
    $("#as-groups").innerHTML = checks("grp", groupsCache, a ? a.groups : [], (g) => `${esc(g.name)} <span class="muted">(${g.members.length})</span>`);
    const r = (a && a.rules) || { before: [3, 1], onDue: true };
    f.start.value = a ? a.start || "" : ""; f.due.value = a ? a.due || "" : "";
    f.useBefore.checked = !!(r.before && r.before.length); f.before.value = (r.before && r.before.length ? r.before : [3, 1]).join(",");
    f.onDue.checked = !!r.onDue; f.useAfter.checked = !!r.afterFirst; f.afterFirst.value = r.afterFirst || 7;
    f.alternate.checked = !!r.alternate; f.until.value = r.until || "";
    $("#as-submit").textContent = a ? P("Save changes") : P("Assign"); $("#as-cancel").hidden = !a;
    if (a) f.scrollIntoView({ behavior: "smooth" });
  }
  $("#as-cancel").addEventListener("click", () => fillForm(null));
  $("#as-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target;
    const body = { action: f.id.value ? "update" : "create", id: f.id.value, sets: picked(f, "set"), groups: picked(f, "grp"), start: f.start.value, due: f.due.value,
      rules: { before: f.useBefore.checked ? f.before.value : "", onDue: f.onDue.checked, afterFirst: f.useAfter.checked ? f.afterFirst.value : 0, alternate: f.alternate.checked, until: f.until.value } };
    try { await post("/api/admin/assignments", body); flash($("#as-msg"), true, f.id.value ? P("Saved.") : P("Assigned. The learners see it on their My progress page.")); fillForm(null); loadAssign(); }
    catch (x) { flash($("#as-msg"), false, x.message); }
  });
  ap.addEventListener("click", async (e) => {
    const rm = e.target.closest("[data-remind]"), ed = e.target.closest("[data-edita]"), dl = e.target.closest("[data-dela]");
    try {
      if (rm) { rm.disabled = true; const d = await post("/api/admin/assignments", { action: "remind", id: rm.dataset.remind }); flash($("#as-msg"), true, P("{n} reminders made ({s} emailed).", { n: d.summary.sent + d.summary.notSent + d.summary.failed, s: d.summary.sent })); loadAssign(); }
      if (ed) fillForm(asData.assignments.find((a) => a.id === ed.dataset.edita));
      if (dl && confirm(P("Delete this assignment? Progress and certificates are kept."))) { await post("/api/admin/assignments", { action: "delete", id: dl.dataset.dela }); loadAssign(); }
    } catch (x) { flash($("#as-msg"), false, x.message); }
  });
  $("#as-run").addEventListener("click", async () => {
    try { const d = await post("/api/admin/reminders", {}); flash($("#as-msg"), true, P("{n} reminders made ({s} emailed).", { n: d.summary.sent + d.summary.notSent + d.summary.failed, s: d.summary.sent })); loadAssign(); }
    catch (x) { flash($("#as-msg"), false, x.message); }
  });
  loaders.assign = loadAssign;

  /* ================= CERTIFICATES ================= */
  const cp = $('[data-panel="certs"]');
  cp.innerHTML = `<section class="card"><div class="row"><h2>${P("Certificates earned")}</h2><span class="spacer"></span>
      <input class="field" id="ct-q" type="search" placeholder="${esc(P("Search by name or email"))}" style="width:auto;min-width:200px"></div>
      <p class="note">${P("A certificate is earned by finishing every quiz in a quiz set. They are worked out from the progress already saved, so learners who finished a set earlier have theirs too.")}</p>
      <div class="tablewrap"><table class="users"><thead><tr><th>${P("Learner")}</th><th>${P("Quiz set")}</th><th>${P("Completed")}</th><th>${P("Stars")}</th><th>${P("Code")}</th><th></th></tr></thead><tbody id="ct-rows"></tbody></table></div></section>`;
  let certCache = [];
  async function loadCerts() {
    $("#ct-rows").innerHTML = `<tr><td colspan="6" class="empty">${P("Loading…")}</td></tr>`;
    try { certCache = (await get("/api/admin/certificates")).certificates; drawCerts(); } catch (e) { $("#ct-rows").innerHTML = `<tr><td colspan="6" class="msg err">${esc(e.message)}</td></tr>`; }
  }
  function drawCerts() {
    const q = $("#ct-q").value.trim().toLowerCase();
    const list = certCache.filter((c) => !q || (c.name + " " + c.email).toLowerCase().includes(q));
    $("#ct-rows").innerHTML = list.length ? list.map((c) => `<tr><td><b>${esc(c.name)}</b><br><span class="muted">${esc(c.email)}</span></td><td>${esc(T(c))}</td><td>${esc(day(c.completed))}</td><td class="num">${c.stars}★</td><td><code>${esc(c.code)}</code></td>
      <td><a class="btn small" href="/certificate/${c.code}" target="_blank" rel="noopener">🎓 ${P("Open")}</a></td></tr>`).join("") : `<tr><td colspan="6" class="empty">${P("No certificates yet.")}</td></tr>`;
  }
  $("#ct-q").addEventListener("input", drawCerts);
  loaders.certs = loadCerts;

  show(location.hash.slice(1) || "learners");
})();
