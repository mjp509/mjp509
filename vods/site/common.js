function fmtTime(s) {
  s = Math.max(0, Math.floor(s));
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, sec = s % 60;
  const mm = h ? String(m).padStart(2, "0") : m;
  return (h ? h + ":" : "") + mm + ":" + String(sec).padStart(2, "0");
}

function fmtDate(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function cwAll() {
  try { return JSON.parse(localStorage.getItem("cw") || "{}"); } catch { return {}; }
}
function cwSave(all) {
  try { localStorage.setItem("cw", JSON.stringify(all)); } catch {}
}

// Memoized data loader: each file is fetched at most once per page. At deploy, the small data files are
// packed into one bundle that the page preloads (<link data-bundle>), so they all arrive in a single request.
const jsonMemo = {};
let dataBundle;
function getJSON(name) {
  if (!dataBundle) {
    const link = document.querySelector("link[data-bundle]");
    dataBundle = link ? fetch(link.href).then(r => (r.ok ? r.json() : {})).catch(() => ({})) : Promise.resolve({});
  }
  return (jsonMemo[name] ??= dataBundle
    .then(b => (name in b ? b[name] : fetch("data/" + name, { cache: "no-cache" }).then(r => (r.ok ? r.json() : null))))
    .catch(() => null));
}

async function loadVods() {
  return [...((await getJSON("vods.json")) || [])];
}

// YouTube thumbnails: WebP first (smaller), JPEG if a video has no WebP version. Returns true if it switched.
function thumbFallback(img) {
  if (!img.src.includes("/vi_webp/")) return false;
  img.src = img.src.replace("/vi_webp/", "/vi/").replace(".webp", ".jpg");
  return true;
}


function readable(color) {
  const m = /^#?([0-9a-f]{6})$/i.exec(color || "");
  if (!m) return "var(--text)";
  let [r, g, b] = [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16));
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  if (lum >= 0.5) return "#" + m[1];
  const t = Math.min(1, (0.5 - lum) * 1.6 + 0.25);
  [r, g, b] = [r, g, b].map(c => Math.round(c + (255 - c) * t));
  return `rgb(${r},${g},${b})`;
}

function gameSlug(g) { return String(g).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "game"; }
function profileLink(name, html) { return `<a class="chatter" href="profile.html?u=${encodeURIComponent(String(name).toLowerCase())}">${html}</a>`; }

// Banner for the channel point wheel release; disappears by itself after January 31, 2027
(() => {
  if (Date.now() >= Date.parse("2027-02-01T06:00:00Z")) return;
  try { if (localStorage.getItem("notice-wheel-2026") === "1") return; } catch {}
  const bar = document.createElement("div");
  bar.className = "site-notice";
  bar.innerHTML = `<span class="site-icon" aria-hidden="true">🎡</span><span class="site-text"><b>New:</b> the channel point wheel from itsmotch's streams is free for your stream too.
    <a href="https://github.com/mjp509/channel-point-wheel" target="_blank" rel="noopener">Get it on GitHub</a></span><button type="button" class="site-x" aria-label="Dismiss banner">✕</button>`;
  bar.querySelector("a").onclick = () => track("wheel_banner_click");
  bar.querySelector(".site-x").onclick = () => { bar.remove(); try { localStorage.setItem("notice-wheel-2026", "1"); } catch {} };
  const header = document.querySelector("body > header");
  header ? header.after(bar) : document.body.prepend(bar);
})();

// Count Spotify clicks from the header
document.addEventListener("click", e => { if (e.target.closest && e.target.closest(".nav-spotify")) track("spotify_click"); });

function track(name, params) {
  try { if (window.gtag) gtag("event", name, params || {}); } catch {}
}

function emoteLink(src, id, inner) {
  if (src !== "7" || !id) return inner;
  return `<a class="emote-link" href="https://7tv.app/emotes/${encodeURIComponent(id)}" target="_blank" rel="noopener">${inner}</a>`;
}

(async () => {
  let avatar = "https://unavatar.io/twitch/itsmotch";
  try {
    avatar = ((await getJSON("channel.json")) || {}).avatar || avatar;
  } catch {}
  const img = document.getElementById("avatar");
  if (img && img.hasAttribute("data-fixed")) {  // site's own avatar, baked in at deploy
    const spin = () => img.classList.add("spin");
    if (img.complete && img.naturalWidth) spin(); else img.onload = spin;
    img.onerror = () => { img.onerror = () => img.remove(); img.src = avatar; };
  } else if (img) { img.onerror = () => img.remove(); img.onload = () => img.classList.add("spin"); img.src = avatar; }
  const fav = document.getElementById("favicon");
  if (fav && fav.getAttribute("href").includes("unavatar")) fav.href = avatar;
})();
