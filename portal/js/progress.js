/* The player's own progress map page (/progress) and account settings. */
(function () {
  const $ = (s) => document.querySelector(s);
  const { P, apply, setLang, lang } = window.PortalI18N;
  apply();
  document.querySelectorAll("[data-lang]").forEach((b) => { b.setAttribute("aria-pressed", String(b.dataset.lang === lang)); b.addEventListener("click", () => setLang(b.dataset.lang)); });
  const get = (u) => fetch(u, { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : Promise.reject(r.status)));
  const send = (u, b) => fetch(u, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) })
    .then(async (r) => { const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || "That did not work."); return d; });

  Promise.all([get("/api/catalog"), get("/api/me"), get("/api/me/history")]).then(([catalog, me, hist]) => {
    showUser(me.user);
    ProgressMap.render($("#map"), { catalog, progress: me.progress, log: hist.log, link: true });
  }).catch((e) => {
    if (e === 401) location.href = "/login?next=/progress";
    else $("#map").innerHTML = `<p class="msg err">${P("Could not load your map. Please refresh the page.")}</p>`;
  });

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
