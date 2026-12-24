(() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  // tabs
  const show = () => {
    const tab = location.hash === "#music" ? "music" : "home";
    document.querySelectorAll("[role=tab]").forEach(t => t.setAttribute("aria-selected", t.dataset.tab === tab));
    $("home").hidden = tab !== "home"; $("music").hidden = tab !== "music";
  };
  addEventListener("hashchange", show); show();

  document.querySelectorAll("a[href^='http']").forEach(a => { a.target = "_blank"; a.rel = "noopener"; });

  $("copy").addEventListener("click", e => {
    navigator.clipboard?.writeText("motchers").then(() => {
      e.target.classList.add("done"); setTimeout(() => e.target.classList.remove("done"), 1500);
    });
  });

  // discord presence + spotify (lanyard)
  const ICON = {
    online: '<circle cx="8" cy="8" r="8" fill="#23a55a"/>',
    idle: '<mask id="m"><rect width="16" height="16" fill="#fff"/><circle cx="3.5" cy="3.5" r="5.5"/></mask><circle cx="8" cy="8" r="8" fill="#f0b232" mask="url(#m)"/>',
    dnd: '<circle cx="8" cy="8" r="8" fill="#f23f43"/><rect x="3.5" y="6.5" width="9" height="3" rx="1.5"/>',
    offline: '<circle cx="8" cy="8" r="6" fill="none" stroke="#80848e" stroke-width="4"/>',
  };
  const NAME = { online: "online", idle: "idle", dnd: "do not disturb", offline: "offline" };
  const mmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  let sp = null;

  const render = d => {
    const st = ICON[d.discord_status] ? d.discord_status : "offline";
    $("status").innerHTML = `<svg viewBox="0 0 16 16">${ICON[st]}</svg>`;
    $("status").title = NAME[st];

    const acts = d.activities || [];
    const live = acts.find(a => a.type === 1), game = acts.find(a => a.type === 0), custom = acts.find(a => a.type === 4);
    sp = d.listening_to_spotify && d.spotify ? d.spotify : null;
    let doing = "";
    if (live) doing = `<span class="live"></span>live now on <a href="${esc(live.url || "https://twitch.tv/itsmotch")}" target="_blank" rel="noopener">twitch</a>${live.details ? `: ${esc(live.details)}` : ""}`;
    else if (game) doing = `playing <a>${esc(game.name)}</a>`;
    else if (sp) doing = `listening to <a href="#music">${esc(sp.song)}</a>`;
    else if (custom?.state) doing = esc(custom.state);
    $("doing").innerHTML = doing; $("doing").hidden = !doing;

    $("np").hidden = !sp; $("np-off").hidden = !!sp;
    if (sp) {
      const url = sp.track_id ? `https://open.spotify.com/track/${sp.track_id}` : "https://open.spotify.com";
      $("np-art").href = $("np-song").href = url;
      const img = $("np-art").querySelector("img");
      if (img.src !== sp.album_art_url) img.src = sp.album_art_url || "avatar.webp";
      $("np-song").textContent = sp.song;
      $("np-artist").textContent = (sp.artist || "").split("; ").join(", ");
    }
  };

  const tick = () => {
    if (!sp?.timestamps) return;
    const { start, end } = sp.timestamps, len = end - start, at = Math.min(len, Date.now() - start);
    $("np-bar").style.width = `${Math.max(0, at / len * 100)}%`;
    $("np-at").textContent = mmss(at); $("np-len").textContent = mmss(len);
  };
  setInterval(tick, 1000);

  const load = () => fetch("https://api.lanyard.rest/v1/users/134498559771803648")
    .then(r => r.json()).then(j => { if (j.success) { render(j.data); tick(); } }).catch(() => {});
  load();
  setInterval(() => { if (!document.hidden) load(); }, 20000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) load(); });
  $("status").innerHTML = `<svg viewBox="0 0 16 16">${ICON.dnd}</svg>`; $("status").title = NAME.dnd;
})();

// glim: drifts around the edges of the page, puffs glitter when clicked
(() => {
  const g = document.getElementById("glim");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const right = Math.random() < .5;  // stays on one side so it never floats across the text
  const spot = () => {
    const w = innerWidth, h = innerHeight, col = 392, side = (w - col) / 2;
    if (side < 90) return [w - 64 - Math.random() * 30, h - 90 - Math.random() * 60];  // phone: hang out bottom right
    const x = right ? w - side + 36 + Math.random() * (side - 100) : 20 + Math.random() * (side - 100);
    return [x, 80 + Math.random() * (h - 180)];
  };
  const move = () => { const [x, y] = spot(); g.style.transform = `translate(${x}px, ${y}px)`; };
  g.style.transition = "none"; move(); g.offsetWidth; g.style.transition = "";
  if (!calm) setInterval(() => { if (!document.hidden) move(); }, 6500);
  g.addEventListener("click", () => {
    const r = g.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    g.classList.remove("pop"); g.offsetWidth; g.classList.add("pop");
    for (let i = 0; i < 18; i++) {
      const p = document.createElement("i"), a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 70;
      p.className = "glitter" + (i % 3 ? "" : " dot");
      p.style.cssText = `left:${cx - 4}px;top:${cy - 4}px;--c:${i % 2 ? "var(--pink)" : "var(--mint)"};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;--r:${Math.random() * 360}deg`;
      document.body.append(p); setTimeout(() => p.remove(), 950);
    }
    if (!calm) setTimeout(move, 400);
  });
})();
