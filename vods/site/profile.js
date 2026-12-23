(async () => {
  const EMOTE = { t: id => `https://static-cdn.jtvnw.net/emoticons/v2/${id}/default/dark/3.0`, "7": id => `https://cdn.7tv.app/emote/${id}/4x.webp` };
  const box = document.getElementById("profile");
  let data, vods = [], pics = {};
  try {
    const [c, v, a] = await Promise.all([getJSON("chatters.json"), loadVods(), getJSON("avatars.json")]);
    data = c; vods = v; pics = a || {};
  } catch {}
  // Twitch serves 70x70 / 150x150 / 300x300 versions of each profile picture
  const pic = (key, size) => pics[key] ? pics[key].replace(/-\d+x\d+\./, `-${size}x${size}.`) : "";
  if (!data) { box.innerHTML = `<div class="empty-state"><div class="empty-icon">📡</div><h2>Couldn't load profiles</h2><a class="btn" href="profile.html">Try again</a></div>`; return; }

  const users = data.users, keys = Object.keys(users).sort((a, b) => users[b].m - users[a].m);
  // Chatter picker: our own list so it always opens right under the box (a <datalist> popup goes wherever the browser puts it)
  const q = document.getElementById("find-q"), list = document.getElementById("find-list");
  let hits = [], active = -1;
  const show = open => { list.hidden = !open; q.setAttribute("aria-expanded", open); };
  const mark = i => {
    active = i;
    [...list.children].forEach((el, j) => el.classList.toggle("on", j === i));
    if (i >= 0) { list.children[i].scrollIntoView({ block: "nearest" }); q.setAttribute("aria-activedescendant", list.children[i].id); }
    else q.removeAttribute("aria-activedescendant");
  };
  const fill = () => {
    const t = q.value.trim().toLowerCase();
    hits = (t ? [...keys.filter(k => k.startsWith(t)), ...keys.filter(k => !k.startsWith(t) && k.includes(t))] : keys).slice(0, 60);
    list.innerHTML = hits.map((k, i) => `<a class="find-item" id="find-${i}" role="option" href="profile.html?u=${encodeURIComponent(k)}">
      ${pic(k, 70) ? `<img src="${esc(pic(k, 70))}" alt="" loading="lazy" onerror="this.outerHTML='<span class=find-dot></span>'">` : `<span class="find-dot"></span>`}
      <b>${esc(users[k].n)}</b><small>${users[k].m.toLocaleString()} msg${users[k].m === 1 ? "" : "s"}</small></a>`).join("")
      || `<div class="find-none">No chatter by that name</div>`;
    mark(t && hits.length ? 0 : -1);
    show(true);
  };
  q.addEventListener("input", fill);
  q.addEventListener("focus", fill);
  q.addEventListener("blur", () => setTimeout(() => show(false), 150));
  list.addEventListener("mousedown", e => e.preventDefault());  // keep focus so the click lands
  q.addEventListener("keydown", e => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (list.hidden) return fill();
      if (hits.length) mark((active + (e.key === "ArrowDown" ? 1 : hits.length - 1 + (active < 0 ? 1 : 0))) % hits.length);
    } else if (e.key === "Enter" && !list.hidden && active >= 0) {
      e.preventDefault();
      location.search = "?u=" + encodeURIComponent(hits[active]);
    } else if (e.key === "Escape") show(false);
  });
  document.getElementById("find").addEventListener("submit", e => {
    e.preventDefault();
    const q = document.getElementById("find-q").value.trim().toLowerCase();
    const hit = users[q] ? q : keys.find(k => k.includes(q));
    if (hit) location.search = "?u=" + encodeURIComponent(hit);
  });

  const key = (new URLSearchParams(location.search).get("u") || "").toLowerCase();
  const u = users[key];
  const byId = Object.fromEntries(vods.map(v => [v.id, v]));
  const nameStyle = c => `color:${esc(c ? readable(c) : "var(--text)")}`;
  // Profile picture, falling back to a coloured initial if there isn't one (or it fails to load)
  const avatar = (key, u, size, cls) => {
    const dot = `<span class="${cls} prof-dot" style="background:${esc(u.c ? readable(u.c) : "var(--accent)")}">${esc((u.n[0] || "?").toLowerCase())}</span>`;
    const src = pic(key, size);
    return src ? `<img class="${cls} prof-pic" src="${esc(src)}" alt="" loading="lazy" onerror="this.outerHTML=this.dataset.fb" data-fb="${esc(dot)}">` : dot;
  };

  if (!u) {
    box.innerHTML = `<h1 class="prof-title">Chatters</h1><p class="hint">${keys.length} people have chatted across ${data.streams} saved stream${data.streams === 1 ? "" : "s"}. Pick someone:</p>
      <div class="who-grid">${keys.slice(0, 60).map(k => `<a class="who-chip" href="profile.html?u=${encodeURIComponent(k)}">${avatar(k, users[k], 70, "who-pic")}<span class="who-txt"><b style="${nameStyle(users[k].c)}">${esc(users[k].n)}</b><small>${users[k].m.toLocaleString()} msgs · ${users[k].b.length} badges</small></span></a>`).join("")}</div>`;
    return;
  }

  document.title = `${u.n} · itsmotch chatters`;
  const vodLink = (id, t) => byId[id] ? `v/${encodeURIComponent(id)}/${t != null ? `?t=${Math.max(0, Math.floor(t - (byId[id].offset || 0)))}` : ""}` : null;
  const fav = u.fav ? emoteLink(u.fav.src, u.fav.id, `<img src="${(EMOTE[u.fav.src] || EMOTE.t)(encodeURIComponent(u.fav.id))}" alt="${esc(u.fav.name)}" title="${esc(u.fav.name)}">`) : "—";
  const first = u.first, fl = first && vodLink(first.vod, first.t);
  const tile = (v, l, extra = "") => `<div class="ptile${extra}"><b>${v}</b><span>${l}</span></div>`;
  const earned = new Set(u.b);

  box.innerHTML = `
    <section class="prof-card">
      <div class="prof-head">
        ${avatar(key, u, 150, "prof-avatar")}
        <div><h1 class="prof-name" style="${nameStyle(u.c)}">${esc(u.n)}</h1>
          <div class="hint">${u.b.length} of ${data.badges.length} badges${u.streak >= 2 ? ` · 🔥 ${u.streak}-stream streak` : ""}</div></div>
      </div>
      <div class="ptiles">
        ${tile(u.m.toLocaleString(), "messages")}
        ${tile(u.s, `stream${u.s === 1 ? "" : "s"}`)}
        ${tile(u.streak ? "🔥 " + u.streak : "0", "current streak", u.streak >= 2 ? " hot" : "")}
        ${tile(u.best, "best streak")}
        ${tile(u.e.toLocaleString(), "emotes used")}
        <div class="ptile fav">${fav}<span>favorite emote</span></div>
      </div>
      ${first ? `<p class="first">First message: <q>${esc(first.text) || "(emote)"}</q> <span class="hint">· ${fmtDate(first.date)}${fl ? ` · <a href="${fl}">watch it</a>` : ""}</span></p>` : ""}
    </section>
    <section class="panel-box">
      <div class="box-head"><h2>Badges</h2></div>
      <div class="badges">${data.badges.map(b => `<div class="badge-card${earned.has(b.id) ? " got" : ""}" title="${esc(b.how)}">
        <span class="be">${b.emoji}</span><b>${esc(b.name)}</b><small>${esc(b.how)}</small><small class="pct">${b.pct}% of chatters</small></div>`).join("")}</div>
    </section>
    <section class="panel-box">
      <div class="box-head"><h2>Recent streams</h2></div>
      <div class="recent-list">${u.recent.map(([id, n]) => { const v = byId[id]; return v
        ? `<a class="rl" href="${vodLink(id)}"><span>${esc(v.title)}</span><small>${fmtDate(v.date)} · ${n} msg${n === 1 ? "" : "s"}</small></a>`
        : `<div class="rl"><span>Stream not on the site yet</span><small>${n} msg${n === 1 ? "" : "s"}</small></div>`; }).join("")}</div>
    </section>`;

})();
