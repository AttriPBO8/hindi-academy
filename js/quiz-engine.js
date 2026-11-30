/* Quiz engine shared by the country selector, the 5 country pages and the 18 game pages.
 * No sign-up and no server: progress (stars per level) is kept only in this browser. */
(function () {
  const BRAND = "Games for All Graders";
  const QUIZZES = 5, QUEST_NEED = 3; // quests: quizzes per level, and how many open the next level
  const QUESTIONS_PER_LEVEL = 3; // drawn at random from the level's pool each attempt
  const PASS_MARK = 2;           // correct answers needed to unlock the next level
  const LEVELS = 5;

  const BRIT = { colour: "colour", Colour: "Colour", metre: "metre", Metre: "Metre", centre: "centre", vapour: "vapour",
                 recognise: "recognise", Recognise: "Recognise", defence: "defence", practised: "practised", favourite: "favourite", Favourite: "Favourite", lift: "lift" };
  const COUNTRIES = {
    ca: { name: "Canada", maths: "Math", bands: ["Grades 1–4", "Grades 5–8", "Grades 9–12"],
          spell: Object.assign({}, BRIT, { recognise: "recognize", Recognise: "Recognize", lift: "elevator" }),
          money: { sym: "$", minor: "¢", coins: [5, 10, 25], step: 5, one: "a $1 coin" } },
    us: { name: "the United States", short: "USA", maths: "Math", bands: ["Grades 1–4", "Grades 5–8", "Grades 9–12"],
          spell: { colour: "color", Colour: "Color", metre: "meter", Metre: "Meter", centre: "center", vapour: "vapor",
                   recognise: "recognize", Recognise: "Recognize", defence: "defense", practised: "practiced", favourite: "favorite", Favourite: "Favorite", lift: "elevator" },
          money: { sym: "$", minor: "¢", coins: [1, 5, 10, 25], step: 5, one: "a $1 bill" } },
    uk: { name: "the United Kingdom", short: "United Kingdom", maths: "Maths", bands: ["Years 2–5", "Years 6–9", "Years 10–13"],
          spell: BRIT, money: { sym: "£", minor: "p", coins: [1, 2, 5, 10, 20, 50], step: 5, one: "a £1 coin" } },
    au: { name: "Australia", maths: "Maths", bands: ["Years 1–4", "Years 5–8", "Years 9–12"],
          spell: BRIT, money: { sym: "$", minor: "c", coins: [5, 10, 20, 50], step: 5, one: "a $1 coin" } },
    nz: { name: "New Zealand", maths: "Maths", bands: ["Years 2–5", "Years 6–9", "Years 10–13"],
          spell: BRIT, money: { sym: "$", minor: "c", coins: [10, 20, 50], step: 10, one: "a $1 coin" } },
    // India: CBSE / NCERT classes. Classes 1–4 learn Science and Geography together as EVS (Environmental Studies).
    in: { name: "India", maths: "Maths", bands: ["Classes 1–4", "Classes 5–8", "Classes 9–12"], board: "CBSE · NCERT", evs: true,
          spell: BRIT, money: { sym: "₹", minor: "", coins: [1, 2, 5, 10], step: 5, one: "a ₹100 note", whole: true, scale: 10 } }
  };
  const ORDER = ["in"];   // India site: one country
  const T = (str, vars) => (window.I18N ? window.I18N.t(str, vars) : str);
  const HI = () => !!(window.I18N && window.I18N.isHi());
  if (HI()) Object.assign(COUNTRIES.in, { name: "भारत", short: "भारत", maths: "गणित", bands: ["कक्षा 1–4", "कक्षा 5–8", "कक्षा 9–12"] });

  /* Small flags drawn in SVG (emoji flags do not show on Windows). Simplified, 3:2. */
  const starPts = (cx, cy, r, n = 5, inner = 0.45) => Array.from({ length: n * 2 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / n, rr = i % 2 ? r * inner : r;
    return (cx + Math.cos(a) * rr).toFixed(2) + "," + (cy + Math.sin(a) * rr).toFixed(2);
  }).join(" ");
  const JACK = '<rect width="30" height="20" fill="#012169"/><path d="M0,0L30,20M30,0L0,20" stroke="#fff" stroke-width="4"/><path d="M0,0L30,20M30,0L0,20" stroke="#C8102E" stroke-width="1.4"/><path d="M15,0V20M0,10H30" stroke="#fff" stroke-width="6"/><path d="M15,0V20M0,10H30" stroke="#C8102E" stroke-width="3.4"/>';
  const FLAG_SVG = {
    ca: '<rect width="30" height="20" fill="#fff"/><rect width="7.5" height="20" fill="#D52B1E"/><rect x="22.5" width="7.5" height="20" fill="#D52B1E"/><polygon fill="#D52B1E" points="15,4 16,6 17.3,5.6 16.8,8.4 18.6,7.2 19.2,8.2 20.6,7.9 20,9.8 21,10.4 18,12.6 18.3,13.6 15.4,13.2 15.4,15.6 14.6,15.6 14.6,13.2 11.7,13.6 12,12.6 9,10.4 10,9.8 9.4,7.9 10.8,8.2 11.4,7.2 13.2,8.4 12.7,5.6 14,6"/>',
    us: '<rect width="30" height="20" fill="#B22234"/>' + [1, 3, 5, 7, 9, 11].map((i) => `<rect y="${(i * 20 / 13).toFixed(2)}" width="30" height="${(20 / 13).toFixed(2)}" fill="#fff"/>`).join("") +
        '<rect width="12" height="10.77" fill="#3C3B6E"/>' + [0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => `<circle cx="${1.8 + c * 2.8}" cy="${2 + r * 3.3}" r="0.65" fill="#fff"/>`).join("")).join(""),
    uk: JACK,
    au: '<rect width="30" height="20" fill="#012169"/><g transform="scale(.5)">' + JACK + '</g>' +
        `<polygon fill="#fff" points="${starPts(7.5, 15, 2.4, 7)}"/>` + [[22.5, 16.8, 1.3], [19.2, 9.6, 1.2], [22.5, 4, 1.2], [26, 8.4, 1.2], [24, 11.4, 0.7]].map(([x, y, r]) => `<polygon fill="#fff" points="${starPts(x, y, r, 7)}"/>`).join(""),
    nz: '<rect width="30" height="20" fill="#012169"/><g transform="scale(.5)">' + JACK + '</g>' +
        [[22, 16, 1.6], [19, 9.4, 1.4], [25.4, 8.4, 1.4], [22, 4, 1.4]].map(([x, y, r]) => `<polygon fill="#C8102E" stroke="#fff" stroke-width=".5" points="${starPts(x, y, r)}"/>`).join(""),
    in: '<rect width="30" height="20" fill="#fff"/><rect width="30" height="6.67" fill="#FF9933"/><rect y="13.33" width="30" height="6.67" fill="#138808"/><circle cx="15" cy="10" r="2.6" fill="none" stroke="#000080" stroke-width=".55"/>' +
        Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 12; return `<line x1="${(15 - Math.cos(a) * 2.6).toFixed(2)}" y1="${(10 - Math.sin(a) * 2.6).toFixed(2)}" x2="${(15 + Math.cos(a) * 2.6).toFixed(2)}" y2="${(10 + Math.sin(a) * 2.6).toFixed(2)}" stroke="#000080" stroke-width=".25"/>`; }).join("")
  };
  const flag = (code) => (FLAG_SVG[code] ? `<svg class="flag" viewBox="0 0 30 20" role="img" aria-label="Flag of ${esc(COUNTRIES[code].name.replace(/^the /, ""))}">${FLAG_SVG[code]}</svg>` : "");
  const AGES = ["Ages 6–10", "Ages 10–14", "Ages 14–18"];
  const BAND_NAMES = ["Explorers", "Navigators", "Pioneers"];
  const SUBJECTS = ["maths", "science", "geography"];
  const PRAISE = ["Great thinking!", "Spot on!", "You got it!", "Nice work!", "Excellent!"];
  const ENCOURAGE = ["Good try!", "Nearly there!", "Nice effort!", "Keep going!"];

  /* ---------- small helpers ---------- */
  const mem = {};
  const store = {
    get(k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : (mem[k] || null); } catch (e) { return mem[k] || null; } },
    set(k, v) { mem[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  const $ = (sel) => document.querySelector(sel);
  const subjectLabel = (s, c, band) => (s === "maths" ? c.maths : T(c.evs && band === 0 ? "EVS · " + s[0].toUpperCase() + s.slice(1) : s[0].toUpperCase() + s.slice(1)));
  const fill = (str, code) => {
    const c = COUNTRIES[code];
    return String(str).replace(/\{(\w+)\}/g, (m, k) => (k === "country" ? c.name : c.spell[k] || m))
      .replace(/^the /, "The ");
  };
  const progressKey = (code, id) => `gfa:${code}:${id}`;
  const getStars = (code, id) => { const v = store.get(progressKey(code, id)); return Array.isArray(v) ? v : [0, 0, 0, 0, 0]; };

  function countryFromPage() {
    return "in";   // India site
    const h = (location.hash || "").replace("#", "").toLowerCase();
    if (COUNTRIES[h]) return h;
    const last = store.get("gfa:country");
    return COUNTRIES[last] ? last : null;
  }

  /* ---------- answer animations ----------
   * 5 celebrations for a right answer and 4 gentle, encouraging ones for a wrong answer.
   * They take turns in a shuffled order so the same one never plays twice in a row.
   * CSS only (transform and opacity), at most 14 small elements, removed after about 1.3 seconds. */
  const FX_RIGHT = ["confetti", "star", "thumbs", "sparkle", "rocket"];
  const FX_WRONG = ["bulb", "sprout", "bubble", "nudge"];
  const fxQueue = { right: [], wrong: [] };
  function nextFx(kind) {
    const pool = kind === "right" ? FX_RIGHT : FX_WRONG, q = fxQueue[kind];
    if (!q.length) { let n = shuffle(pool); if (n[0] === fxQueue[kind + "Last"]) n.push(n.shift()); q.push(...n); }
    return (fxQueue[kind + "Last"] = q.shift());
  }
  /* Animation setting: "full" or "calm". Calm follows the device's Reduce Motion setting by default, but it is
   * never silent: it still shows a picture and a kind message, using a soft fade instead of movement.
   * The player can switch with the button in the top bar. Sound is off until the player turns it on. */
  const osCalm = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const motion = () => store.get("gfa:motion") || (osCalm() ? "calm" : "full");
  const applyMotion = () => { document.documentElement.dataset.motion = motion(); };
  const calm = () => motion() === "calm";
  const soundOn = () => !!store.get("gfa:sound");
  let audio = null;
  function chime(kind) {
    if (!soundOn()) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const notes = { right: [523, 659, 784], wrong: [392, 440], win: [523, 659, 784, 1047], tap: [660] }[kind] || [440];
      notes.forEach((f, i) => {
        const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.11;
        o.type = "sine"; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
        o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + 0.25);
      });
    } catch (e) {}
  }
  const prefsHtml = () => `<span class="prefs">
      <button type="button" class="pref" data-pref="motion" aria-pressed="${!calm()}" title="${T("Switch between full and calm animations")}">✨ ${T(calm() ? "Animations: Calm" : "Animations: Full")}</button>
      <button type="button" class="pref" data-pref="sound" aria-pressed="${soundOn()}" title="${T("Turn sounds on or off")}">${soundOn() ? "🔊 " + T("Sound: On") : "🔇 " + T("Sound: Off")}</button></span>`;
  function bindPrefs(root) {
    root.querySelectorAll(".pref").forEach((b) => b.addEventListener("click", () => {
      if (b.dataset.pref === "motion") { store.set("gfa:motion", calm() ? "full" : "calm"); applyMotion(); }
      else { store.set("gfa:sound", !soundOn()); chime("tap"); }
      const fresh = document.createElement("span"); fresh.innerHTML = prefsHtml();
      const old = b.closest(".prefs"); old.replaceWith(fresh.firstChild); bindPrefs(root);
    }));
  }
  const RIGHT_WORDS = ["Yes!", "Brilliant!", "Super!", "Nailed it!", "Wow!"];
  function playFx(ok, host) {
    if (!host) return;
    chime(ok ? "right" : "wrong");
    let kind = nextFx(ok ? "right" : "wrong");
    if (calm() && (kind === "confetti" || kind === "sparkle" || kind === "rocket")) kind = "star";
    const layer = document.createElement("div");
    layer.className = "fx fx-" + kind;
    layer.setAttribute("aria-hidden", "true");
    const COLORS = ["var(--maths)", "var(--science)", "var(--geography)", "var(--star)", "var(--good)"];
    let html = "";
    if (kind === "confetti") {
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2, d = 90 + Math.random() * 70;
        html += `<i style="--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - 30}px;--r:${Math.random() * 540 - 270}deg;background:${COLORS[i % 5]}"></i>`;
      }
    } else if (kind === "sparkle") {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        html += `<b style="--dx:${Math.cos(a) * 110}px;--dy:${Math.sin(a) * 80}px">✨</b>`;
      }
    } else {
      const word = `<span>${T(RIGHT_WORDS[Math.floor(Math.random() * RIGHT_WORDS.length)])}</span>`;
      html = { star: "<b>⭐</b>" + word, thumbs: "<b>👍</b>" + word, rocket: "<b>🚀</b>", bulb: `<b>💡</b><span>${T("Learning moment")}</span>`,
               sprout: `<b>🌱</b><span>${T("Growing every try")}</span>`, bubble: `<b>💭</b><span>${T("Let's remember that one")}</span>`, nudge: `<b>🤔</b><span>${T("Good thinking, try the next one")}</span>` }[kind];
    }
    layer.innerHTML = html;
    host.appendChild(layer);
    setTimeout(() => layer.remove(), 1700);
  }
  /* A burst of confetti for big moments (level passed, game finished). Skipped in calm mode. */
  function celebrate(host) {
    if (!host || calm()) return;
    const layer = document.createElement("div");
    layer.className = "fx fx-confetti fx-big"; layer.setAttribute("aria-hidden", "true");
    const COLORS = ["var(--maths)", "var(--science)", "var(--geography)", "var(--star)", "var(--good)"];
    let html = "";
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2, d = 110 + Math.random() * 120;
      html += `<i style="--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - 60}px;--r:${Math.random() * 720 - 360}deg;background:${COLORS[i % 5]};animation-delay:${(i % 6) * 40}ms"></i>`;
    }
    layer.innerHTML = html; host.appendChild(layer);
    setTimeout(() => layer.remove(), 1800);
  }


  /* ---------- guiding arrows ----------
   * If the player does nothing for 10 seconds, bouncing arrows point at what to do next, with a short tip.
   * Each screen says what to point at with Guide.set(() => ({ els, text })). Any tap, key or scroll-wheel
   * hides the arrows and starts the 10 seconds again. */
  const Guide = (() => {
    const IDLE_MS = 10000;
    let timer = null, spec = null, layer = null, live = null;
    const visible = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    function clear() { if (layer) { layer.remove(); layer = null; } }
    function arm() { clearTimeout(timer); clear(); if (spec) timer = setTimeout(show, IDLE_MS); }
    function place() {
      if (!layer) return;
      const s = spec && spec();
      const els = s ? [...s.els].filter(Boolean).filter(visible).slice(0, 6) : [];
      if (!els.length) { clear(); return; }
      let html = "";
      els.forEach((el, n) => {
        const r = el.getBoundingClientRect(), x = r.left + window.scrollX, y = r.top + window.scrollY;
        // Point from the left when there is room, otherwise from inside the right edge.
        const fromLeft = els.length === 1 && r.left >= 56;   // a group of targets gets arrows inside their right edge
        const ax = fromLeft ? x - 50 : x + r.width - 54, ay = y + r.height / 2 - 20;
        html += `<span class="guide-arrow ${fromLeft ? "to-right" : "to-left"}" style="left:${ax}px;top:${ay}px;--d:${n * 120}ms">
          <svg viewBox="0 0 48 40" aria-hidden="true"><path d="M2 14h24V3l20 17-20 17V26H2z"/></svg></span>`;
      });
      // One target: the tip sits just above it. A group (answers, countries): the tip sits below the last one,
      // so it never covers the question.
      const r0 = els[0].getBoundingClientRect(), rl = els[els.length - 1].getBoundingClientRect();
      const tipTop = els.length > 1 ? rl.bottom + window.scrollY + 10 : r0.top + window.scrollY - 50;
      const tipLeft = Math.max(12, Math.min(r0.left + window.scrollX, document.documentElement.clientWidth - 260));
      html += `<span class="guide-tip" style="left:${tipLeft}px;top:${Math.max(8, tipTop)}px">👉 ${esc(s.text)}</span>`;
      if (layer.innerHTML) layer.classList.add("again");   // re-placed: don't replay the fade-in
      layer.innerHTML = html;
    }
    function show() {
      if (document.querySelector(".howto")) return arm();
      const s = spec && spec();
      if (!s) return;
      const els = [...s.els].filter(Boolean).filter(visible);
      if (!els.length) return;
      const r = els[0].getBoundingClientRect();
      if (r.top < 60 || r.bottom > window.innerHeight - 20) els[0].scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" });
      layer = document.createElement("div");
      layer.className = "guide-layer"; layer.setAttribute("aria-hidden", "true");
      document.body.appendChild(layer);
      place(); setTimeout(place, 450);
      if (!live) { live = document.createElement("div"); live.className = "sr-only"; live.setAttribute("aria-live", "polite"); document.body.appendChild(live); }
      live.textContent = s.text;   // already translated by the screen
    }
    if (typeof document !== "undefined") {   // the Live Quiz Arena server loads this file without a page
      ["pointerdown", "keydown", "wheel", "touchstart"].forEach((ev) => document.addEventListener(ev, arm, { passive: true, capture: true }));
      window.addEventListener("resize", () => place());
    }
    return { set(fn) { spec = fn; arm(); }, arm, clear };
  })();
  const q1 = (sel) => document.querySelector(sel);
  const qa = (sel) => [...document.querySelectorAll(sel)];

  /* ---------- how-to-play animation ----------
   * A 10-second animated walkthrough on the menu pages: pick a game, tap the right answer, clear the level,
   * the next level opens. Plays by itself on the first visit; the "How to play" button replays it. */
  function howTo() {
    if (document.querySelector(".howto")) return;
    const box = document.createElement("div");
    box.className = "howto";
    box.innerHTML = `
      <div class="howto-card" role="dialog" aria-modal="true" aria-labelledby="howto-title">
        <h2 id="howto-title">${T("How to play")}</h2>
        <div class="hs" data-scene="1" aria-hidden="true">
          <div class="hs-scene s1"><p class="hs-label">${T("Choose a game")}</p>
            <div class="hs-cards"><span class="hs-card">🪨<b>${T("Pebble Bridge")}</b></span><span class="hs-card target">🌻<b>${T("Seed to Sunflower")}</b></span><span class="hs-card">🪁<b>${T("Compass Kite")}</b></span></div></div>
          <div class="hs-scene s2"><p class="hs-label">${T("What does a sunflower grow from?")}</p>
            <div class="hs-opts"><span class="hs-opt">${T("A rock")}</span><span class="hs-opt target">${T("A seed")}</span><span class="hs-opt">${T("An egg")}</span><span class="hs-opt">${T("A leaf")}</span></div></div>
          <div class="hs-scene s3"><p class="hs-label">${T("Level 1 complete!")}</p>
            <div class="hs-stars"><b>★</b><b>★</b><b>★</b></div><p class="hs-small">${T("2 of 3 right clears a level")}</p></div>
          <div class="hs-scene s4"><p class="hs-label">${T("Level 2 is open!")}</p>
            <div class="hs-trail"><span class="hs-stone done">✓</span><span class="hs-line"></span><span class="hs-stone target"><i class="lock">🔒</i><i class="num">2</i></span><span class="hs-line"></span><span class="hs-stone locked">🔒</span></div></div>
          <span class="hs-cursor">👆</span>
        </div>
        <ol class="howto-steps">
          <li data-s="1"><b>1</b> ${T("Pick a game")}</li><li data-s="2"><b>2</b> ${T("Tap the right answer")}</li>
          <li data-s="3"><b>3</b> ${T("Get 2 of 3 right to clear the level")}</li><li data-s="4"><b>4</b> ${T("The next level opens. Keep going!")}</li>
        </ol>
        <div class="btn-row"><button class="btn" type="button" id="howto-again">↻ ${T("Watch again")}</button><button class="btn primary" type="button" id="howto-close">${T("Let's play!")}</button></div>
      </div>`;
    document.body.appendChild(box);
    Guide.clear();
    const stage = box.querySelector(".hs"), cursor = box.querySelector(".hs-cursor");
    let timers = [];
    const at = (ms, fn) => timers.push(setTimeout(fn, ms));
    const moveTo = (el) => {
      const a = stage.getBoundingClientRect(), b = el.getBoundingClientRect();
      cursor.style.transform = `translate(${b.left - a.left + b.width / 2 - 8}px, ${b.top - a.top + b.height / 2 - 4}px)`;
    };
    const scene = (n) => {
      stage.dataset.scene = n; stage.classList.remove("tapped");
      box.querySelectorAll(".howto-steps li").forEach((li) => li.classList.toggle("on", +li.dataset.s === n));
      box.querySelectorAll(".howto-steps li").forEach((li) => li.classList.toggle("past", +li.dataset.s < n));
    };
    const tap = () => { stage.classList.add("tapped"); chime("tap"); };
    function run() {
      timers.forEach(clearTimeout); timers = [];
      stage.classList.remove("tapped", "ended"); cursor.style.transform = "translate(260px, 170px)";
      scene(1);
      at(700, () => moveTo(box.querySelector(".s1 .target")));
      at(1700, tap);
      at(2700, () => { scene(2); cursor.style.transform = "translate(260px, 170px)"; });
      at(3300, () => moveTo(box.querySelector(".s2 .target")));
      at(4300, () => { tap(); chime("right"); });
      at(5500, () => { scene(3); chime("win"); });
      at(7600, () => { scene(4); cursor.style.transform = "translate(270px, 160px)"; });
      at(8400, () => moveTo(box.querySelector(".s4 .target")));
      at(9300, tap);
      at(10400, () => { stage.classList.add("ended"); box.querySelectorAll(".howto-steps li").forEach((li) => li.classList.add("past")); });
    }
    const close = () => { timers.forEach(clearTimeout); box.remove(); store.set("gfa:howto-seen", 1); Guide.arm(); };
    box.querySelector("#howto-again").addEventListener("click", run);
    box.querySelector("#howto-close").addEventListener("click", close);
    box.addEventListener("click", (e) => { if (e.target === box) close(); });
    box.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
    box.querySelector("#howto-close").focus({ preventScroll: true });
    run();
  }
  const howToButton = () => `<button type="button" class="btn howto-btn" id="howto-open">❓ ${T("How to play")}</button>`;
  function bindHowTo(root) {
    const b = root.querySelector("#howto-open"); if (b) b.addEventListener("click", howTo);
    if (!store.get("gfa:howto-seen")) setTimeout(howTo, 600);
  }

  /* ---------- visual hints ---------- */
  const HINTS = () => window.VISUAL_HINTS || [];
  function hintsFor(text) {
    const found = [];
    for (const [re, emo] of HINTS()) {
      const m = text.match(re);
      if (m && !found.some((f) => f.emo === emo)) found.push({ at: m.index, emo });
    }
    return found.sort((x, y) => x.at - y.at).slice(0, 3).map((f) => f.emo);
  }
  function optionIcon(text) {
    const t = text.trim();
    for (const [re, emo] of HINTS()) if (re.test(t)) return emo;
    return "";
  }
  const glyphs = (s) => (typeof Intl !== "undefined" && Intl.Segmenter ? [...new Intl.Segmenter().segment(s)].length : Array.from(s).length);
  const segs = (s) => (typeof Intl !== "undefined" && Intl.Segmenter ? [...new Intl.Segmenter().segment(s)].map((x) => x.segment) : Array.from(s));
  /* Things to count (pebbles, fruit, tens) are drawn one by one, in groups of five.
   * Each group of five has its own colour and a gap after it, so children can count in fives. */
  function countable(str, faded) {
    const g = segs(str);
    if (g.length < 2 || !g.every((x) => x === g[0])) return null;
    const kind = g[0] === "🪨" ? "peb" : g[0] === "🔟" ? "ten" : "emo";
    const name = kind === "peb" ? "pebbles" : kind === "ten" ? "tens" : "things";
    let html = "";
    for (let i = 0; i < g.length; i += 5) {
      html += `<span class="v-five c${(i / 5) % 5}">` + g.slice(i, i + 5).map((x, k) =>
        `<i class="v-${kind}" style="--i:${i + k}">${kind === "peb" ? "" : kind === "ten" ? "10" : esc(x)}</i>`).join("") + "</span>";
    }
    return `<span class="v-count${faded ? " v-gone" : ""}" role="img" aria-label="${g.length} ${name}${faded ? " taken away" : ""}">${html}</span>`;
  }
  function renderVisual(tokens, fallback) {
    const list = tokens && tokens.length ? tokens : [fallback];
    return list.map((t) => {
      const s = String(t);
      const many = countable(s.startsWith("f:") ? s.slice(2) : s, s.startsWith("f:"));
      if (many) return many;
      if (s === "🪨" || s === "f:🪨" || s === "🔟") { const k = s === "🔟" ? "ten" : "peb"; return `<span class="v-count${s[0] === "f" ? " v-gone" : ""}"><span class="v-five c0"><i class="v-${k}" style="--i:0">${k === "ten" ? "10" : ""}</i></span></span>`; }
      if (s.startsWith("op:")) return `<span class="v-op">${esc(s.slice(3))}</span>`;
      if (s.startsWith("p:")) return `<span class="v-pebble">${esc(s.slice(2))}</span>`;
      if (s.startsWith("coin:")) return `<span class="v-coin">${esc(s.slice(5))}</span>`;
      if (s.startsWith("tag:")) return `<span class="v-tag">${esc(s.slice(4))}</span>`;
      if (s.startsWith("f:")) return `<span class="v-emo v-faded${glyphs(s) > 3 ? " v-many" : ""}" title="taken away">${esc(s.slice(2))}</span>`;
      if (s.startsWith("bar:")) {
        const [n, d] = s.slice(4).split("/").map(Number);
        return `<span class="v-bar" role="img" aria-label="${n} out of ${d} parts">${Array.from({ length: d }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</span>`;
      }
      return `<span class="v-emo${glyphs(s) > 1 ? " v-many" : ""}">${esc(s)}</span>`;
    }).join("");
  }

  /* Extra questions for one country only (e.g. NCERT examples for India) join the level's pool. */
  const localPool = (gameId, levelIdx, code, src) => ((((src || window.LOCAL_QUESTIONS || {})[code] || {})[gameId] || {})[levelIdx] || []);
  /* Hindi: game titles and stories from GAMES_HI (js/question-bank-hi.js). */
  const gameText = (g) => (HI() && window.GAMES_HI && window.GAMES_HI[g.id] ? Object.assign({}, g, window.GAMES_HI[g.id]) : g);

  /* Turn one bank entry into { q, options[], correctIndex } with shuffled options. */
  /* twin: the English version of a Hindi question (same position in the bank). It keeps the like/stats key
   * the same in both languages and picks the picture hints, which are matched on English words. */
  const parts = (raw, code) => (Array.isArray(raw) ? raw : raw.by ? [raw.q, ...raw.by[code]] : [raw.q, raw.a, ...raw.w]);
  function buildQuestion(raw, code, twin) {
    let [q, a, ...w] = parts(raw, code);
    a = fill(a, code);
    const seen = new Set([a]), wrong = [];
    for (const x of w) { const t = fill(x, code); if (!seen.has(t)) { seen.add(t); wrong.push(t); } }
    // top up numeric questions if a generator produced duplicates
    const m = a.match(/^(\D*?)(-?\d+)(.*)$/);
    for (let d = 1; wrong.length < 3 && m && d < 20; d++) {
      for (const v of [+m[2] + d, +m[2] - d]) { const t = m[1] + v + m[3]; if (wrong.length < 3 && !seen.has(t)) { seen.add(t); wrong.push(t); } }
    }
    const options = shuffle([a, ...wrong.slice(0, 3)]);
    const text = fill(q, code);
    let visual = raw.v ? raw.v.map((t) => fill(t, code)) : hintsFor(text), icons = null;
    // key: a stable id for this question across countries and attempts (used by likes and the admin report)
    let key = raw.key || window.Empathy.hash(Array.isArray(raw) ? raw[0] : raw.q);
    if (twin) {
      const en = parts(twin, code), hi = parts(raw, code), map = {};
      hi.forEach((h, i) => { if (i > 0) map[fill(h, code)] = optionIcon(fill(en[i] || "", code)); });
      icons = options.map((o) => map[o] || "");
      if (!raw.v) visual = hintsFor(fill(en[0], code));
      key = twin.key || window.Empathy.hash(Array.isArray(twin) ? twin[0] : twin.q);
    }
    return { q: text, options, correct: options.indexOf(a), answer: a, visual, key, icons };
  }

  /* QUESTS (Hindi, Classes 5 and up): each level is a quest of up to QUIZZES short quizzes. The level's question pool
   * (English twins + Hindi-only extras from js/quests-hi.js) is split between the quizzes, so every quiz has its own
   * questions. Clearing QUEST_NEED quizzes opens the next level. Elsewhere a level is one quiz, as before. */
  function levelPool(gameId, levelIdx, code) {
    const level = window.QUESTION_BANK[gameId][levelIdx];
    if (level.gen) return null;
    const en = level.qs.concat(localPool(gameId, levelIdx, code));
    const hiLevel = HI() && window.QUESTION_BANK_HI && window.QUESTION_BANK_HI[gameId] ? window.QUESTION_BANK_HI[gameId][levelIdx] : null;
    if (!hiLevel || !hiLevel.qs) return en.map((r) => ({ raw: r }));
    const hi = hiLevel.qs.concat(localPool(gameId, levelIdx, code, window.LOCAL_QUESTIONS_HI));
    const extra = ((window.EXTRA_HI || {})[gameId] || {})[levelIdx] || [];
    return en.map((r, k) => (hi[k] ? { raw: hi[k], twin: r } : { raw: r })).concat(extra.map((x) => ({ raw: x })));
  }
  function quizCount(gameId, levelIdx, code) {
    const g = window.GAMES.find((x) => x.id === gameId);
    if (!HI() || !g || g.band < 1 || levelIdx >= LEVELS) return 1;
    const pool = levelPool(gameId, levelIdx, code);
    return pool ? Math.max(1, Math.min(QUIZZES, Math.floor(pool.length / QUESTIONS_PER_LEVEL))) : QUIZZES;
  }
  function drawLevel(gameId, levelIdx, code, quiz) {
    const level = window.QUESTION_BANK[gameId][levelIdx];
    const hiLevel = HI() && window.QUESTION_BANK_HI && window.QUESTION_BANK_HI[gameId] ? window.QUESTION_BANK_HI[gameId][levelIdx] : null;
    const out = [];
    if (level.gen) {
      const seen = new Set(), gen = hiLevel && hiLevel.gen ? hiLevel.gen : level.gen;
      for (let tries = 0; out.length < QUESTIONS_PER_LEVEL && tries < 50; tries++) {
        const g = gen(COUNTRIES[code]);
        if (seen.has(g.q)) continue;
        seen.add(g.q); out.push(buildQuestion({ q: g.q, a: String(g.a), w: g.w.map(String), v: g.v, key: "gen" }, code));
      }
    } else {
      let pool = levelPool(gameId, levelIdx, code);
      const n = quizCount(gameId, levelIdx, code);
      if (quiz != null && n > 1) pool = pool.filter((_, k) => k % n === quiz);
      for (const it of shuffle(pool).slice(0, QUESTIONS_PER_LEVEL)) out.push(buildQuestion(it.raw, code, it.twin));
    }
    return out;
  }

  /* Bonus levels (earned by giving feedback) mix questions from several main levels. */
  function drawMixed(gameId, from, count, code) {
    const out = [], seen = new Set();
    for (let tries = 0; out.length < count && tries < 60; tries++) {
      const l = from[tries % from.length];
      for (const q of drawLevel(gameId, l, code)) {
        if (!seen.has(q.q)) { seen.add(q.q); q.srcLevel = l; out.push(q); break; }
      }
    }
    return shuffle(out);
  }

  const starRow = (n, max = 3) => `<span class="stars" aria-label="${n} of ${max} stars">${Array.from({ length: n }, (_, k) => `<b style="--i:${k}">★</b>`).join("")}<span class="dim">${"★".repeat(max - n)}</span></span>`;

  function fonts() {
    if (document.querySelector("link[data-fonts]")) return;
    const l = document.createElement("link");
    l.rel = "stylesheet"; l.dataset.fonts = "1";
    l.href = "https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Nunito:wght@400;600;700;800&display=swap";
    document.head.appendChild(l);
  }

  /* ======================= COUNTRY SELECTOR (index.html) ======================= */
  function renderSelector(root) {
    fonts(); applyMotion();
    const last = store.get("gfa:country");
    const app = $("#app");
    app.innerHTML = `
      <header class="hero">
        <p class="eyebrow">${BRAND} · Free preview</p>
        <h1>Learn by playing.<br>Pick where you go to school.</h1>
        <p class="lede">18 free games in Maths, Science and Geography for every grade. Five levels each, new questions every time you play. No sign-up, no ads.</p>
        <div>${howToButton()}</div>
      </header>
      <section class="country-grid" aria-label="Choose your country">
        ${ORDER.map((k) => {
          const c = COUNTRIES[k];
          return `<a class="country-card" href="${root}countries/${k}.html#${k}">
              <span class="country-top">${flag(k)}<span class="country-code">${k.toUpperCase()}</span></span>
              <span class="country-name">${esc(c.short || c.name)}</span>
              <span class="country-sub">${c.bands[0]} to ${c.bands[2].replace(/^(Grades|Years|Classes) /, "")}${c.board ? " · " + c.board : ""}</span>
            </a>`;
        }).join("")}
      </section>
      ${last && COUNTRIES[last] ? `<p class="continue">Welcome back! <a href="${root}countries/${last}.html#${last}">Continue in ${flag(last)} ${esc(COUNTRIES[last].short || COUNTRIES[last].name)} →</a></p>` : ""}
      <footer class="foot">Your stars are saved on this device only. Nothing is sent anywhere.</footer>`;
    bindHowTo(app);
    Guide.set(() => ({ els: qa(".country-card"), text: "Tap your country to start" }));
  }


  /* ======================= LANGUAGE PICKER (index.html, India site) ======================= */
  function renderLangPicker() {
    fonts(); applyMotion();
    const chosen = store.get("gfa:lang");
    const app = $("#app");
    app.innerHTML = `
      <header class="hero lang-hero">
        <p class="eyebrow eyebrow-flag">${flag("in")} ${BRAND} · India · भारत · CBSE · NCERT</p>
        <h1>Choose your language<br><span lang="hi">अपनी भाषा चुनें</span></h1>
        <p class="lede">18 free games in Maths, Science and Geography for Classes 1 to 12. No sign-up, no ads.<br>
          <span lang="hi">कक्षा 1 से 12 के लिए गणित, विज्ञान और भूगोल के 18 मुफ़्त खेल। कोई साइन-अप नहीं, कोई विज्ञापन नहीं।</span></p>
      </header>
      <section class="lang-grid" aria-label="Language · भाषा">
        <a class="lang-card${chosen === "en" ? " chosen" : ""}" href="hub.html" data-lang="en" lang="en">
          <span class="lang-big" aria-hidden="true">Aa</span><span class="lang-name">English</span><span class="lang-sub">Play in English</span></a>
        <a class="lang-card${chosen === "hi" ? " chosen" : ""}" href="hub.html" data-lang="hi" lang="hi">
          <span class="lang-big" aria-hidden="true">अ</span><span class="lang-name">हिन्दी</span><span class="lang-sub">हिन्दी में खेलें</span></a>
      </section>
      ${chosen ? `<p class="continue">${chosen === "hi" ? "पिछली बार आपने हिन्दी चुनी थी।" : "Last time you chose English."}</p>` : ""}
      <footer class="foot">Your stars are saved on this device only. Nothing is sent anywhere.<br><span lang="hi">आपके सितारे केवल इसी डिवाइस पर सहेजे जाते हैं। कुछ भी कहीं नहीं भेजा जाता।</span></footer>`;
    app.querySelectorAll(".lang-card").forEach((a) => a.addEventListener("click", () => { window.I18N.set(a.dataset.lang); store.set("gfa:lang", a.dataset.lang); }));
    Guide.set(() => ({ els: qa(".lang-card"), text: "Tap a language · भाषा पर टैप करें" }));
  }

  /* ======================= COUNTRY HUB (countries/xx.html) ======================= */
  function renderHub(code) {
    fonts(); applyMotion();
    const c = COUNTRIES[code];
    store.set("gfa:country", code);
    Empathy.init(code);
    Empathy.log("hub_view");
    document.title = `${BRAND} · ${c.short || c.name}`;
    const app = $("#app");
    const bands = [0, 1, 2].map((b) => {
      const games = window.GAMES.filter((g) => g.band === b).sort((x, y) => SUBJECTS.indexOf(x.subject) - SUBJECTS.indexOf(y.subject));
      return `<section class="band">
        <div class="band-head"><h2>${c.bands[b]}</h2><span class="band-meta">${T(AGES[b])} · ${T(BAND_NAMES[b])}</span></div>
        <div class="game-grid">
          ${games.map((g) => {
            g = gameText(g);
            const s = getStars(code, g.id), total = s.reduce((x, y) => x + y, 0), done = s.filter((x) => x > 0).length;
            const bonusOpen = Empathy.bonusStatus(g.id).filter((b) => b.open).length;
            return `<a class="game-card subj-${g.subject}" href="games/${g.id}.html#${code}">
              <span class="game-icon" aria-hidden="true">${g.icon}</span>
              <span class="game-body">
                <span class="chip">${subjectLabel(g.subject, c, g.band)}</span>
                <span class="game-title">${esc(g.title)}</span>
                <span class="game-topic">${esc(g.topic)}</span>
                <span class="game-progress">${done ? T("Level {a} of {b}", { a: done, b: LEVELS }) + ` · ${total}★` : T("5 levels · Not started")}</span>
                <span class="game-bonus">🎁 ${bonusOpen ? T("{a} of {b} bonus levels open", { a: bonusOpen, b: Empathy.BONUS.length }) : T("{b} bonus levels to earn", { b: Empathy.BONUS.length })}</span>
              </span></a>`;
          }).join("")}
        </div></section>`;
    }).join("");
    app.innerHTML = `
      <nav class="topbar"><a href="index.html">← ${flag(code)} ${T("Change language")}</a>${prefsHtml()}<span class="topbar-brand">${BRAND}</span></nav>
      <header class="hub-head">
        <p class="eyebrow eyebrow-flag">${flag(code)} ${T("Free games for India")}${c.board ? " · " + c.board : ""}</p>
        <h1>${T("Choose a game")}</h1>
        <p class="lede">${T("Every game has 5 levels. Get {a} of {b} right to unlock the next one. Questions and answers are shuffled each time you play.", { a: PASS_MARK, b: QUESTIONS_PER_LEVEL })}</p>
        <div>${howToButton()}</div>
      </header>
      ${Empathy.hubStrip(code)}
      ${bands}
      <footer class="foot">${T(window.Account ? "Your stars are saved to your account, on every device." : "No sign-up needed. Stars are saved on this device only.")}${Empathy.privacyNote()}</footer>`;
    bindPrefs(app);
    Empathy.bindPrivacy(app, () => renderHub(code));
    bindHowTo(app);
    // Point at a game already started (to continue it), otherwise at the first game.
    Guide.set(() => {
      const cards = qa(".game-card");
      const started = cards.find((a) => { const id = a.getAttribute("href").split("/").pop().split(".")[0]; const st = getStars(code, id); return st.some((x) => x) && !st.every((x) => x); });
      return { els: [started || cards[0]], text: T(started ? "Tap to carry on with your game" : "Tap a game to play") };
    });
  }

  /* ======================= GAME (games/xx.html) ======================= */
  function startGame(gameId) {
    fonts(); applyMotion();
    const game = gameText(window.GAMES.find((g) => g.id === gameId));
    const code = countryFromPage();
    const app = $("#app");
    document.body.classList.add("subj-" + game.subject);
    document.title = game.title;
    if (!code) {
      app.innerHTML = `<div class="panel center"><h1>${esc(game.title)}</h1><p>First, tell us where you go to school so the questions match your country.</p>
        <a class="btn primary" href="../index.html">Choose your country</a></div>`;
      Guide.set(() => ({ els: [q1(".panel .btn")], text: "Tap here to choose your country" }));
      return;
    }
    const c = COUNTRIES[code];
    store.set("gfa:country", code);
    Empathy.init(code);
    Empathy.log("game_open", { g: gameId });
    const variant = Empathy.variant(code);
    const levels = HI() && window.QUESTION_BANK_HI && window.QUESTION_BANK_HI[gameId] ? window.QUESTION_BANK_HI[gameId] : window.QUESTION_BANK[gameId];
    const bonusKey = progressKey(code, gameId) + ":bonus";
    let bonusStars = store.get(bonusKey) || Empathy.BONUS.map(() => 0);
    const isBonus = (i) => i >= LEVELS;
    const levelName = (i) => (isBonus(i) ? T("Bonus: ") + Empathy.bonusName(i - LEVELS) : levels[i].name);
    const gameMeta = { kind: "game", g: gameId, label: game.title };
    let stars = getStars(code, gameId);
    let state = null;
    const hubLink = "../hub.html";
    // quests: quests[i][k] is true once quiz k of level i is cleared
    const QN = levels.map((_, i) => quizCount(gameId, i, code));
    const needOf = (i) => Math.min(QUEST_NEED, QN[i]);
    const questKey = progressKey(code, gameId) + ":quests";
    let quests = store.get(questKey) || [];
    levels.forEach((_, i) => { const a = quests[i] || []; quests[i] = Array.from({ length: QN[i] }, (_, k) => !!a[k]); if (QN[i] === 1 && stars[i]) quests[i][0] = true; });
    const doneOf = (i) => quests[i].filter(Boolean).length;
    const cleared = (i) => doneOf(i) >= needOf(i);
    const unlocked = (i) => i === 0 || cleared(i - 1);
    const nextQuiz = (i) => { const k = quests[i].indexOf(false); return k >= 0 ? k : Math.floor(Math.random() * QN[i]); };
    const isQuest = QN.some((n) => n > 1);

    const frame = (inner) => {
      app.innerHTML = `
        <nav class="topbar"><a href="${hubLink}">← ${T("All games")}</a>${prefsHtml()}<span class="topbar-brand">${flag(code)} ${subjectLabel(game.subject, c, game.band)} · ${c.bands[game.band]}</span></nav>
        <main class="game">${inner}</main>`;
      bindPrefs(app);
    };

    let justOpened = -1, streak = 0;
    function questBoard() {
      const all = QN.reduce((a, b) => a + b, 0), done = levels.reduce((a, _, i) => a + doneOf(i), 0);
      const cur = levels.findIndex((_, i) => unlocked(i) && doneOf(i) < QN[i]);
      return `<section class="quest-board" aria-label="${T("Quest map")}">
        <h2>🗺️ ${T("Quest map")}</h2>
        <div class="quest-stats">
          <span class="qs ok">✅ ${T("{n} quizzes done", { n: done })}</span>
          <span class="qs left">⏳ ${T("{n} left", { n: all - done })}</span>
          <span class="qs now">🚩 ${cur >= 0 ? T("Now: Level {n}", { n: cur + 1 }) : T("All quests complete!")}</span>
        </div>
        <div class="quest-bar big" aria-hidden="true"><i style="width:${Math.round((100 * done) / all)}%"></i></div>
        <p class="muted">${T("Each level has {q} quizzes of 3 questions. Get 2 right to clear a quiz. Clear {n} quizzes to open the next level.", { q: QUIZZES, n: QUEST_NEED })}</p>
      </section>`;
    }
    function showMap() {
      const total = stars.reduce((a, b) => a + b, 0);
      frame(`
        <header class="game-head">
          <span class="game-icon big" aria-hidden="true">${game.icon}</span>
          <div><h1>${esc(game.title)}</h1><p class="lede">${esc(game.story)}</p></div>
        </header>
        ${Empathy.clip(game)}
        ${isQuest ? questBoard() : ""}
        <div class="trail ${isQuest ? "quest-trail" : ""}" role="list">
          ${levels.map((lv, i) => {
            const open = unlocked(i);
            const fresh = open && !stars[i] && i === justOpened;
            const stone = `<button class="stone ${open ? "" : "locked"} ${cleared(i) ? "done" : ""} ${fresh ? "fresh" : ""}" role="listitem" data-level="${i}" ${open ? "" : "disabled"}>
              ${fresh ? `<span class="new-tag">${T("New!")}</span>` : ""}
              <span class="stone-num">${i + 1}</span>
              <span class="stone-name">${esc(lv.name)}</span>
              <span class="stone-stars">${open ? starRow(stars[i]) : T("Locked")}</span>
            </button>`;
            if (!isQuest) return stone;
            const d = doneOf(i), n = QN[i];
            return `<div class="quest ${open ? "" : "locked"} ${d === n ? "all" : ""}">
              ${stone}
              <div class="quest-bar" aria-hidden="true"><i style="width:${Math.round((100 * d) / n)}%"></i></div>
              <p class="quest-count">${T("{a} of {b} quizzes done · {c} left", { a: d, b: n, c: n - d })}</p>
              <div class="quest-pips">${quests[i].map((ok, k) => `<button class="pip ${ok ? "ok" : ""} ${open && !ok && k === quests[i].indexOf(false) ? "now" : ""}" data-level="${i}" data-quiz="${k}" ${open ? "" : "disabled"} aria-label="${T("Quiz {n}", { n: k + 1 })}${ok ? " ✓" : ""}">${ok ? "✓" : open ? k + 1 : "🔒"}</button>`).join("")}</div>
              ${open && !cleared(i) && i < LEVELS - 1 ? `<p class="quest-need">🔓 ${T("Clear {n} quizzes to open Level {l}", { n: needOf(i) - d, l: i + 2 })}</p>` : ""}
            </div>`;
          }).join("")}
        </div>
        <p class="note">${T("{a} of {b} stars collected. Replaying a level gives you new questions.", { a: total, b: LEVELS * 3 })}</p>
        <section class="bonus" aria-label="${T("Bonus levels")}">
          <h2>🎁 ${T("Bonus levels")}</h2>
          <p class="muted">${T("Earn these by telling us what you think. Tap 👍 or 👎 on questions, levels or the story. Both count the same! You have given {n} {t} in this game.", { n: Empathy.countFor(gameId), t: Empathy.version().token })}</p>
          <div class="trail">
            ${Empathy.bonusStatus(gameId).map((b) => `<button class="stone bonus-stone ${b.open ? "" : "locked"} ${bonusStars[b.i] ? "done" : ""}" data-level="${LEVELS + b.i}" ${b.open ? "" : "disabled"}>
              <span class="stone-num">${b.open ? "🎁" : "🔒"}</span>
              <span class="stone-name">${esc(Empathy.bonusName(b.i))}</span>
              <span class="stone-stars">${b.open ? starRow(bonusStars[b.i]) : `${T("{a} of {b}", { a: Math.min(b.have, b.need), b: b.need })} ${Empathy.version().token}`}</span>
            </button>`).join("")}
          </div>
        </section>
        <div class="panel game-vote">${Empathy.widget("g:" + gameId, gameMeta, { ask: T("Do you like this game?") })}</div>`);
      app.querySelectorAll(".stone:not(.locked)").forEach((b) => b.addEventListener("click", () => startLevel(+b.dataset.level)));
      app.querySelectorAll(".pip:not(:disabled)").forEach((b) => b.addEventListener("click", () => startLevel(+b.dataset.level, +b.dataset.quiz)));
      const refresh = (isNew) => { if (isNew && Empathy.bonusStatus(gameId).some((b) => b.open && b.have === b.need)) setTimeout(showMap, 900); };
      Empathy.bindClip(app, refresh, game);
      Empathy.bind(app, refresh);
      Guide.set(() => {
        const pip = q1(".pip.now");
        if (pip) return { els: [pip], text: T("Tap to play the next quiz") };
        const open = qa(".trail .stone:not(.locked):not(.bonus-stone)");
        const next = open.find((b) => !b.classList.contains("done")) || open[open.length - 1];
        return { els: [next], text: T("Tap Level {n} to play", { n: +next.dataset.level + 1 }) };
      });
    }

    function startLevel(i, quiz) {
      const b = isBonus(i) ? Empathy.BONUS[i - LEVELS] : null;
      if (!b && quiz == null) quiz = nextQuiz(i);
      const qs = b ? drawMixed(gameId, b.from, b.count, code) : drawLevel(gameId, i, code, quiz);
      const prev = lastResult[i];
      state = { level: i, quiz: b ? null : quiz, qs, idx: 0, score: 0, answered: false, done: false, pass: b ? b.pass : PASS_MARK };
      Empathy.log("level_start", { g: gameId, l: i, retry: prev === false ? 1 : prev === true ? 2 : 0 });
      showQuestion();
    }
    const lastResult = {}; // level -> passed? (to spot "tried again after a miss")
    // Number questions are made fresh each time, so each one gets its own suffix (each like counts),
    // and the admin report groups them back under the level's ":gen" item.
    const qItem = (q) => `q:${gameId}:${q.srcLevel != null ? q.srcLevel : state.level}:${q.key}${q.key === "gen" ? "~" + Empathy.hash(q.q) : ""}`;
    const qMeta = (q) => ({ kind: "question", g: gameId, l: q.srcLevel != null ? q.srcLevel : state.level,
      label: q.key === "gen" ? `${levelName(q.srcLevel != null ? q.srcLevel : state.level)} (number questions)` : q.q });
    /* Quitting mid-level is a key empathy signal: log where they stopped. */
    function quitIfPlaying(how) {
      if (state && !state.done) { state.done = true; Empathy.log("level_quit", { g: gameId, l: state.level, at: state.idx, how }); }
    }
    window.addEventListener("pagehide", () => quitIfPlaying("left"));

    function showQuestion() {
      const q = state.qs[state.idx];
      state.answered = false;
      state.shownAt = Date.now();
      frame(`
        <div class="play">
          <div class="play-meta">
            <span>${isBonus(state.level) ? "🎁 " + esc(levelName(state.level)) : `${T("Level {n}", { n: state.level + 1 })}: ${esc(levels[state.level].name)}${QN[state.level] > 1 ? ` · ${T("Quiz {a} of {b}", { a: state.quiz + 1, b: QN[state.level] })}` : ""}`}</span>
            <span class="dots" aria-label="${T("Question {a} of {b}", { a: state.idx + 1, b: state.qs.length })}">${state.qs.map((x, k) => `<i class="${k < state.idx ? (x.wasRight ? "past ok" : "past miss") : k === state.idx ? "now" : ""}"></i>`).join("")}</span>
          </div>
          <div class="streak-slot">${streak >= 2 ? `<span class="streak">🔥 ${T("{n} in a row!", { n: streak })}</span>` : ""}</div>
          <div class="visual" aria-hidden="true">${renderVisual(q.visual, game.icon)}</div>
          <h2 class="question">${esc(q.q)}</h2>
          <div class="options">
            ${q.options.map((o, k) => { const ic = q.icons ? q.icons[k] : optionIcon(o); return `<button class="option enter" style="--i:${k}" data-k="${k}"><span class="key">${"ABCD"[k]}</span>${ic ? `<span class="opt-ico" aria-hidden="true">${ic}</span>` : ""}<span>${esc(o)}</span></button>`; }).join("")}
          </div>
          <div class="feedback" aria-live="polite"></div>
        </div>`);
      app.querySelectorAll(".option").forEach((b) => b.addEventListener("click", () => answer(+b.dataset.k)));
      app.querySelector(".topbar a").addEventListener("click", () => quitIfPlaying("all-games"));
      const first = app.querySelector(".option"); if (first) first.focus({ preventScroll: true });
      Guide.set(() => ({ els: qa(".option:not(:disabled)"), text: T("Tap the answer you think is right") }));
    }

    function answer(k) {
      if (state.answered) return;
      state.answered = true;
      const q = state.qs[state.idx], ok = k === q.correct;
      if (ok) state.score++;
      streak = ok ? streak + 1 : 0;   // a streak just ends quietly: nothing is lost and nothing is said
      const dot = app.querySelector(".dots i.now"); if (dot) dot.classList.add(ok ? "ok" : "miss", "ping");
      const slot = app.querySelector(".streak-slot");
      if (slot) slot.innerHTML = streak >= 2 ? `<span class="streak pop">🔥 ${T("{n} in a row!", { n: streak })}</span>` : "";
      Empathy.log("answer", { g: gameId, l: state.level, item: qItem(q), ok: ok ? 1 : 0, ms: Date.now() - state.shownAt });
      app.querySelectorAll(".option").forEach((b, i) => {
        b.disabled = true;
        if (i === q.correct) b.classList.add("right", ok ? "pop" : "glow");
        else if (i === k) b.classList.add("wrong", "shake");
      });
      playFx(ok, app.querySelector(".play"));
      q.wasRight = ok;
      const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];
      const last = state.idx === state.qs.length - 1;
      $(".feedback").innerHTML = `
        <p class="${ok ? "good" : "soft"}">${ok ? T(pickOne(PRAISE)) : `${T(pickOne(ENCOURAGE))} ${T("The answer is")} <strong>${esc(q.answer)}</strong>.`}</p>
        <button class="btn primary" id="next">${T(last ? "See my stars" : "Next question")}</button>
        ${variant === "A" ? Empathy.widget(qItem(q), qMeta(q), { ask: T("Did you like this question?") }) : ""}`;
      Empathy.bind(app);
      $("#next").addEventListener("click", () => { if (last) showResult(); else { state.idx++; showQuestion(); } });
      $("#next").focus({ preventScroll: true });
      Guide.set(() => ({ els: [q1("#next")], text: T(last ? "Tap to see your stars" : "Tap for the next question") }));
    }

    function showResult() {
      const i = state.level, qn = state.qs.length, passed = state.score >= state.pass;
      state.done = true;
      lastResult[i] = passed;
      const wasCleared = !isBonus(i) && cleared(i);
      if (passed && !isBonus(i) && !quests[i][state.quiz]) { quests[i][state.quiz] = true; store.set(questKey, quests); }
      const wasNew = !isBonus(i) && !wasCleared && cleared(i);
      if (wasNew) justOpened = i + 1;
      const quest = !isBonus(i) && QN[i] > 1, moreQuiz = quest && doneOf(i) < QN[i];
      const earned = !passed ? 0 : state.score === qn ? 3 : isBonus(i) && state.score === state.pass ? 1 : 2;
      Empathy.log("level_end", { g: gameId, l: i, score: state.score, of: qn, pass: passed ? 1 : 0, stars: earned });
      if (isBonus(i)) { if (earned > bonusStars[i - LEVELS]) { bonusStars[i - LEVELS] = earned; store.set(bonusKey, bonusStars); } }
      else if (earned > stars[i]) { stars[i] = earned; store.set(progressKey(code, gameId), stars); }
      // Signed in through the site's server: save this attempt to the learner's account (portal/js/account.js).
      if (window.Account) window.Account.levelDone({ country: code, game: gameId, bonus: isBonus(i), level: isBonus(i) ? i - LEVELS : i, score: state.score, of: qn, stars: earned, quiz: isBonus(i) ? null : state.quiz, quizzes: isBonus(i) ? 1 : QN[i] });
      const allDone = levels.every((_, k) => cleared(k));
      if (passed && i === LEVELS - 1 && allDone && (wasNew || !quest)) return showFinish();
      // Variant B: one short review card at the end of the level, instead of a button under every question.
      const review = variant === "B" ? `<div class="review"><p class="review-head">${T("Quick review: tap 👍 or 👎 for any question (optional)")}</p>
          ${state.qs.map((q) => `<div class="review-q"><p><span aria-hidden="true">${q.wasRight ? "✅" : "💡"}</span> ${esc(q.q)}</p>${Empathy.widget(qItem(q), qMeta(q), { ask: "" })}</div>`).join("")}</div>` : "";
      frame(`
        <div class="panel center result">
          <p class="eyebrow">${isBonus(i) ? "🎁 " + esc(levelName(i)) : `${T("Level {n}", { n: i + 1 })} · ${esc(levels[i].name)}`}</p>
          <span class="result-hero ${passed ? "win" : "grow"}" aria-hidden="true">${passed ? (earned === 3 ? "🏆" : "🎉") : "🌱"}</span>
          <h2>${T(passed ? (earned === 3 ? "Perfect score!" : "Level complete!") : "So close! Every try grows your brain.")}</h2>
          <p class="big-stars reveal">${starRow(earned)}</p>
          ${wasNew && i < LEVELS - 1 ? `<p class="unlock-note">🔓 ${T("Level {n} is now open!", { n: i + 2 })}</p>` : ""}
          ${quest ? `<div class="quest-mini"><p>${T("Quiz {a} of {b}", { a: state.quiz + 1, b: QN[i] })} ${passed ? "✓" : ""} · ${T("{a} of {b} quizzes done · {c} left", { a: doneOf(i), b: QN[i], c: QN[i] - doneOf(i) })}</p>
            <div class="quest-pips small" aria-hidden="true">${quests[i].map((ok, k) => `<span class="pip ${ok ? "ok" : ""} ${k === state.quiz ? "now" : ""}">${ok ? "✓" : k + 1}</span>`).join("")}</div></div>` : ""}
          <p>${T("You got {a} of {b} right.", { a: state.score, b: qn })}${passed ? "" : " " + T(isBonus(i) ? "Get {n} right to earn stars. Each try brings new questions." : quest ? "Get {n} right to clear this quiz. Try again with new questions." : "Get {n} right to unlock the next level. Each try brings new questions.", { n: state.pass })}</p>
          ${Empathy.widget("l:" + gameId + ":" + i, { kind: "level", g: gameId, l: i, label: `${game.title} · ${levelName(i)}` }, { ask: T("Did you like this level?") })}
          ${review}
          <div class="btn-row">
            ${passed && moreQuiz ? `<button class="btn primary" id="go-quiz">${T("Next quiz")} →</button>` : ""}
            ${passed && !moreQuiz && i < LEVELS - 1 && unlocked(i + 1) ? `<button class="btn ${quest ? "" : "primary"}" id="go-next">${T("Level {n}", { n: i + 2 })} →</button>` : ""}
            ${passed && moreQuiz && unlocked(i + 1) && i < LEVELS - 1 ? `<button class="btn" id="go-next">${T("Level {n}", { n: i + 2 })} →</button>` : ""}
            <button class="btn ${passed ? "" : "primary"}" id="again">${T(passed ? "Play again" : "Try again")}</button>
            <button class="btn ghost" id="map">${T("Level map")}</button>
          </div>
        </div>`);
      if (passed) { celebrate(app.querySelector(".result")); chime("win"); }
      const n = $("#go-next"); if (n) n.addEventListener("click", () => startLevel(i + 1));
      const nq = $("#go-quiz"); if (nq) nq.addEventListener("click", () => startLevel(i));
      $("#again").addEventListener("click", () => startLevel(i, passed ? undefined : state.quiz));
      $("#map").addEventListener("click", showMap);
      Empathy.bind(app);
      Guide.set(() => (q1("#go-quiz") ? { els: [q1("#go-quiz")], text: T("Tap to play the next quiz") } : { els: [q1("#go-next") || q1("#again")], text: passed && i < LEVELS - 1 ? T("Tap to play Level {n}", { n: i + 2 }) : T(passed ? "Tap to play again with new questions" : "Tap to try again. You'll get new questions") }));
    }

    function showFinish() {
      const total = stars.reduce((a, b) => a + b, 0);
      frame(`
        <div class="panel center certificate">
          <p class="eyebrow">${BRAND} · ${T("Certificate of completion")}</p>
          <span class="game-icon big result-hero win" aria-hidden="true">${game.icon}</span>
          <h2>${T("You finished {g}!", { g: esc(game.title) })}</h2>
          <p class="big-stars">${T("{a} of {b}", { a: total, b: LEVELS * 3 })} ★</p>
          <p>${T("Skills you practised:")}</p>
          <ul class="skills">${levels.map((l) => `<li>${esc(l.name)}</li>`).join("")}</ul>
          ${Empathy.widget("g:" + gameId, gameMeta, { ask: T("Did you like this game?") })}
          <p class="muted">${T("Play again any time for a fresh set of questions. The full academy adds more levels, sandbox play and new topics. Ask a grown-up if you would like to join.")}</p>
          <div class="btn-row">
            <a class="btn primary" href="${hubLink}">${T("Try another game")}</a>
            <button class="btn" id="map">${T("Back to the levels")}</button>
          </div>
        </div>`);
      $("#map").addEventListener("click", showMap);
      Empathy.bind(app);
      Empathy.log("game_finish", { g: gameId });
      Guide.set(() => ({ els: [q1(".certificate .btn.primary")], text: T("Tap to try another game") }));
      celebrate(app.querySelector(".certificate")); chime("win");
    }

    document.addEventListener("keydown", (e) => {
      if (!state || state.answered) return;
      const k = "1234".indexOf(e.key) >= 0 ? "1234".indexOf(e.key) : "abcd".indexOf(e.key.toLowerCase());
      if (k >= 0 && document.querySelector(".option:not(:disabled)")) answer(k);
    });

    showMap();
  }

  window.Academy = { renderLangPicker, renderSelector, renderHub, startGame, COUNTRIES, ORDER, BRAND, LEVELS, flag, _drawLevel: drawLevel, _quizCount: quizCount };
})();
