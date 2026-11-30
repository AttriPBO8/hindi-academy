/* Sign-in page: Google button, email sign-in and email sign-up. */
(function () {
  const q = new URLSearchParams(location.search);
  const next = q.get("next") || "/hub.html";
  const { P, apply, setLang, lang } = window.PortalI18N;
  apply();
  document.querySelectorAll("[data-lang]").forEach((b) => { b.setAttribute("aria-pressed", String(b.dataset.lang === lang)); b.addEventListener("click", () => setLang(b.dataset.lang)); });
  const $ = (s) => document.querySelector(s);
  const err = $("#err"), ok = $("#ok"), form = $("#form");
  let mode = "in";
  if (q.get("error")) err.textContent = P(q.get("error"));
  if (q.get("out")) ok.textContent = P("You are signed out. See you soon!");
  $("#google").href = "/auth/google?next=" + encodeURIComponent(next);

  fetch("/api/auth/config").then((r) => r.json()).then((c) => {
    $("#google-box").hidden = !c.google;
    if (!c.emailSignup) $("#tabs").querySelector('[data-tab="up"]').hidden = true;
  }).catch(() => {});

  function setMode(m) {
    mode = m;
    document.querySelectorAll("#tabs button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === m)));
    document.querySelectorAll("[data-only]").forEach((el) => { el.hidden = el.dataset.only !== m; });
    $("#submit").textContent = P(m === "in" ? "Sign in" : "Create my account");
    form.password.autocomplete = m === "in" ? "current-password" : "new-password";
    err.textContent = "";
  }
  $("#tabs").addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) setMode(b.dataset.tab); });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    err.textContent = ""; ok.textContent = "";
    const body = { email: form.email.value, password: form.password.value, name: form.name.value, next };
    if (!body.email || !body.password) { err.textContent = P("Please type your email and password."); return; }
    if (mode === "up" && body.password.length < 8) { err.textContent = P("Please use at least 8 characters for the password."); return; }
    $("#submit").disabled = true;
    try {
      const r = await fetch(mode === "in" ? "/auth/login" : "/auth/signup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(P(d.error || "That did not work. Please try again."));
      location.href = d.next || next;
    } catch (x) {
      err.textContent = x.message;
      $("#submit").disabled = false;
    }
  });
})();
