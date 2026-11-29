/* EMPATHY TESTING — likes, engagement signals and feedback rewards.
 * -----------------------------------------------------------------
 * Privacy by design (COPPA, UK Children's Code / GDPR-K):
 *   - No names, emails, ages, locations or free text are ever collected. Kids only tap buttons.
 *   - Everything is stored in this browser (localStorage). Nothing is sent anywhere.
 *   - The device id is a random code made on this device. It is not linked to a person.
 *   - "Turn off" in the footer stops all logging on this device (likes still unlock bonus levels).
 * A test facilitator collects data by opening admin.html on the test device and pressing Export.
 *
 * Ethics rules for rewards (do not change without review):
 *   - A thumbs down earns exactly the same reward as a thumbs up. We reward honesty, not praise.
 *   - One vote per thing counts. Changing a vote never adds more.
 *   - Rewards never expire, nothing is lost, there are no timers or streaks.
 */
(function () {
  /* ---------- per-country versions ----------
   * Each country gets its own reward token, greeting and badge names, and its own A/B test split.
   * variants: which feedback designs run in that country. "A" = a like button under every question,
   * "B" = one short review card at the end of each level. force: set "A" or "B" to switch a whole country.
   * A facilitator can also add ?variant=A or ?variant=B to any page URL to pin this device. */
  const VERSIONS = {
    ca: { token: "🍁", tokenName: "maple leaves", greet: "Hey there, explorer!", variants: ["A", "B"], force: null,
          badges: ["Trail Helper", "Game Tester", "Junior Game Designer"] },
    us: { token: "🌟", tokenName: "bright sparks", greet: "Hi there, explorer!", variants: ["A", "B"], force: null,
          badges: ["Trail Helper", "Game Tester", "Junior Game Designer"] },
    uk: { token: "🌼", tokenName: "daisies", greet: "Hello, explorer!", variants: ["A", "B"], force: null,
          badges: ["Trail Helper", "Game Tester", "Junior Game Designer"] },
    au: { token: "🐚", tokenName: "shells", greet: "G'day, explorer!", variants: ["A", "B"], force: null,
          badges: ["Trail Helper", "Game Tester", "Junior Game Designer"] },
    nz: { token: "🪶", tokenName: "feathers", greet: "Kia ora, explorer!", variants: ["A", "B"], force: null,
          badges: ["Trail Helper", "Game Tester", "Junior Game Designer"] },
    in: { token: "🪷", tokenName: "lotus flowers", greet: "Namaste, explorer!", variants: ["A", "B"], force: null,
          badges: ["Trail Helper", "Game Tester", "Junior Game Designer"] }
  };
  const BADGE_AT = [5, 15, 30];          // total votes across all games for each badge
  const BONUS = [                        // feedback-earned bonus levels, per game
    { name: "Mixed Challenge", need: 3, from: [0, 1, 2, 3, 4], count: 5, pass: 3 },
    { name: "Master Round", need: 8, from: [3, 4], count: 5, pass: 3 }
  ];
  const REASONS = {
    up: ["Fun", "I learned something", "Nice pictures"],
    down: ["Too hard", "Too easy", "Confusing", "Boring"],
    downVideo: ["Too long", "Boring", "Confusing"]
  };
  const MAX_EVENTS = 5000;
  const T = (str, vars) => (window.I18N ? window.I18N.t(str, vars) : str);
  if (window.I18N && window.I18N.isHi()) Object.assign(VERSIONS.in, { tokenName: "कमल", greet: "नमस्ते, खोजी!", badges: ["राह साथी", "खेल परखी", "नन्हा खेल डिज़ाइनर"] });
  const bonusName = (i) => T(BONUS[i].name);
  const K = { ev: "gfa:ev", votes: "gfa:votes", dev: "gfa:dev", off: "gfa:logoff", variant: "gfa:variant", seq: "gfa:seq" };

  const mem = {};
  const store = {
    get(k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : (k in mem ? mem[k] : null); } catch (e) { return k in mem ? mem[k] : null; } },
    set(k, v) { mem[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { delete mem[k]; try { localStorage.removeItem(k); } catch (e) {} }
  };
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };

  function deviceId() {
    let d = store.get(K.dev);
    if (!d) { d = "d-" + Math.random().toString(36).slice(2, 8); store.set(K.dev, d); }
    return d;
  }
  let session = null;
  try { session = sessionStorage.getItem("gfa:sess"); } catch (e) {}
  if (!session) { session = "s-" + Math.random().toString(36).slice(2, 8); try { sessionStorage.setItem("gfa:sess", session); } catch (e) {} }

  let country = null;
  function version(code) { return VERSIONS[code || country] || VERSIONS.ca; }

  /* Sticky A/B assignment per device and country. */
  function variant(code) {
    code = code || country;
    const v = version(code);
    const url = (location.search.match(/[?&]variant=([AB])/i) || [])[1];
    const saved = store.get(K.variant) || {};
    if (url) { saved[code] = url.toUpperCase(); store.set(K.variant, saved); }
    if (v.force) return v.force;
    if (saved[code] && v.variants.includes(saved[code])) return saved[code];
    const pick = v.variants[parseInt(hash(deviceId() + code), 36) % v.variants.length];
    saved[code] = pick; store.set(K.variant, saved);
    return pick;
  }

  const loggingOn = () => !store.get(K.off);
  function log(type, data) {
    if (!loggingOn() || !country) return;
    const seq = (store.get(K.seq) || 0) + 1; store.set(K.seq, seq);
    const ev = Object.assign({ t: Date.now(), n: seq, d: deviceId(), s: session, c: country, x: variant(), e: type }, data || {});
    const all = store.get(K.ev) || [];
    all.push(ev);
    if (all.length > MAX_EVENTS) all.splice(0, all.length - MAX_EVENTS);
    store.set(K.ev, all);
  }

  /* ---------- votes ----------
   * item: stable id such as "q:fraction-forge:2:abc12" (question), "l:fraction-forge:2" (level),
   * "g:fraction-forge" (game), "v:fraction-forge" (story clip / video).
   * meta: { kind, g, l, label } — label is shown to the admin (question text etc.). */
  const votesKey = () => K.votes + ":" + country;
  const allVotes = () => store.get(votesKey()) || {};
  const getVote = (item) => allVotes()[item] || null;
  function vote(item, meta, v, reason) {
    const votes = allVotes(), prev = votes[item];
    const isNew = !prev;
    votes[item] = { v, r: reason || (prev && prev.v === v ? prev.r : null), g: meta.g, k: meta.kind, t: Date.now() };
    store.set(votesKey(), votes);
    log("vote", { item, k: meta.kind, g: meta.g, l: meta.l, label: meta.label, v, r: votes[item].r || null });
    return isNew;
  }
  const countFor = (gameId) => Object.values(allVotes()).filter((x) => !gameId || x.g === gameId).length;

  function bonusStatus(gameId) {
    const n = countFor(gameId);
    return BONUS.map((b, i) => ({ i, name: b.name, need: b.need, have: n, open: n >= b.need }));
  }
  function badge() {
    const n = countFor(), v = version();
    let got = -1; BADGE_AT.forEach((at, i) => { if (n >= at) got = i; });
    const next = BADGE_AT[got + 1];
    return { n, name: got >= 0 ? v.badges[got] : null, next, nextName: next ? v.badges[got + 1] : null };
  }

  /* ---------- the like / not-for-me widget ---------- */
  function widget(item, meta, opts) {
    opts = opts || {};
    const cur = getVote(item), v = version();
    const ask = opts.ask || T("Did you like this?");
    return `<div class="emp" data-item="${esc(item)}" data-meta="${esc(JSON.stringify(meta))}">
      <span class="emp-ask">${esc(ask)}</span>
      <span class="emp-btns" role="group" aria-label="${esc(ask)}">
        <button type="button" class="emp-b" data-v="1" aria-pressed="${cur && cur.v === 1}" aria-label="${T("I like this")}"><span aria-hidden="true">👍</span><span class="emp-l">${T("Like")}</span></button>
        <button type="button" class="emp-b" data-v="-1" aria-pressed="${cur && cur.v === -1}" aria-label="${T("Not for me")}"><span aria-hidden="true">👎</span><span class="emp-l">${T("Not for me")}</span></button>
      </span>
      <span class="emp-why" hidden></span>
      <span class="emp-earn" aria-live="polite">${cur ? `<span class="emp-done">${T("Thanks!")} ${v.token}</span>` : ""}</span>
    </div>`;
  }
  function reasonsFor(kind, v) { return v === 1 ? REASONS.up : kind === "video" ? REASONS.downVideo : REASONS.down; }

  /* Wire every widget inside root. onVote(isNew) lets the game refresh its bonus display. */
  function bind(root, onVote) {
    root.querySelectorAll(".emp:not([data-bound])").forEach((el) => {
      el.dataset.bound = "1";
      const item = el.dataset.item, meta = JSON.parse(el.dataset.meta);
      const why = el.querySelector(".emp-why"), earn = el.querySelector(".emp-earn");
      el.querySelectorAll(".emp-b").forEach((b) => b.addEventListener("click", () => {
        const val = +b.dataset.v;
        const isNew = vote(item, meta, val);
        el.querySelectorAll(".emp-b").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        const v = version();
        earn.innerHTML = isNew ? `<span class="emp-pop">+1 ${v.token}</span>` : `<span class="emp-done">${T("Changed. Thanks!")} ${v.token}</span>`;
        why.hidden = false;
        why.innerHTML = `<span class="emp-why-q">${T(val === 1 ? "What did you like?" : "What was wrong?")} <em>(${T("optional")})</em></span>` +
          reasonsFor(meta.kind, val).map((r) => `<button type="button" class="emp-chip" data-r="${esc(r)}">${esc(T(r))}</button>`).join("");
        why.querySelectorAll(".emp-chip").forEach((c) => c.addEventListener("click", () => {
          vote(item, meta, val, c.dataset.r);
          why.querySelectorAll(".emp-chip").forEach((x) => x.setAttribute("aria-pressed", String(x === c)));
        }));
        if (onVote) onVote(isNew);
      }));
    });
  }

  /* ---------- story clip / video ----------
   * If a game has video: { src: "videos/x.mp4", poster: "..." } in games.js, a real <video> is used and
   * play, finish and skip are logged. Otherwise a short animated story card plays (CSS only, ~6 s). */
  function clipScenes(game) {
    const topic = game.topic.charAt(0).toLowerCase() + game.topic.slice(1);
    const cast = game.cast || [game.icon];
    return [
      { icons: cast, text: game.story, how: "walk" },
      { icons: ["❓", "❓", "❓"], text: T("Your job: answer 3 questions in each level, all about {t}.", { t: window.I18N && window.I18N.isHi() ? game.topic : topic }), how: "drop" },
      { icons: ["⭐", "⭐", "🔓"], text: T("Get 2 right to open the next level. Missed one? Try again with brand new questions!"), how: "pop" },
      { icons: ["👍", "👎", "🎁"], text: T("Tap 👍 or 👎 to tell us what you think and earn bonus levels."), how: "pop" },
      { icons: [game.icon, "🚀"], text: T("Ready? Tap Level 1 to start!"), how: "launch" }
    ];
  }
  const SCENE_MS = 2600;
  function clip(game) {
    const item = "v:" + game.id, n = clipScenes(game).length;
    const body = game.video && game.video.src
      ? `<video class="clip-video" controls preload="none" playsinline ${game.video.poster ? `poster="${esc(game.video.poster)}"` : ""} src="${esc(game.video.src)}"></video>`
      : `<div class="clip-stage" data-clip="stage" role="button" tabindex="0" aria-label="${T("Play the story")}">
           <div class="clip-icons" aria-hidden="true"><i class="clip-poster">${game.icon}</i></div>
           <p class="clip-text" aria-live="polite">${esc(game.story)}</p>
           <div class="clip-bar" aria-hidden="true">${"<i></i>".repeat(n)}</div>
         </div>
         <div class="btn-row"><button type="button" class="btn primary" data-clip="play">▶ ${T("Play the story")}</button></div>`;
    return `<section class="clip" data-clip-item="${item}">
      <h2 class="clip-title">🎬 ${T("Story clip")} <span class="clip-len">${T("{n} seconds", { n: Math.round(n * SCENE_MS / 1000) })}</span></h2>${body}
      ${widget(item, { kind: "video", g: game.id, label: game.title + " story clip" }, { ask: T("Did you like the story?") })}
    </section>`;
  }
  /* The story plays as 5 short scenes. Scenes are swapped by script, so the story always plays, even when
   * the device has animations turned down (then each scene fades in instead of moving). */
  function bindClip(root, onVote, game) {
    const sec = root.querySelector(".clip"); if (!sec) return;
    const item = sec.dataset.clipItem, g = item.slice(2);
    const vid = sec.querySelector("video");
    let started = false, finished = false;
    if (vid) {
      vid.addEventListener("play", () => { if (!started) { started = true; log("video_play", { item, g }); } });
      vid.addEventListener("ended", () => { finished = true; log("video_done", { item, g }); });
      window.addEventListener("pagehide", () => { if (started && !finished) log("video_skip", { item, g, at: Math.round(vid.currentTime) }); }, { once: true });
    } else {
      const btn = sec.querySelector("[data-clip=play]"), stage = sec.querySelector(".clip-stage");
      const icons = stage.querySelector(".clip-icons"), text = stage.querySelector(".clip-text"), bars = stage.querySelectorAll(".clip-bar i");
      const scenes = clipScenes(game);
      let timer = null, playing = false;
      const show = (k) => {
        const sc = scenes[k];
        icons.className = "clip-icons how-" + sc.how;
        icons.innerHTML = sc.icons.map((ic, i) => `<i style="--i:${i}">${ic}</i>`).join("");
        text.textContent = sc.text;
        text.classList.remove("in"); void text.offsetWidth; text.classList.add("in");
        bars.forEach((b, i) => { b.className = i < k ? "done" : i === k ? "now" : ""; });
      };
      const play = () => {
        if (playing) return;
        playing = true; started = true; finished = false;
        log("video_play", { item, g });
        btn.disabled = true; btn.textContent = T("Playing…");
        stage.classList.add("playing");
        let k = 0; show(0);
        timer = setInterval(() => {
          k++;
          if (k < scenes.length) return show(k);
          clearInterval(timer); playing = false; finished = true;
          log("video_done", { item, g });
          bars.forEach((b) => { b.className = "done"; });
          btn.disabled = false; btn.textContent = "▶ " + T("Play again");
          stage.classList.remove("playing");
        }, SCENE_MS);
      };
      btn.addEventListener("click", play);
      stage.addEventListener("click", play);
      stage.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); play(); } });
      window.addEventListener("pagehide", () => { if (playing) log("video_skip", { item, g }); }, { once: true });
    }
    bind(sec, onVote);
  }

  /* ---------- hub strip: rewards + privacy note ---------- */
  function hubStrip(code) {
    const v = version(code), b = badge();
    return `<section class="helper" aria-label="${T("Your helper rewards")}">
      <div class="helper-main">
        <span class="helper-token" aria-hidden="true">${v.token}</span>
        <div><p class="helper-title">${esc(v.greet)} ${T("You have {n} {name}.", { n: b.n, name: esc(v.tokenName) })}</p>
        <p class="muted">${T("Tap 👍 or 👎 while you play to tell us what you think. Every honest answer counts the same, and each game gives you bonus levels: 3 {t} opens the {a}, 8 {t} opens the {b}.", { t: v.token, a: bonusName(0), b: bonusName(1) })}</p></div>
      </div>
      <p class="helper-badge">${b.name ? `🏅 ${esc(b.name)}` : "🏅 " + T("First badge")}${b.next ? " · " + T("{n} more for {name}", { n: b.next - b.n, name: esc(b.nextName) }) : " · " + T("All badges earned!")}</p>
    </section>`;
  }
  function privacyNote() {
    const on = loggingOn();
    return `<p class="privacy">${T("Your taps and likes help us make better games. They stay on this device and are never sent anywhere. No names are ever asked for.")}
      <button type="button" class="linkish" id="emp-toggle">${T(on ? "Stop saving my taps" : "Start saving my taps again")}</button></p>`;
  }
  function bindPrivacy(root, rerender) {
    const t = root.querySelector("#emp-toggle"); if (!t) return;
    t.addEventListener("click", () => { if (loggingOn()) store.set(K.off, true); else store.del(K.off); rerender(); });
  }

  /* ---------- admin helpers ---------- */
  function exportData() {
    return { format: "gfa-empathy-v1", exported: new Date().toISOString(), device: deviceId(), events: store.get(K.ev) || [] };
  }
  function clearData() { store.del(K.ev); store.del(K.seq); }

  window.Empathy = {
    VERSIONS, BONUS, BADGE_AT, REASONS,
    init(code) { country = code; variant(code); },
    bonusName, variant, version, log, vote, getVote, countFor, bonusStatus, badge, hash,
    widget, bind, clip, bindClip, hubStrip, privacyNote, bindPrivacy, loggingOn,
    exportData, clearData, deviceId
  };
})();
