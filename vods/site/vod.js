const MAX_LINES = 200;
const EMOTE = {
  t: id => `https://static-cdn.jtvnw.net/emoticons/v2/${id}/default/dark/1.0`,
  "7": id => `https://cdn.7tv.app/emote/${id}/1x.webp`,
};
const FALLBACK_COLORS = ["#ff4a4a", "#4a9bff", "#3ad07a", "#ffb02e", "#c46bff", "#ff6bd1", "#2ee6d6", "#ff8a3d"];

let player, chat = [], idx = 0, lastT = 0, offset = 0, duration = 0, actHead;
const MOMENT_LABEL = { funny: "😂", hype: "🔥", shock: "😳", sad: "😭", spike: "📈" };

function seekChat(t) { if (player && player.seekTo) player.seekTo(Math.max(0, t - offset), true); }

function drawActivity(moments) {
  if (!chat.length || !duration) return;
  const box = document.getElementById("activity"), svg = document.getElementById("act-svg"), tipEl = document.getElementById("act-tip");
  const bins = Math.min(240, Math.max(30, Math.round(duration / 60)));
  const size = duration / bins, counts = new Array(bins).fill(0);
  for (const c of chat) counts[Math.min(bins - 1, Math.floor(c[0] / size))]++;
  const max = Math.max(...counts, 1);
  const pts = counts.map((c, i) => `${((i + 0.5) / bins) * 1000},${100 - (c / max) * 96}`);
  svg.setAttribute("viewBox", "0 0 1000 100");
  svg.innerHTML = `<path class="area" d="M0,100 L${pts.join(" L")} L1000,100 Z"/>` +
    moments.map(m => `<line class="mark" x1="${(m.t / duration) * 1000}" x2="${(m.t / duration) * 1000}" y1="0" y2="100"/>`).join("");
  box.hidden = false;
  actHead = document.getElementById("act-head");
  const at = e => { const r = box.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); };
  box.addEventListener("pointermove", e => {
    const f = at(e), i = Math.min(bins - 1, Math.floor(f * bins));
    tipEl.hidden = false; tipEl.style.left = f * 100 + "%";
    tipEl.textContent = `${fmtTime(f * duration)} · ${(counts[i] / (size / 60)).toFixed(1)} messages/min`;
  });
  box.addEventListener("pointerleave", () => { tipEl.hidden = true; });
  box.addEventListener("click", e => seekChat(at(e) * duration));
  box.addEventListener("keydown", e => {
    const step = { ArrowLeft: -30, ArrowRight: 30, PageDown: -300, PageUp: 300 }[e.key];
    if (!step || !player || !player.getCurrentTime) return;
    e.preventDefault();
    seekChat(Math.max(0, Math.min(duration, player.getCurrentTime() + offset + step)));
  });
}
const log = document.getElementById("log");
// Clicking (or pressing Enter on) a chat timestamp jumps the video to that moment
log.addEventListener("click", e => { const ts = e.target.closest(".ts"); if (ts) seekChat(+ts.dataset.t); });
log.addEventListener("keydown", e => {
  const ts = e.target.closest(".ts");
  if (ts && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); seekChat(+ts.dataset.t); }
});
const status = document.getElementById("chat-status");

function colorFor(name, color) {
  if (color) return readable(color);
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) | 0;
  return FALLBACK_COLORS[Math.abs(h) % FALLBACK_COLORS.length];
}

function linkify(text) {
  return text
    .replace(/\bhttps?:\/\/[^\s<]+[^\s<.,!?)'"]/g, u => `<a class="chat-link" href="${u}" target="_blank" rel="noopener nofollow ugc">${u}</a>`)
    .replace(/(^|\s)(@[A-Za-z0-9_]{2,25})/g, '$1<span class="mention">$2</span>');
}

function msgHtml([t, name, color, body]) {
  const parts = typeof body === "string" ? [body] : body;
  const text = parts.map(p => {
    if (!Array.isArray(p)) return linkify(esc(p));
    const [src, id, name = ""] = p.length === 1 ? ["t", p[0]] : p;
    const url = (EMOTE[src] || EMOTE.t)(encodeURIComponent(id));
    return emoteLink(src, id, `<img src="${url}" alt="${esc(name)}" title="${esc(name)}">`);
  }).join("");
  return `<div class="msg"><span class="ts" role="button" tabindex="0" data-t="${t}" title="Jump to ${fmtTime(t)}">${fmtTime(t)}</span><a class="name" href="profile.html?u=${encodeURIComponent(name.toLowerCase())}" target="_blank" rel="noopener" style="color:${esc(colorFor(name, color))}">${esc(name)}</a>: ${text}</div>`;
}

function firstAfter(t) {
  let lo = 0, hi = chat.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; chat[mid][0] <= t ? lo = mid + 1 : hi = mid; }
  return lo;
}

function tick() {
  if (!player || !player.getCurrentTime || !chat.length) return;
  const t = player.getCurrentTime() + offset;
  const atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 60;

  if (t < lastT - 1 || t > lastT + 10) {
    idx = firstAfter(t);
    log.innerHTML = chat.slice(Math.max(0, idx - 50), idx).map(msgHtml).join("");
  } else {
    let html = "";
    while (idx < chat.length && chat[idx][0] <= t) html += msgHtml(chat[idx++]);
    if (html) log.insertAdjacentHTML("beforeend", html);
  }
  lastT = t;
  if (actHead && duration) {
    const pct = Math.min(100, (t / duration) * 100);
    actHead.style.left = pct + "%";
    actHead.parentNode.setAttribute("aria-valuenow", Math.round(pct));
    actHead.parentNode.setAttribute("aria-valuetext", fmtTime(t));
  }
  while (log.childElementCount > MAX_LINES) log.firstElementChild.remove();
  if (atBottom) log.scrollTop = log.scrollHeight;
}

function plain([, , , body]) {
  return (typeof body === "string" ? [body] : body).map(p => Array.isArray(p) ? (p[2] || "") : p).join("");
}

function setupSearch() {
  const box = document.getElementById("chat-search"), q = document.getElementById("cs-q");
  const out = document.getElementById("cs-results"), count = document.getElementById("cs-count"), btn = document.getElementById("cs-toggle");
  const index = chat.map(m => (m[1] + " " + plain(m)).toLowerCase());
  const open = on => {
    box.hidden = out.hidden = !on; log.hidden = on; btn.setAttribute("aria-expanded", on);
    if (on) { q.focus(); run(); } else { q.value = ""; log.scrollTop = log.scrollHeight; }
  };
  const mark = (html, term) => term ? html.replace(new RegExp(`(${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})(?![^<]*>)`, "gi"), "<mark>$1</mark>") : html;
  let timer;
  function run() {
    const term = q.value.trim().toLowerCase();
    if (!term) { out.innerHTML = `<p class="cs-hint">Type a word or a chatter's name to find when it was said. Click a result to jump there.</p>`; count.textContent = ""; return; }
    const hits = [];
    for (let i = 0; i < index.length && hits.length < 300; i++) if (index[i].includes(term)) hits.push(i);
    count.textContent = hits.length >= 300 ? "300+ results" : `${hits.length} result${hits.length === 1 ? "" : "s"}`;
    const safe = esc(term);
    out.innerHTML = hits.length ? hits.map(i => `<button type="button" class="cs-hit" data-t="${chat[i][0]}">${mark(msgHtml(chat[i]), safe)}</button>`).join("")
      : `<p class="cs-hint">Nobody said that in chat.</p>`;
  }
  btn.addEventListener("click", () => open(box.hidden));
  q.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(run, 120); });
  q.addEventListener("keydown", e => { if (e.key === "Escape") open(false); });
  out.addEventListener("click", e => {
    if (e.target.closest("a")) return;
    const b = e.target.closest(".cs-hit"); if (!b) return;
    seekChat(+b.dataset.t);
    track("chat_search_jump", { search_term: q.value.trim() });
    open(false);
  });
  btn.hidden = !chat.length;
}

const params = new URLSearchParams(location.search);
const vodId = document.body.dataset.vod || params.get("id");
const ready = new Promise(r => { window.onYouTubeIframeAPIReady = r; });

function renderMore(vods, vod) {
  const others = vods.filter(v => v.id !== vod.id);
  const same = others.filter(v => v.game && v.game === vod.game);
  const pick = [...same, ...others.filter(v => !same.includes(v))]
    .sort((a, b) => (b.game === vod.game) - (a.game === vod.game) || (b.date || "").localeCompare(a.date || "")).slice(0, 4);
  if (!pick.length) return;
  document.getElementById("more-row").innerHTML = pick.map(v => `
    <a class="more-card" href="v/${encodeURIComponent(v.id)}/">
      <div class="thumb"><img loading="lazy" src="https://i.ytimg.com/vi_webp/${esc(v.youtube)}/mqdefault.webp" decoding="async" alt="" onload="this.classList.add('loaded')" onerror="thumbFallback(this)"><span class="badge">${fmtTime(v.duration)}</span></div>
      <div class="info"><h3>${esc(v.title)}</h3><div class="meta">${[fmtDate(v.date), esc(v.game || "")].filter(Boolean).join(" · ")}</div></div>
    </a>`).join("");
  document.getElementById("more-vods").hidden = false;
}

(async () => {
  let vods = [];
  try { vods = await loadVods(); } catch {}
  const vod = vods.find(v => v.id === vodId);
  if (!vod) {
    document.title = "VOD not found · itsmotch VODs";
    document.querySelector(".watch").outerHTML = `<div class="not-found"><div class="empty-state">
      <div class="empty-icon">🔍</div><h1>This VOD isn't available</h1>
      <p>It may have been removed, or the link is wrong.</p>
      <a class="btn" href="./">Browse all VODs</a></div></div>`;
    return;
  }
  if (!document.body.dataset.vod) {  // old vod.html?id= links: go to the VOD's own page
    const u = new URL(`v/${encodeURIComponent(vod.id)}/`, location.href);
    params.forEach((val, k) => { if (k !== "id") u.searchParams.set(k, val); });
    u.hash = location.hash;
    location.replace(u);
    return;
  }
  renderMore(vods, vod);
  offset = vod.offset || 0;
  if (!document.body.dataset.vod) document.title = `${vod.title} · itsmotch VODs`;
  document.getElementById("title").textContent = vod.title;
  document.getElementById("meta").textContent =
    [fmtDate(vod.date), vod.game, fmtTime(vod.duration)].filter(Boolean).join(" · ");

  const chapters = document.getElementById("chapters");
  if ((vod.chapters || []).length > 1) {
    chapters.innerHTML = vod.chapters.map(c =>
      `<button data-t="${c.t}">${fmtTime(c.t)} · ${esc(c.game)}</button>`).join("");
    chapters.addEventListener("click", e => {
      const b = e.target.closest("button");
      if (b) seekChat(+b.dataset.t);
    });
  }

  duration = vod.duration || 0;
  const momentsP = getJSON("moments.json").then(m => (m || {})[vod.id] || []);
  momentsP.then(ms => {
    if (!ms.length) return;
    const top = ms.slice().sort((a, b) => b.x - a.x).slice(0, 6).sort((a, b) => a.t - b.t);
    document.getElementById("moment-list").innerHTML = top.map(m =>
      `<button data-t="${m.t}">${MOMENT_LABEL[m.tag] || "📈"} ${fmtTime(m.t)}</button>`).join("");
    document.getElementById("moments").hidden = false;
  });
  document.getElementById("moment-list").addEventListener("click", e => {
    const b = e.target.closest("button"); if (b) seekChat(+b.dataset.t);
  });

  fetch(`data/chat/${encodeURIComponent(vod.id)}.json`)
    .then(r => r.ok ? r.json() : [])
    .then(async c => {
      chat = c;
      log.classList.remove("loading");
      status.textContent = chat.length ? `${chat.length.toLocaleString()} messages` : "No chat saved";
      if (chat.length) duration = Math.max(duration, chat[chat.length - 1][0]);
      setupSearch();
      drawActivity(await momentsP);
    })
    .catch(() => { status.textContent = "Chat unavailable"; log.classList.remove("loading"); });

  const shareBtn = document.getElementById("share");
  const toast = msg => { const t = document.getElementById("toast"); t.textContent = msg; t.hidden = false;
    clearTimeout(toast.h); toast.h = setTimeout(() => (t.hidden = true), 2200); };
  shareBtn.addEventListener("click", async () => {
    track("share", { content_type: "vod", item_id: vod.id });
    const t = Math.floor(player && player.getCurrentTime ? player.getCurrentTime() : 0);
    const url = new URL(`v/${encodeURIComponent(vod.id)}/`, document.baseURI);
    if (t > 0) url.searchParams.set("t", t);
    const link = url.toString();
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title: vod.title, text: `${vod.title} @ ${fmtTime(t)}`, url: link });
      } else {
        await navigator.clipboard.writeText(link);
        toast(`Link copied · starts at ${fmtTime(t)}`);
      }
    } catch (e) {
      if (e && e.name !== "AbortError") prompt("Copy this link:", link);
    }
  });
  let ticks = 0;
  setInterval(() => {
    if (!player || !player.getCurrentTime) return;
    const t = player.getCurrentTime();
    shareBtn.textContent = `🔗 Share at ${fmtTime(t)}`;
    if (++ticks % 5 || (player.getPlayerState && player.getPlayerState() !== 1)) return;
    const all = cwAll(), len = Math.max(60, (vod.duration || 0) - offset);
    if (t > 30 && t < len - 120) all[vod.id] = { t: Math.floor(t), d: Math.floor(len), at: Date.now() };
    else if (t >= len - 120) delete all[vod.id];
    else return;
    cwSave(all);
  }, 1000);

  const saved = cwAll()[vod.id];
  const start = params.has("t") ? parseInt(params.get("t"), 10) || 0 : (saved ? saved.t : 0);
  if (!params.has("t") && saved) {
    const t = document.getElementById("toast");
    t.innerHTML = `Resumed at ${fmtTime(saved.t)} <button type="button" id="restart">Start over</button>`;
    t.classList.add("action"); t.hidden = false;
    const hide = setTimeout(() => (t.hidden = true), 7000);
    document.getElementById("restart").onclick = () => {
      clearTimeout(hide); t.hidden = true;
      const all = cwAll(); delete all[vod.id]; cwSave(all);
      if (player && player.seekTo) player.seekTo(0, true);
    };
  }
  await ready;
  player = new YT.Player("yt", {
    videoId: vod.youtube,
    playerVars: { start, rel: 0, modestbranding: 1, playsinline: 1 },
  });
  setInterval(tick, 250);
})();
