// chess.com stats page (data/chess.json, written by the sync)
(async () => {
  const root = document.getElementById("cs-page");
  const d = await getJSON("chess.json");
  if (!d || !d.ratings) { root.innerHTML = `<div class="empty-state"><div class="empty-icon">♟️</div><h1>Chess stats are on the way</h1><p>They show up after the next sync.</p></div>`; return; }

  const ext = `target="_blank" rel="noopener"`;
  const CLS = { rapid: ["⏱️", "Rapid"], blitz: ["⚡", "Blitz"], bullet: ["💨", "Bullet"], daily: ["☀️", "Daily"] };
  const HOW = { checkmated: "Checkmate", resigned: "Resignation", timeout: "Time", abandoned: "Abandoned", agreed: "Agreement", repetition: "Repetition",
    stalemate: "Stalemate", insufficient: "Insufficient material", "50move": "50-move rule", timevsinsufficient: "Time vs insufficient material" };
  const num = n => (n || 0).toLocaleString();
  const pct = (a, b) => (b ? Math.round(100 * a / b) : 0);
  const day = t => new Date(t * 1000).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  const ago = t => { const x = (Date.now() / 1000 - t) / 86400; return x < 1 / 24 ? "just now" : x < 1 ? `${Math.floor(x * 24)}h ago` : x < 2 ? "yesterday" : x < 30 ? `${Math.floor(x)}d ago` : day(t); };
  const head = (title, extra = "") => `<div class="box-head"><h2>${title}</h2>${extra}</div>`;
  // Thin win/draw/loss bar; the numbers ride along in text and the tooltip
  const wdl = r => { const g = r.win + r.draw + r.loss;
    return `<span class="cs-wdl" role="img" aria-label="${num(r.win)} wins, ${num(r.draw)} draws, ${num(r.loss)} losses" title="${num(r.win)} W · ${num(r.draw)} D · ${num(r.loss)} L">${
      ["win", "draw", "loss"].map(k => (r[k] ? `<i class="${k}" style="flex:${r[k] / g}"></i>` : "")).join("")}</span>`; };
  const score = r => { const g = r.win + r.draw + r.loss; return g ? `${pct(r.win, g)}%` : "–"; };

  // Ratings
  const R = d.ratings;
  const tiles = Object.keys(CLS).filter(c => R[c]).map(c => `
    <div class="cs-tile"><span class="cs-tl">${CLS[c][0]} ${CLS[c][1]}</span><b>${num(R[c].now)}</b>
      <small>Best ${R[c].best_url ? `<a href="${esc(R[c].best_url)}" ${ext}>${num(R[c].best)}</a>` : num(R[c].best)}</small>${wdl(R[c])}
      <small class="cs-rec">${num(R[c].win)} W · ${num(R[c].draw)} D · ${num(R[c].loss)} L</small></div>`).join("")
    + (R.puzzles ? `<div class="cs-tile"><span class="cs-tl">🧩 Puzzles</span><b>${num(R.puzzles.best)}</b><small>Highest</small></div>` : "")
    + (R.rush ? `<div class="cs-tile"><span class="cs-tl">🏃 Puzzle Rush</span><b>${num(R.rush.best)}</b><small>Best score</small></div>` : "");

  // Repertoire check: the trainer's openings, spotted from the moves
  const reps = (d.reps || []).map(r => `
    <a class="cs-rep" href="chess.html#${esc(r.id)}" title="Drill the ${esc(r.name)} in the trainer">
      <i class="cs-pc" style="background-image:url(img/chess/${r.side}K.svg)"></i>
      <span class="cs-rn"><b>${esc(r.name)}</b><small>${r.side === "w" ? "White" : "Black"} · ${r.g ? `${num(r.g)} game${r.g === 1 ? "" : "s"} · last ${ago(r.last)}` : "not played yet"}</small></span>
      ${r.g ? `${wdl(r)}<span class="cs-pct">${score(r)}<small>won</small></span>` : `<span class="cs-pct dim">–</span>`}<span class="cs-go">Train ›</span></a>
    ${r.miss ? `<div class="cs-miss"><b>⚠️ ${num(r.miss)} missed ${esc(r.name)} chance${r.miss === 1 ? "" : "s"}</b><span>${esc(r.tip)} ${r.miss === 1 ? (r.miss_wdl.win ? "You won it anyway" : r.miss_wdl.draw ? "It ended in a draw" : "You lost it")
        : `You won ${num(r.miss_wdl.win)} of those ${num(r.miss)}${r.miss >= 5 ? ` (${score(r.miss_wdl)})` : ""}`}${r.g ? `, and ${score(r)} when you played the ${esc(r.name)}` : ""}.</span>
      ${r.missed.map(g => `<a href="${esc(g.url)}" ${ext}>${day(g.t)} · ${esc(g.mv)} ↗</a>`).join("")}</div>` : ""}`).join("");

  // Record
  const T = d.total, tw = T.w, tb = T.b;
  const bw = d.best_win;
  const endRows = (k, label) => { const e = Object.entries(d.ends[k] || {}).sort((a, b) => b[1] - a[1]); const n = e.reduce((s, x) => s + x[1], 0);
    return n ? `<div class="cs-sub">${label} <span>${num(n)}</span></div>` + e.map(([h, c]) => `<div class="cs-row"><span>${esc(HOW[h] || h)}</span><i class="cs-meter ${k}"><i style="width:${(100 * c / n).toFixed(1)}%"></i></i><b>${num(c)}</b></div>`).join("") : ""; };

  // Top openings by side
  const tops = side => (d.top[side] || []).map(o => `<div class="cs-op"><span title="${esc(o.name)}">${esc(o.name)}</span><small>${num(o.g)}</small>${wdl(o)}<b>${score(o)}</b></div>`).join("")
    || `<p class="hint-sm">No games yet.</p>`;

  // Recent games
  const RES = { win: ["W", "Won"], draw: ["D", "Drew"], loss: ["L", "Lost"] };
  const recent = (d.recent || []).map(g => `
    <a class="cs-game" href="${esc(g.url)}" ${ext} title="Open on chess.com">
      <span class="cs-res ${g.res}" aria-label="${RES[g.res][1]}">${RES[g.res][0]}</span>
      <span class="cs-vs"><b>${esc(g.opp)}</b> <small>(${num(g.or)})</small><small class="cs-how">${RES[g.res][1]} by ${esc((HOW[g.how] || g.how).toLowerCase())} · ${g.me === "w" ? "White" : "Black"}</small></span>
      <span class="cs-open">${esc(g.op || "")}</span>
      <span class="cs-tc">${(CLS[g.tc] || [""])[0]} ${esc(g.clk)}</span>
      <span class="cs-acc">${g.acc ? `${g.acc.toFixed(1)}<small>acc</small>` : ""}</span>
      <span class="cs-when">${ago(g.t)}</span></a>`).join("") || `<p class="hint-sm">No games yet.</p>`;

  const classes = Object.keys(CLS).filter(c => (d.history[c] || []).length);
  const main = classes.slice().sort((a, b) => d.history[b].length - d.history[a].length)[0];
  root.innerHTML = `
    <section class="cs-hero">
      <div class="cs-hero-top">
        <div><div class="cs-kicker">chess.com</div><h1 class="cs-name"><a href="${esc(d.url)}" ${ext}>${esc(d.user)}</a></h1>
          <div class="cs-meta">${d.league ? `<span class="cs-badge">${esc(d.league)} league</span>` : ""}${d.joined ? `<span>Joined ${new Date(d.joined * 1000).toLocaleDateString(undefined, { month: "long", year: "numeric" })}</span>` : ""}<span>${num(T.g)} games</span><span>Updated ${ago(d.updated)}</span></div></div>
        <div class="cs-btns"><a class="btn" href="https://www.chess.com/play/online/new?opponent=${encodeURIComponent(d.user)}" ${ext}>Challenge me ↗</a><a class="btn ghost" href="chess.html">♟️ Opening trainer</a></div>
      </div>
      <div class="cs-tiles">${tiles}</div>
    </section>
    ${classes.length ? `<section class="panel-box">${head("Rating", `<div class="cs-seg" id="cs-cls" role="group" aria-label="Time control">${classes.map(c => `<button type="button" data-c="${c}">${CLS[c][1]}</button>`).join("")}</div>`)}
      <div class="cs-seg cs-range" id="cs-range" role="group" aria-label="Range"><button type="button" data-r="0">All</button><button type="button" data-r="365">1 year</button><button type="button" data-r="90">3 months</button><button type="button" data-r="30">30 days</button></div>
      <div class="cs-chart" id="cs-chart"></div>
      <details class="cs-table"><summary>Show as table</summary><div id="cs-tbl"></div></details></section>` : ""}
    <div class="cs-grid">
      <section class="panel-box">${head("Opening trainer check", `<a class="see-all" href="chess.html">Trainer ›</a>`)}
        <p class="hint-sm">How the openings from the trainer are going in real games.</p>
        <div class="cs-reps">${reps}</div>
        <div class="cs-key"><span><i class="win"></i>Win</span><span><i class="draw"></i>Draw</span><span><i class="loss"></i>Loss</span></div></section>
      <section class="panel-box">${head("Record")}
        <div class="cs-recs">
          <div class="cs-rc"><span>All games</span><b>${score(T)}</b><small>${num(T.win)} W · ${num(T.draw)} D · ${num(T.loss)} L</small>${wdl(T)}</div>
          <div class="cs-rc"><span>As White</span><b>${score(tw)}</b><small>${num(tw.win)} W · ${num(tw.draw)} D · ${num(tw.loss)} L</small>${wdl(tw)}</div>
          <div class="cs-rc"><span>As Black</span><b>${score(tb)}</b><small>${num(tb.win)} W · ${num(tb.draw)} D · ${num(tb.loss)} L</small>${wdl(tb)}</div>
          <div class="cs-rc"><span>Win streak</span><b>${num(d.streak.best)}</b><small>Best ever${d.streak.now > 1 ? ` · ${d.streak.now} right now 🔥` : ""}</small></div>
        </div>
        ${bw ? `<a class="cs-bw" href="${esc(bw.url)}" ${ext}><span>🏆 Best win</span><b>${esc(bw.opp)} <small>(${num(bw.or)})</small></b><small>${(CLS[bw.tc] || ["", bw.tc])[1]} · ${day(bw.t)}</small></a>` : ""}
        <div class="cs-ends">${endRows("win", "How I win")}${endRows("loss", "How I lose")}</div></section>
    </div>
    <div class="cs-grid">
      <section class="panel-box">${head("Top openings as White")}${tops("w")}</section>
      <section class="panel-box">${head("Top openings as Black")}${tops("b")}</section>
    </div>
    <section class="panel-box">${head("Recent games", `<a class="see-all" href="https://www.chess.com/games/archive/${encodeURIComponent(d.user)}" ${ext}>All games ↗</a>`)}
      <div class="cs-games">${recent}</div></section>`;

  if (!classes.length) return;
  // Rating chart: one time control at a time, crosshair + tooltip, arrow keys to step
  const box = document.getElementById("cs-chart"), tbl = document.getElementById("cs-tbl");
  const state = { c: main, r: 0 };
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, a, parent) => { const n = document.createElementNS(NS, tag); for (const k in a) n.setAttribute(k, a[k]); parent && parent.appendChild(n); return n; };
  const tip = document.createElement("div"); tip.className = "cs-tip"; tip.hidden = true;
  let pts = [], sx, sy, cross, dot, idx = -1;

  function show(i) {
    idx = Math.max(0, Math.min(pts.length - 1, i));
    const [t, v] = pts[idx], x = sx(idx), y = sy(v);
    cross.setAttribute("x1", x); cross.setAttribute("x2", x); cross.style.display = "";
    dot.setAttribute("cx", x); dot.setAttribute("cy", y); dot.style.display = "";
    tip.hidden = false; tip.textContent = "";
    const b = document.createElement("b"); b.textContent = num(v);
    tip.append(b, document.createTextNode(` ${CLS[state.c][1]} · ${day(t)}`));
    const w = box.clientWidth, tw = tip.offsetWidth;
    tip.style.left = Math.max(0, Math.min(w - tw, x - tw / 2)) + "px"; tip.style.top = Math.max(0, y - 46) + "px";
  }
  function hide() { idx = -1; cross.style.display = dot.style.display = "none"; tip.hidden = true; }

  // x is game number (not date), so months off don't flatten the line
  function draw() {
    const all = d.history[state.c], cut = state.r ? Date.now() / 1000 - state.r * 86400 : -Infinity;
    pts = all.filter(p => p[0] >= cut);
    const W = box.clientWidth || 600, H = W < 560 ? 190 : 240, L = 44, Rp = 48, Tp = 12, B = 24, n = pts.length;
    box.textContent = "";
    if (!n) {
      const p = document.createElement("p"); p.className = "cs-none"; p.style.height = H + "px";
      p.textContent = `No rated ${CLS[state.c][1].toLowerCase()} games in the last ${state.r} days.`;
      box.appendChild(p);
    } else {
      const lo0 = Math.min(...pts.map(p => p[1])), hi0 = Math.max(...pts.map(p => p[1]));
      const step = hi0 - lo0 > 600 ? 200 : hi0 - lo0 > 250 ? 100 : 50;
      const lo = Math.floor((lo0 - 10) / step) * step, hi = Math.ceil((hi0 + 10) / step) * step;
      sx = i => L + (n === 1 ? (W - L - Rp) / 2 : i / (n - 1) * (W - L - Rp));
      sy = v => Tp + (1 - (v - lo) / (hi - lo)) * (H - Tp - B);
      const svg = el("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}`, tabindex: 0, role: "img",
        "aria-label": `${CLS[state.c][1]} rating over ${n} game${n === 1 ? "" : "s"}, from ${num(pts[0][1])} to ${num(pts[n - 1][1])}. Arrow keys step through the games.` }, box);
      for (let v = lo; v <= hi; v += step) {
        el("line", { x1: L, x2: W - Rp, y1: sy(v), y2: sy(v), class: "cs-grid-l" }, svg);
        el("text", { x: L - 8, y: sy(v) + 4, class: "cs-ax", "text-anchor": "end" }, svg).textContent = num(v);
      }
      const span = pts[n - 1][0] - pts[0][0], fmt = span > 300 * 86400 ? { month: "short", year: "numeric" } : { month: "short", day: "numeric" };
      const k = Math.min(n - 1, W < 560 ? 2 : 4);
      for (let j = 0, prev = ""; j <= k; j++) {
        const i = k ? Math.round(j * (n - 1) / k) : 0, label = new Date(pts[i][0] * 1000).toLocaleDateString(undefined, fmt);
        if (label === prev) continue;
        prev = label;
        el("text", { x: sx(i), y: H - 6, class: "cs-ax", "text-anchor": n === 1 ? "middle" : j === 0 ? "start" : j === k ? "end" : "middle" }, svg).textContent = label;
      }
      const line = pts.map((p, i) => `${i ? "L" : "M"}${sx(i).toFixed(1)},${sy(p[1]).toFixed(1)}`).join("");
      if (n > 1) {
        el("path", { d: `${line}L${sx(n - 1).toFixed(1)},${sy(lo)}L${sx(0).toFixed(1)},${sy(lo)}Z`, class: "cs-area" }, svg);
        el("path", { d: line, class: "cs-line" }, svg);
      }
      cross = el("line", { y1: Tp, y2: H - B, class: "cs-cross", style: "display:none" }, svg);
      el("circle", { cx: sx(n - 1), cy: sy(pts[n - 1][1]), r: 4, class: "cs-end" }, svg);
      el("text", { x: sx(n - 1) + 9, y: sy(pts[n - 1][1]) + 4, class: "cs-endl" }, svg).textContent = num(pts[n - 1][1]);
      dot = el("circle", { r: 5, class: "cs-end", style: "display:none" }, svg);
      box.appendChild(tip); hide();
      const near = e => Math.round((e.clientX - svg.getBoundingClientRect().left - L) / Math.max(1, W - L - Rp) * (n - 1));
      svg.addEventListener("pointermove", e => show(near(e)));
      svg.addEventListener("pointerleave", hide);
      svg.addEventListener("blur", hide);
      svg.addEventListener("keydown", e => {
        const k = { ArrowLeft: -1, ArrowRight: 1, Home: -1e9, End: 1e9 }[e.key];
        if (k) { e.preventDefault(); show((idx < 0 ? n - 1 : idx) + k); }
      });
    }
    // Table view: the last rating each month
    const months = new Map();
    for (const [t, v] of all) { const x = new Date(t * 1000); months.set(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`, v); }
    tbl.innerHTML = `<table><thead><tr><th>Month</th><th>${CLS[state.c][1]} rating</th></tr></thead><tbody>${[...months].reverse().map(([m, v]) =>
      `<tr><td>${new Date(m + "-01T12:00").toLocaleDateString(undefined, { month: "long", year: "numeric" })}</td><td>${num(v)}</td></tr>`).join("")}</tbody></table>`;
    for (const b of document.querySelectorAll("#cs-cls button")) b.setAttribute("aria-pressed", b.dataset.c === state.c);
    for (const b of document.querySelectorAll("#cs-range button")) b.setAttribute("aria-pressed", +b.dataset.r === state.r);
  }
  document.getElementById("cs-cls").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { state.c = b.dataset.c; draw(); } });
  document.getElementById("cs-range").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { state.r = +b.dataset.r; draw(); } });
  let lastW = 0;
  new ResizeObserver(() => { if (box.clientWidth !== lastW) { lastW = box.clientWidth; draw(); } }).observe(box);
})();
