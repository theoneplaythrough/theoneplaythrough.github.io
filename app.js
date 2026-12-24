(function () {
  const games = window.GAMES || [];
  const SOCIAL = [
    { name: "YouTube", url: "https://www.youtube.com/@theoneplaythrough",
      icon: '<path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.7 15.1V8.9l5.8 3.1z"/>' },
    { name: "X", url: "https://x.com/OnePlayThrough",
      icon: '<path d="M18.2 2.3h3.4l-7.4 8.4 8.7 11.5h-6.8l-5.3-7-6.1 7H1.3l7.9-9L.8 2.3h7l4.8 6.4zm-1.2 17.9h1.9L7.1 4.2h-2z"/>' },
    { name: "Instagram", url: "https://www.instagram.com/theoneplaythrough",
      icon: '<path d="M12 2.2c3.2 0 3.6 0 4.8.1 3.3.1 4.8 1.7 4.9 4.9.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 3.2-1.7 4.8-4.9 4.9-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-3.3-.1-4.8-1.7-4.9-4.9C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8C2.4 3.9 4 2.4 7.2 2.3 8.4 2.2 8.8 2.2 12 2.2zm0 4.7a5.1 5.1 0 1 0 0 10.2 5.1 5.1 0 0 0 0-10.2zm0 8.4a3.3 3.3 0 1 1 0-6.6 3.3 3.3 0 0 1 0 6.6zm5.3-9.8a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z"/>' },
    { name: "TikTok", url: "https://www.tiktok.com/@theoneplaythrough",
      icon: '<path d="M19.6 6.7a4.8 4.8 0 0 1-3.8-4.2V2h-3.4v13.6a2.9 2.9 0 1 1-2-2.7V9.4a6.3 6.3 0 1 0 5.4 6.2V8.7a8.2 8.2 0 0 0 4.8 1.5V6.8z"/>' },
  ];

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const thumb = (id, q) => `https://i.ytimg.com/vi/${id}/${q || "maxresdefault"}.jpg`;
  const watch = (v, g) => `https://www.youtube.com/watch?v=${v.id}` + (g.playlist ? `&list=${g.playlist}` : "");
  const fmt = (s) => { if (!s) return ""; const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? `${h}h ${String(m).padStart(2, "0")}m` : `${m} min`; };
  const quality = (g) => { const m = (g.videos[0] && g.videos[0].title.match(/4K\s*\d+\s*FPS/i)) || null; return m ? m[0].replace(/\s+/g, " ").toUpperCase().replace("FPS", " FPS").replace("  ", " ") : "4K"; };
  const total = (g) => g.videos.reduce((a, v) => a + (v.duration || 0), 0);

  // fallback to a smaller thumbnail when maxres does not exist
  window.thumbFallback = (img) => { if (!img.dataset.fb) { img.dataset.fb = 1; img.src = img.src.replace("maxresdefault", "hqdefault"); } };

  const socialHtml = SOCIAL.map((s) => `<a href="${s.url}" target="_blank" rel="noopener" aria-label="${s.name}" title="${s.name}"><svg viewBox="0 0 24 24">${s.icon}</svg></a>`).join("");
  $("social-top").innerHTML = socialHtml;
  $("social-foot").innerHTML = socialHtml;
  $("pl-social").innerHTML = '<span class="muted">Follow</span>' + SOCIAL.map((s) =>
    `<a href="${s.url}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24">${s.icon}</svg>${s.name}</a>`).join("");
  const DETAILS = window.DETAILS || {};
  const linkify = (t) => esc(t).replace(/https?:\/\/[^\s<]+/g, (u) => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);

  // stats
  const secs = games.reduce((a, g) => a + total(g), 0);
  $("stat-games").textContent = games.length;
  $("stat-parts").textContent = games.reduce((a, g) => a + g.videos.length, 0);
  $("stat-hours").textContent = Math.round(secs / 3600) + "+";

  // hero mosaic of the latest games
  $("hero-bg").innerHTML = games.slice(0, 8).map((g) => `<img src="${thumb(g.videos[0].id, "hqdefault")}" alt="" loading="lazy">`).join("");

  const views = (n) => n >= 1e6 ? (n / 1e6).toFixed(1).replace(".0", "") + "M" : n >= 1e3 ? (n / 1e3).toFixed(1).replace(".0", "") + "K" : String(n);

  // ---------- watch progress (saved in this browser only) ----------
  const PKEY = "top-progress-v1";
  let PROG = {};
  try { PROG = JSON.parse(localStorage.getItem(PKEY)) || {}; } catch (e) { PROG = {}; }
  const durOf = {};
  games.forEach((g) => g.videos.forEach((v) => { durOf[v.id] = v.duration; }));
  const frac = (id) => { const p = PROG[id]; if (!p) return 0; const d = p.d || durOf[id]; return d ? Math.min(1, p.t / d) : 0; };
  const done = (id) => frac(id) >= 0.92;
  const pbar = (id) => `<b class="prog" data-pid="${id}"><s></s></b>`;
  function saveProg(id, t, d) {
    if (!id || !d) return;
    try { PROG = JSON.parse(localStorage.getItem(PKEY)) || PROG; } catch (e) { /* keep in-memory copy */ }
    PROG[id] = { t: Math.round(t), d: Math.round(d), at: Date.now() };
    try { localStorage.setItem(PKEY, JSON.stringify(PROG)); } catch (e) { /* storage full or blocked */ }
  }
  function refreshBars() {
    document.querySelectorAll("[data-pid]").forEach((b) => {
      const f = frac(b.dataset.pid);
      b.style.display = f > 0.01 ? "" : "none";
      b.firstChild.style.width = (f * 100).toFixed(1) + "%";
    });
    document.querySelectorAll("[data-gid]").forEach((el) => {
      const g = games[+el.dataset.gid];
      const n = g.videos.filter((v) => done(v.id)).length;
      const any = g.videos.some((v) => frac(v.id) > 0.01);
      if (el.classList.contains("gprog")) { el.style.display = any ? "" : "none"; el.firstChild.style.width = (n / g.videos.length * 100) + "%"; }
      else { el.textContent = any ? `${n}/${g.videos.length} watched` : ""; }
    });
  }

  // cards
  $("grid").innerHTML = games.map((g, i) => `
    <article class="card" data-i="${i}" data-name="${esc(g.name.toLowerCase())}" tabindex="0" role="button" aria-label="${esc(g.name)}">
      <div class="thumb">
        <img src="${thumb(g.videos[0].id)}" alt="" loading="lazy" onerror="thumbFallback(this)">
        ${i < 2 ? '<span class="tag new">New</span>' : ""}
        <span class="play">▶</span>
        <b class="prog gprog" data-gid="${i}"><s></s></b>
      </div>
      <div class="body">
        <h3>${esc(g.name)}</h3>
        <span class="watched" data-gid="${i}"></span>
        <div class="strip">${g.videos.slice(1, 5).map((v, k, arr) => `<span><img src="${thumb(v.id, "mqdefault")}" alt="" loading="lazy">${k === arr.length - 1 && g.videos.length > 5 ? `<b>+${g.videos.length - 5}</b>` : ""}</span>`).join("")}</div>
        <p class="muted">${g.videos.length} parts · ${fmt(total(g))} <span class="q">${esc(quality(g))}</span></p>
      </div>
    </article>`).join("");

  // dialog
  const dlg = $("game-dialog");
  function open(i) {
    const g = games[i];
    $("dlg-title").textContent = g.name;
    $("dlg-meta").textContent = `${g.videos.length} parts · ${fmt(total(g))} · ${quality(g)} · No commentary`;
    $("dlg-thumb").src = thumb(g.videos[0].id);
    $("dlg-thumb").onerror = function () { thumbFallback(this); };
    // continue at the first unfinished part you started, else from Part 1
    let startK = 0;
    if (g.videos.some((v) => frac(v.id) > 0.01)) {
      const last = g.videos.reduce((best, v, k) => (PROG[v.id] && (best < 0 || PROG[v.id].at > PROG[g.videos[best].id].at) ? k : best), -1);
      startK = done(g.videos[last].id) ? Math.min(last + 1, g.videos.length - 1) : last;
    }
    $("dlg-play").textContent = startK ? `▶ Continue ${g.videos[startK].label}` : "▶ Play from Part 1";
    $("dlg-play").onclick = () => { dlg.close(); play(g.videos, startK, g.name); };
    $("dlg-parts").innerHTML = g.videos.map((v, k) => `
      <li><a href="${watch(v, g)}" data-k="${k}">
        <span class="thumbwrap"><img src="${thumb(v.id, "mqdefault")}" alt="" loading="lazy">${pbar(v.id)}</span>
        <span class="pl">${esc(v.label)}${done(v.id) ? ' <span class="seen">✓ Watched</span>' : ""}</span>
        <span class="pd muted">${fmt(v.duration)}</span>
      </a></li>`).join("");
    refreshBars();
    $("dlg-parts").onclick = (e) => { const a = e.target.closest("a[data-k]"); if (!a) return; e.preventDefault(); dlg.close(); play(g.videos, +a.dataset.k, g.name); };
    dlg.showModal();
    dlg.querySelector(".dlg").scrollTop = 0;
  }

  // ---------- on-site player (official YouTube embed, so plays count as YouTube views) ----------
  const pdlg = $("player-dialog");
  let ytPlayer = null, ytReady = null, queue = [], pos = 0;
  function loadYT() {
    if (!ytReady) ytReady = new Promise((res) => {
      window.onYouTubeIframeAPIReady = res;
      const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; document.head.appendChild(s);
    });
    return ytReady;
  }
  function renderQueue() {
    const v = queue[pos];
    $("pl-title").textContent = v.title;
    const det = DETAILS[v.id] || {};
    $("pl-desc").hidden = !det.d;
    $("pl-desc-text").innerHTML = linkify(det.d || "");
    $("pl-desc").classList.remove("open");
    $("pl-more").textContent = "Show more";
    $("pl-prev").disabled = pos === 0;
    $("pl-next").disabled = pos === queue.length - 1;
    $("pl-count").textContent = queue.length > 1 ? `${pos + 1} / ${queue.length}` : "";
    $("pl-list").innerHTML = queue.map((q, k) => `
      <li class="${k === pos ? "now" : ""}"><button data-k="${k}">
        <span class="thumbwrap"><img src="${thumb(q.id, "mqdefault")}" alt="" loading="lazy">${q.duration ? `<em>${fmt(q.duration)}</em>` : ""}${(DETAILS[q.id] || {}).age ? '<i title="Age-restricted: plays on YouTube">18+</i>' : ""}${pbar(q.id)}</span>
        <span class="qt"><strong>${esc(q.label || q.title)}</strong><span class="muted">${k === pos ? "▶ Now playing" : esc(q.sub || "")}</span></span>
      </button></li>`).join("");
    refreshBars();
    const now = $("pl-list").querySelector(".now");
    if (now) now.scrollIntoView({ block: "nearest" });
  }
  async function go(k) {
    pos = k; renderQueue();
    await loadYT();
    // resume where you left off (unless (almost) finished)
    const p = PROG[queue[pos].id];
    const start = p && !done(queue[pos].id) && p.t > 10 ? p.t - 3 : 0;
    if (ytPlayer) { ytPlayer.loadVideoById({ videoId: queue[pos].id, startSeconds: start }); return; }
    ytPlayer = new YT.Player("yt", {
      videoId: queue[pos].id,
      playerVars: { autoplay: 1, rel: 0, playsinline: 1, modestbranding: 1, start: Math.floor(start) },
      events: { onStateChange: (e) => {
        if (e.data === YT.PlayerState.ENDED) {
          const v = queue[pos]; saveProg(v.id, ytPlayer.getDuration(), ytPlayer.getDuration()); refreshBars();
          if ($("pl-auto").checked && pos < queue.length - 1) go(pos + 1);
        }
      } },
    });
  }
  // save progress every 5 s while playing
  function tickProgress() {
    if (!ytPlayer || !ytPlayer.getPlayerState || ytPlayer.getPlayerState() !== YT.PlayerState.PLAYING) return;
    const data = ytPlayer.getVideoData ? ytPlayer.getVideoData() : {};
    const id = data.video_id || (queue[pos] && queue[pos].id);
    saveProg(id, ytPlayer.getCurrentTime(), ytPlayer.getDuration());
    const b = document.querySelector(`#pl-list [data-pid="${id}"]`);
    if (b) { b.style.display = ""; b.firstChild.style.width = (frac(id) * 100).toFixed(1) + "%"; }
  }
  setInterval(tickProgress, 5000);
  // videos: [{id,title,label,duration}], name: series name shown above the title
  function play(videos, k, name) {
    queue = videos.map((v) => ({ ...v, sub: name }));
    $("pl-game").textContent = name || "";
    pdlg.classList.toggle("vertical", name === "Shorts");
    pdlg.showModal();
    go(k);
  }
  $("pl-more").addEventListener("click", () => { const o = $("pl-desc").classList.toggle("open"); $("pl-more").textContent = o ? "Show less" : "Show more"; });
  $("pl-list").addEventListener("click", (e) => { const b = e.target.closest("button[data-k]"); if (b) go(+b.dataset.k); });
  $("pl-prev").addEventListener("click", () => pos > 0 && go(pos - 1));
  $("pl-next").addEventListener("click", () => pos < queue.length - 1 && go(pos + 1));
  pdlg.addEventListener("close", () => { tickProgress(); if (ytPlayer && ytPlayer.stopVideo) ytPlayer.stopVideo(); refreshBars(); });
  $("pl-close").addEventListener("click", () => pdlg.close());
  pdlg.addEventListener("click", (e) => { if (e.target === pdlg) pdlg.close(); });
  const gameOf = (id) => games.find((g) => g.videos.some((v) => v.id === id));
  $("grid").addEventListener("click", (e) => { const c = e.target.closest(".card"); if (c) open(+c.dataset.i); });
  $("grid").addEventListener("keydown", (e) => { const c = e.target.closest(".card"); if (c && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); open(+c.dataset.i); } });
  $("dlg-close").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });

  // most popular
  $("popular").innerHTML = (window.POPULAR || []).map((v, i) => `
    <li><a href="${watch(v, v)}" target="_blank" rel="noopener">
      <span class="rank">${i + 1}</span>
      <span class="thumbwrap"><img src="${thumb(v.id, "mqdefault")}" alt="" loading="lazy">${pbar(v.id)}</span>
      <span class="pinfo"><strong>${esc(v.game || v.title)}</strong><span>${esc(v.game ? v.label : "")}</span></span>
      <span class="pviews"><strong>${views(v.views)}</strong> views<br><span class="muted">${fmt(v.duration)}</span></span>
    </a></li>`).join("");

  // shorts
  $("shorts").innerHTML = (window.SHORTS || []).map((s) => `
    <a class="short" href="https://www.youtube.com/shorts/${s.id}" target="_blank" rel="noopener" data-name="${esc(s.title.toLowerCase())}">
      <img src="${thumb(s.id, "hqdefault")}" alt="" loading="lazy">
      <span>${esc(s.title)}</span>
    </a>`).join("");

  // playlists: one horizontal row per game
  $("rows").innerHTML = games.map((g, i) => `
    <div class="row" data-i="${i}" data-name="${esc(g.name.toLowerCase())}">
      <div class="row-head">
        <h3>${esc(g.name)}</h3>
        <span class="muted">${g.videos.length} parts · ${fmt(total(g))}</span>
        <button class="btn primary small" data-k="0">▶ Play all</button>
        <span class="row-nav"><button data-dir="-1" aria-label="Scroll left">‹</button><button data-dir="1" aria-label="Scroll right">›</button></span>
      </div>
      <div class="row-track">${g.videos.map((v, k) => `
        <a class="vtile" href="${watch(v, g)}" data-k="${k}">
          <span class="vimg"><img src="${thumb(v.id, "mqdefault")}" alt="" loading="lazy">
            ${k === 0 ? '<span class="vtag">Start here</span>' : k === g.videos.length - 1 ? '<span class="vtag end">Final part</span>' : ""}
            ${(DETAILS[v.id] || {}).age ? '<span class="vage">18+</span>' : ""}
            <span class="splay">▶</span>${pbar(v.id)}</span>
          <span class="vinfo"><strong>${esc(v.label)}</strong><span>${k + 1} of ${g.videos.length}${v.duration ? " · " + fmt(v.duration) : ""}</span></span>
        </a>`).join("")}
      </div>
    </div>`).join("");
  $("rows").addEventListener("click", (e) => {
    const row = e.target.closest(".row"); if (!row) return;
    const nav = e.target.closest("[data-dir]");
    if (nav) { const t = row.querySelector(".row-track"); t.scrollBy({ left: +nav.dataset.dir * t.clientWidth * 0.9, behavior: "smooth" }); return; }
    const a = e.target.closest("[data-k]"); if (!a) return;
    e.preventDefault();
    const g = games[+row.dataset.i];
    play(g.videos, +a.dataset.k, g.name);
  });

  // shorts playlists: group Shorts per game by the game name in their title
  const keysOf = (name) => {
    const k = [name];
    const [a, b] = name.split(":").map((s) => s.trim());
    if (b) { k.push(b); if (a.length >= 5) k.push(a); }
    return k.map((s) => s.toLowerCase());
  };
  // each Short goes to the game with the longest matching name (so "Far Cry 3: Blood Dragon" beats "Far Cry 3")
  const byGame = new Map(), rest = [];
  (window.SHORTS || []).forEach((s) => {
    const t = s.title.toLowerCase();
    let best = null, len = 0;
    games.forEach((g) => keysOf(g.name).forEach((k) => { if (t.includes(k) && k.length > len) { best = g; len = k.length; } }));
    if (best) { if (!byGame.has(best)) byGame.set(best, []); byGame.get(best).push(s); } else rest.push(s);
  });
  const sgroups = games.filter((g) => byGame.has(g)).map((g) => ({ name: g.name, game: g, list: byGame.get(g).slice().reverse() })); // oldest first
  if (rest.length) sgroups.push({ name: "More Shorts", list: rest });
  $("srows").innerHTML = sgroups.map((x, i) => `
    <div class="row srow" data-s="${i}" data-name="${esc(x.name.toLowerCase())}">
      <div class="row-head">
        <h3>${esc(x.name)}</h3>
        <span class="muted">${x.list.length} Shorts</span>
        <button class="btn primary small" data-k="0">▶ Play all</button>
        <span class="row-nav"><button data-dir="-1" aria-label="Scroll left">‹</button><button data-dir="1" aria-label="Scroll right">›</button></span>
      </div>
      <div class="row-track">${x.list.map((s, k) => `
        <a class="stile" href="https://www.youtube.com/shorts/${s.id}" data-k="${k}">
          <img src="${thumb(s.id, "hqdefault")}" alt="" loading="lazy">
          <span class="snum">${k + 1}/${x.list.length}</span>
          <span class="splay">▶</span>
          <span class="stitle">${esc(s.title.replace(new RegExp("\\s*(" + keysOf(x.name).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")\\b.*$", "i"), "") || s.title)}</span>
        </a>`).join("")}${x.game ? `
        <a class="stile send" href="${watch(x.game.videos[0], x.game)}" data-full="1">
          <img src="${thumb(x.game.videos[0].id, "hqdefault")}" alt="" loading="lazy">
          <span class="send-inner"><span class="send-icon">▶</span><strong>Watch the full game</strong><span>${x.game.videos.length} parts · ${fmt(total(x.game))}</span></span>
        </a>` : ""}
      </div>
    </div>`).join("");
  $("srows").addEventListener("click", (e) => {
    const full = e.target.closest("[data-full]");
    if (full) { e.preventDefault(); const x = sgroups[+full.closest(".row").dataset.s]; play(x.game.videos, 0, x.game.name); return; }
    const row = e.target.closest(".row"); if (!row) return;
    const nav = e.target.closest("[data-dir]");
    if (nav) { const t = row.querySelector(".row-track"); t.scrollBy({ left: +nav.dataset.dir * t.clientWidth * 0.9, behavior: "smooth" }); return; }
    const a = e.target.closest("[data-k]"); if (!a) return;
    e.preventDefault();
    const x = sgroups[+row.dataset.s];
    play(x.list.map((s) => ({ id: s.id, title: s.title, label: s.title })), +a.dataset.k, "Shorts");
    $("pl-game").textContent = x.name + " · Shorts";
  });
  document.querySelectorAll(".subtab").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll(".subtab").forEach((x) => x.classList.toggle("active", x === b));
    $("rows").hidden = b.dataset.sub !== "rows";
    $("srows").hidden = b.dataset.sub !== "srows";
    requestAnimationFrame(fitRows);
  }));

  // ---------- contact ----------
  // contact buttons go to contact.html (form forwarded by FormSubmit)

  // ---------- side menu ----------
  const drawer = $("drawer"), shade = $("drawer-shade");
  function setDrawer(open) {
    drawer.classList.toggle("open", open);
    drawer.setAttribute("aria-hidden", !open);
    $("menu-btn").setAttribute("aria-expanded", open);
    shade.hidden = !open;
    document.body.classList.toggle("noscroll", open);
  }
  $("menu-btn").addEventListener("click", () => setDrawer(true));
  $("drawer-close").addEventListener("click", () => setDrawer(false));
  shade.addEventListener("click", () => setDrawer(false));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setDrawer(false); });
  $("drawer-games").innerHTML = games.map((g, i) => `
    <button data-game="${i}"><img src="${thumb(g.videos[0].id, "default")}" alt="" loading="lazy"><span>${esc(g.name)}</span><em>${g.videos.length}</em></button>`).join("");
  $("drawer-social").innerHTML = SOCIAL.map((s) => `<a href="${s.url}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24">${s.icon}</svg>${s.name}</a>`).join("");
  const toList = () => window.scrollTo({ top: document.querySelector(".toolbar").getBoundingClientRect().top + scrollY - 76 });
  drawer.addEventListener("click", (e) => {
    const go = e.target.closest("[data-go]"), gm = e.target.closest("[data-game]");
    if (go) {
      setDrawer(false);
      const [tab, sub] = go.dataset.go.split(":");
      if (tab === "home") { window.scrollTo({ top: 0 }); return; }
      document.querySelector(`.tab[data-tab="${tab}"]`).click();
      if (sub) document.querySelector(`.subtab[data-sub="${sub}"]`).click();
      toList();
    } else if (gm) { setDrawer(false); open(+gm.dataset.game); }
  });

  refreshBars();
  const fitRows = () => document.querySelectorAll(".row").forEach((r) => {
    const t = r.querySelector(".row-track"); r.querySelector(".row-nav").style.visibility = t.scrollWidth > t.clientWidth + 4 ? "" : "hidden";
  });
  window.addEventListener("resize", fitRows);
  document.querySelector('[data-tab="playlists"]').addEventListener("click", () => requestAnimationFrame(fitRows));

  // popular: play inside its series; shorts: play the shorts list
  $("popular").addEventListener("click", (e) => {
    const a = e.target.closest("a"); if (!a) return; e.preventDefault();
    const v = window.POPULAR[[...$("popular").children].indexOf(a.parentElement)];
    const g = gameOf(v.id);
    if (g) play(g.videos, g.videos.findIndex((x) => x.id === v.id), g.name); else play([v], 0, "");
  });
  $("shorts").addEventListener("click", (e) => {
    const a = e.target.closest(".short"); if (!a) return; e.preventDefault();
    const list = [...$("shorts").querySelectorAll(".short:not([hidden])")];
    const all = window.SHORTS;
    const items = list.map((el) => all[[...$("shorts").children].indexOf(el)]);
    play(items.map((s) => ({ id: s.id, title: s.title, label: s.title })), list.indexOf(a), "Shorts");
  });

  // ---------- vote poll ----------
  // Votes are stored in a Firebase Firestore database (REST API, no SDK).
  // Fill in projectId + apiKey from the Firebase console (Project settings → Your apps → Web app).
  // The web apiKey is a public identifier, not a secret; the database rules only allow "+1 on one option".
  // While empty, the poll runs in demo mode: votes are only counted in this browser.
  const FIREBASE = { projectId: "", apiKey: "" };
  const POLL = window.POLL;
  if (!POLL || !POLL.options || !POLL.options.length) {
    document.querySelectorAll("[data-vote]").forEach((el) => { el.hidden = true; });
  } else {
    const live = !!(FIREBASE.projectId && FIREBASE.apiKey);
    const VKEY = "top-vote-v1";
    const myVotes = () => { try { return JSON.parse(localStorage.getItem(VKEY)) || {}; } catch (e) { return {}; } };
    const docPath = `projects/${FIREBASE.projectId}/databases/(default)/documents/polls/${encodeURIComponent(POLL.id)}`;
    const api = "https://firestore.googleapis.com/v1/";
    let counts = POLL.options.map(() => 0);

    const thumbFor = (o) => {
      if (o.thumb) return o.thumb;
      const g = games.find((x) => x.name.toLowerCase() === o.name.toLowerCase());
      return g ? thumb(g.videos[0].id, "mqdefault") : "";
    };
    $("poll-q").textContent = POLL.question || "What should I play next?";
    $("poll-opts").innerHTML = POLL.options.map((o, i) => {
      const t = thumbFor(o);
      return `<button class="popt" data-i="${i}">
        <span class="popt-bar"></span>
        ${t ? `<img src="${esc(t)}" alt="">` : `<span class="popt-ic">🎮</span>`}
        <span class="popt-name">${esc(o.name)}</span>
        <span class="popt-pct"></span>
      </button>`;
    }).join("");

    function render() {
      const mine = myVotes()[POLL.id];
      const voted = mine !== undefined;
      const total = counts.reduce((a, b) => a + b, 0);
      const max = Math.max(...counts);
      document.querySelectorAll(".popt").forEach((b) => {
        const i = +b.dataset.i, pct = total ? Math.round(counts[i] / total * 100) : 0;
        b.classList.toggle("voted", voted);
        b.classList.toggle("mine", voted && mine === i);
        b.classList.toggle("top", voted && total > 0 && counts[i] === max);
        b.disabled = voted;
        b.querySelector(".popt-bar").style.width = voted ? pct + "%" : "0";
        b.querySelector(".popt-pct").textContent = voted ? pct + "%" : "Vote";
      });
      $("poll-total").textContent = voted ? `${total.toLocaleString("en")} vote${total === 1 ? "" : "s"} · ✓ Thanks for voting!` : "Pick one game — one vote per person";
      $("poll-note").textContent = "🔄 A new poll starts after every finished game";
    }

    async function load() {
      if (!live) { counts = POLL.options.map((_, i) => (myVotes()[POLL.id] === i ? 1 : 0)); render(); return; }
      try {
        const r = await fetch(`${api}${docPath}?key=${FIREBASE.apiKey}`);
        const j = r.ok ? await r.json() : { fields: {} };
        counts = POLL.options.map((_, i) => +((j.fields || {})["o" + i] || {}).integerValue || 0);
      } catch (e) { /* keep last counts */ }
      render();
    }

    async function vote(i) {
      const all = myVotes(); if (all[POLL.id] !== undefined) return;
      all[POLL.id] = i; localStorage.setItem(VKEY, JSON.stringify(all));
      counts[i]++; render();
      if (!live) return;
      try {
        await fetch(`${api}projects/${FIREBASE.projectId}/databases/(default)/documents:commit?key=${FIREBASE.apiKey}`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ writes: [{ transform: { document: docPath, fieldTransforms: [{ fieldPath: "o" + i, increment: { integerValue: "1" } }] } }] }),
        });
      } catch (e) { /* ignore */ }
      load();
    }

    $("poll-opts").addEventListener("click", (e) => { const b = e.target.closest(".popt"); if (b && !b.disabled) vote(+b.dataset.i); });
    load();
    if (live) setInterval(() => { if (current === "vote" && !document.hidden) load(); }, 10000);
  }

  // tabs
  let current = "games";
  document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => {
    current = t.dataset.tab;
    document.querySelectorAll(".tab").forEach((x) => { const on = x === t; x.classList.toggle("active", on); x.setAttribute("aria-selected", on); });
    document.querySelectorAll(".panel").forEach((p) => { p.hidden = p.id !== "panel-" + current; });
    $("search").hidden = current === "popular" || current === "vote";
    $("search").placeholder = current === "shorts" ? "Search a Short…" : "Search a game…";
    $("search").value = ""; $("search").dispatchEvent(new Event("input"));
  }));

  // open a tab from the URL (?tab=vote), used by the app shortcuts
  const startTab = new URLSearchParams(location.search).get("tab");
  if (startTab) { const t = document.querySelector(`.tab[data-tab="${CSS.escape(startTab)}"]`); if (t && !t.hidden) { t.click(); requestAnimationFrame(() => $("games").scrollIntoView()); } }

  // ---------- install as app ----------
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let installEvt = null;
  if (!standalone) {
    window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e; $("install-btn").hidden = false; });
    if (isIOS) $("install-btn").hidden = false;
  }
  window.addEventListener("appinstalled", () => { $("install-btn").hidden = true; installEvt = null; });
  $("install-btn").addEventListener("click", async () => {
    if (installEvt) { installEvt.prompt(); await installEvt.userChoice; installEvt = null; $("install-btn").hidden = true; }
    else if (isIOS) { setDrawer(false); $("ios-dialog").showModal(); }
  });
  $("ios-close").addEventListener("click", () => $("ios-dialog").close());
  $("ios-dialog").addEventListener("click", (e) => { if (e.target === $("ios-dialog")) $("ios-dialog").close(); });

  // search
  $("search").addEventListener("input", (e) => {
    if (current === "shorts") {
      const q = e.target.value.trim().toLowerCase();
      document.querySelectorAll(".short").forEach((c) => { c.hidden = !c.dataset.name.includes(q); });
      return;
    }
    if (current === "playlists") {
      const q = e.target.value.trim().toLowerCase();
      document.querySelectorAll("#rows .row, #srows .row").forEach((r) => { r.hidden = !r.dataset.name.includes(q); });
      return;
    }
    const q = e.target.value.trim().toLowerCase();
    let shown = 0;
    document.querySelectorAll(".card").forEach((c) => { const ok = c.dataset.name.includes(q); c.hidden = !ok; shown += ok; });
    $("empty").hidden = shown > 0;
  });
})();
