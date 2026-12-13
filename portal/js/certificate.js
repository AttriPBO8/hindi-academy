/* Completion certificate for a whole quiz set (/certificate/<code>). Built from the learner's saved results.
 * Printable on A4 landscape; "Print or save as PDF" uses the browser's print dialog. */
(function () {
  const PI = window.PortalI18N;
  const { P, apply, setLang, lang } = PI;
  apply();
  const hi = lang === "hi";
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  document.querySelectorAll("[data-lang]").forEach((b) => { b.setAttribute("aria-pressed", String(b.dataset.lang === lang)); b.addEventListener("click", () => setLang(b.dataset.lang)); });
  $("#back").textContent = "← " + P("My certificates");
  $("#print").textContent = "🖨️ " + P("Print or save as PDF");
  $("#print").addEventListener("click", () => window.print());
  const code = location.pathname.split("/").filter(Boolean)[1];

  fetch("/api/certificate/" + encodeURIComponent(code), { credentials: "same-origin" }).then(async (r) => {
    if (r.status === 401) { location.href = "/login?next=" + encodeURIComponent(location.pathname); return; }
    const d = await r.json();
    if (!r.ok) throw new Error(d.error);
    const c = d.certificate;
    const date = new Date(c.completed).toLocaleDateString(hi ? "hi-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric" });
    const verify = location.origin + "/verify/" + c.code;
    const title = hi ? c.title_hi || c.title : c.title, other = hi ? c.title : c.title_hi && c.title_hi !== c.title ? c.title_hi : "";
    document.title = P("Certificate") + " · " + c.name + " · " + title;
    $("#cert").innerHTML = `<div class="frame">
      <div><div class="brand">${esc(d.brand)}</div>
        <h1 class="kicker">${esc(P("Certificate of Completion"))}<small>${esc(hi ? "Certificate of Completion" : "पूर्णता प्रमाणपत्र")}</small></h1></div>
      <p class="given">${esc(P("This certificate is proudly given to"))}</p>
      <p class="name">${esc(c.name)}</p>
      <p class="for">${esc(P("for finishing every quiz in the quiz set"))}</p>
      <p class="set">${esc(title)}${other ? `<small>${esc(other)}</small>` : ""}</p>
      <ul class="items">${c.items.map((x) => `<li>${esc(x.icon || "")} ${esc(hi ? x.title_hi || x.title : x.title)} <b>${"★".repeat(Math.min(3, Math.round(x.stars / Math.max(1, x.levels))))}</b></li>`).join("")}</ul>
      <p class="stats">${esc(P("{stars} of {max} stars", { stars: c.stars, max: c.maxStars }))}${c.asked ? " · " + esc(P("{right} of {asked} answers right", { right: c.right, asked: c.asked })) : ""}</p>
      <div class="foot">
        <div class="sig"><b>${esc(date)}</b>${esc(P("Date completed"))}</div>
        <div class="seal"><div><span>🎓</span>${esc(P("Completed"))}</div></div>
        <div class="sig"><b>${esc(d.signatory)}</b>${esc(P("Signed for the academy"))}</div>
      </div>
      <div class="code">${esc(P("Certificate code"))} ${esc(c.code)} · ${esc(P("Check it at"))} ${esc(verify)}</div>
    </div>`;
  }).catch((e) => { $("#cert").innerHTML = `<p class="err">${esc(P(e.message || "Certificate not found."))}</p>`; });
})();
