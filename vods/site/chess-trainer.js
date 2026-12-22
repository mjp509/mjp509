(() => {
"use strict";
const { Chess } = window.ChessLib, REP = window.CHESS_REP;
const $ = id => document.getElementById(id);
const KEY = "chess-trainer-v1", FILES = "abcdefgh", OPP = "Witty Alien";
const escH = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

let S = {};
try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
S.lines = S.lines || {};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const prog = id => S.lines[id] || (S.lines[id] = { seen: 0, clean: 0, streak: 0 });

// Parse each line once: SAN, note and squares
for (const r of REP) for (const l of r.lines) {
  const g = new Chess(), re = /\{([^}]*)\}|\d+\.+|([^\s{}]+)/g; let m;
  l.rep = r; l.plies = [];
  while ((m = re.exec(l.pgn))) {
    if (m[1] !== undefined) { const p = l.plies[l.plies.length - 1]; if (p) p.note = m[1].trim(); }
    else if (m[2]) { const mv = g.move(m[2]); l.plies.push({ san: mv.san, from: mv.from, to: mv.to }); }
  }
  l.mine = l.plies.filter((_, i) => (i % 2 === 0) === (r.side === "w")).length;
}

// ---------- state
let rep = REP.find(r => r.id === location.hash.slice(1)) || REP.find(r => r.id === S.rep) || REP[0];
let mode = S.mode === "practice" ? "practice" : "learn", sound = S.sound !== false;
// Witty Alien's strength: how far it looks ahead, how messy its choices are, and how often it just plays anything
const LEVELS = { 500: { depth: 0, q: 1, noise: 300, blunder: .3, blurb: "who drops pieces now and then" },
  1000: { depth: 1, q: 2, noise: 90, blunder: .08, blurb: "who plays okay but slips up" },
  1500: { depth: 2, q: 4, noise: 18, blunder: 0, blurb: "who won't hang pieces for free" } };
let elo = LEVELS[S.elo] ? S.elo : 500;
let line = null, game = new Chess(), ply = 0, phase = "idle", busy = false, timer = 0;
let misses = 0, hints = 0, clean = true, done = 0, orient = rep.side;
let sel = null, targets = new Map(), hintSq = null, bookArrow = null, userArrows = [], marks = new Set(), feed = [], tip = null;

// ---------- board
const cb = $("cb"), pcs = $("cb-pcs"), hl = $("cb-hl"), dots = $("cb-dots"), svg = $("cb-arrows"), fx = $("cb-fx"), hov = $("cb-hover");
let els = [];
const xy = sq => { const f = sq.charCodeAt(0) - 97, r = +sq[1] - 1; return orient === "w" ? [f, 7 - r] : [7 - f, r]; };
const sqOf = (x, y) => FILES[orient === "w" ? x : 7 - x] + (orient === "w" ? 8 - y : y + 1);
const at = (sq, cls, inner = "") => { const [x, y] = xy(sq); return `<i class="${cls}" style="--x:${x};--y:${y}">${inner}</i>`; };
const place = (el, sq) => { const [x, y] = xy(sq); el.style.setProperty("--x", x); el.style.setProperty("--y", y); };
const dist = (a, b) => Math.abs(a.charCodeAt(0) - b.charCodeAt(0)) + Math.abs(a[1] - b[1]);
function sqAt(e) {
  const b = cb.getBoundingClientRect(), x = Math.floor((e.clientX - b.left) / b.width * 8), y = Math.floor((e.clientY - b.top) / b.height * 8);
  return x < 0 || x > 7 || y < 0 || y > 7 ? null : sqOf(x, y);
}

// Diff pieces so moves slide instead of redrawing
function render(anim) {
  const want = new Map();
  for (const row of game.board()) for (const p of row) if (p) want.set(p.square, p.color + p.type);
  const keep = [], left = [];
  for (const o of els) (want.get(o.sq) === o.key && !keep.some(k => k.sq === o.sq) ? keep : left).push(o);
  for (const [sq, key] of want) {
    if (keep.some(k => k.sq === sq)) continue;
    let bi = -1, bd = 99;
    left.forEach((o, i) => { if (o.key === key && dist(o.sq, sq) < bd) { bd = dist(o.sq, sq); bi = i; } });
    let o;
    if (bi >= 0) { o = left.splice(bi, 1)[0]; o.sq = sq; }
    else { const el = document.createElement("i"); el.className = "pc " + key; o = { el, sq, key }; place(el, sq); pcs.append(el); }
    keep.push(o);
  }
  for (const o of left) o.el.remove();
  els = keep;
  pcs.classList.toggle("anim", !!anim);
  for (const o of els) { o.el.style.transform = ""; o.el.classList.remove("drag"); place(o.el, o.sq); }
  marks.clear(); userArrows = [];
  paint();
}

function paint() {
  const h = game.history({ verbose: true }), last = h[h.length - 1];
  let s = "";
  if (last) s += at(last.from, "hl-last") + at(last.to, "hl-last");
  if (sel) s += at(sel, "hl-sel");
  if (hintSq) s += at(hintSq, "hl-hint");
  if (game.inCheck()) for (const row of game.board()) for (const p of row) if (p && p.type === "k" && p.color === game.turn()) s += at(p.square, "hl-check");
  for (const m of marks) s += at(m, "hl-mark");
  hl.innerHTML = s;
  let d = "";
  for (const [t, m] of targets) d += at(t, m.captured ? "dot cap" : "dot");
  dots.innerHTML = d;
  arrows();
}

function coords() {
  let h = "";
  for (let i = 0; i < 8; i++) {
    h += `<span class="co rk ${i % 2 ? "dk" : "lt"}" style="--y:${i}">${orient === "w" ? 8 - i : i + 1}</span>`;
    h += `<span class="co fl ${i % 2 ? "lt" : "dk"}" style="--x:${i}">${FILES[orient === "w" ? i : 7 - i]}</span>`;
  }
  $("cb-co").innerHTML = h;
}

function arrow(a, b, cls) {
  const [x1, y1] = xy(a), [x2, y2] = xy(b), dx = Math.abs(x2 - x1), dy = Math.abs(y2 - y1);
  const P = [[x1 + .5, y1 + .5]];
  if ((dx === 1 && dy === 2) || (dx === 2 && dy === 1)) P.push(dx > dy ? [x2 + .5, y1 + .5] : [x1 + .5, y2 + .5]);
  P.push([x2 + .5, y2 + .5]);
  const n = P.length, [ex, ey] = P[n - 1], [px, py] = P[n - 2], L = Math.hypot(ex - px, ey - py), head = .42;
  P[n - 1] = [ex - (ex - px) / L * head, ey - (ey - py) / L * head];
  const [sx, sy] = P[0], [qx, qy] = P[1], L0 = Math.hypot(qx - sx, qy - sy);
  if (n === 2) P[0] = [sx + (qx - sx) / L0 * .25, sy + (qy - sy) / L0 * .25];
  return `<polyline class="${cls}" points="${P.map(p => p.join(",")).join(" ")}" marker-end="url(#ah-${cls})"/>`;
}
function arrows() {
  let s = "";
  if (bookArrow) s += arrow(bookArrow.from, bookArrow.to, "bk");
  for (const a of userArrows) s += arrow(a[0], a[1], "us");
  svg.querySelector("g").innerHTML = s;
}

function badge(sq, kind) {
  fx.innerHTML = sq ? at(sq, "cx-badge " + kind, `<b>${kind === "ok" ? "✓" : "✗"}</b>`) : "";
}

// ---------- sound (synthesized, no files)
let ac = null;
function audio() { if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} if (ac && ac.state === "suspended") ac.resume(); return ac; }
function knock(t0, freq, vol, len) {
  const a = ac, n = Math.floor(a.sampleRate * len), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4);
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  f.type = "bandpass"; f.frequency.value = freq; f.Q.value = 3; g.gain.value = vol;
  src.buffer = buf; src.connect(f).connect(g).connect(a.destination); src.start(t0);
}
function tone(t0, freq, len, vol, type = "sine") {
  const a = ac, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t0 + len);
  o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + len + .02);
}
function sfx(k) {
  if (!sound || !audio() || ac.state !== "running") return;
  const t = ac.currentTime;
  if (k === "move") { knock(t, 1400, 1.6, .05); knock(t + .004, 420, 1.2, .07); }
  else if (k === "capture") { knock(t, 1800, 2, .05); knock(t + .03, 600, 1.8, .08); }
  else if (k === "check") { knock(t, 1400, 1.6, .05); tone(t + .02, 880, .18, .12, "triangle"); }
  else if (k === "ok") { tone(t, 784, .14, .08); tone(t + .07, 1175, .2, .08); }
  else if (k === "bad") { tone(t, 220, .22, .1, "square"); tone(t + .1, 185, .26, .08, "square"); }
  else if (k === "done") [523, 659, 784, 1047].forEach((f, i) => tone(t + i * .09, f, .32, .09, "triangle"));
  else if (k === "lose") [392, 330, 262].forEach((f, i) => tone(t + i * .14, f, .35, .08, "triangle"));
}
const moveSfx = m => sfx(game.inCheck() ? "check" : m.captured ? "capture" : "move");

// ---------- input: drag, click, right-click arrows
let drag = null, rStart = null;
const userColor = () => line ? rep.side : "w";
const canMove = () => !busy && (phase === "book" || phase === "bot") && game.turn() === userColor();
function select(sq) {
  sel = sq; targets = new Map();
  if (sq) for (const m of game.moves({ square: sq, verbose: true })) targets.set(m.to, m);
  paint();
}
cb.addEventListener("contextmenu", e => e.preventDefault());
cb.addEventListener("pointerdown", e => {
  audio();
  const sq = sqAt(e);
  if (e.button === 2) { rStart = sq; return; }
  if (e.button !== 0 || !sq) return;
  if (userArrows.length || marks.size) { userArrows = []; marks.clear(); paint(); }
  if (!canMove()) return;
  if (sel && targets.has(sq)) { const m = targets.get(sq); select(null); tryMove(m, true); return; }
  const p = game.get(sq);
  if (p && p.color === game.turn()) {
    const was = sel === sq;
    select(sq);
    const o = els.find(o => o.sq === sq);
    drag = { sq, o, was, x: e.clientX, y: e.clientY, moved: false };
    cb.setPointerCapture(e.pointerId);
    e.preventDefault();
  } else if (sel) select(null);
});
cb.addEventListener("pointermove", e => {
  if (!drag) return;
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) return;
  drag.moved = true;
  const b = cb.getBoundingClientRect(), w = b.width / 8;
  pcs.classList.remove("anim");
  drag.o.el.classList.add("drag");
  drag.o.el.style.transform = `translate(${e.clientX - b.left - w / 2}px,${e.clientY - b.top - w / 2}px)`;
  const sq = sqAt(e);
  if (sq) { const [x, y] = xy(sq); hov.style.cssText = `--x:${x};--y:${y}`; hov.hidden = false; } else hov.hidden = true;
});
function endDrag(e) {
  if (!drag) return;
  const d = drag; drag = null; hov.hidden = true;
  const sq = e && sqAt(e);
  if (d.moved) {
    if (sq && targets.has(sq) && sq !== d.sq) { const m = targets.get(sq); select(null); tryMove(m, false); }
    else { d.o.el.classList.remove("drag"); pcs.classList.add("anim"); d.o.el.style.transform = ""; place(d.o.el, d.sq); }
  } else if (d.was) select(null);
}
cb.addEventListener("pointerup", e => {
  if (e.button === 2) {
    const sq = sqAt(e);
    if (rStart && sq) {
      if (sq === rStart) marks.has(sq) ? marks.delete(sq) : marks.add(sq);
      else { const i = userArrows.findIndex(a => a[0] === rStart && a[1] === sq); i >= 0 ? userArrows.splice(i, 1) : userArrows.push([rStart, sq]); }
      paint();
    }
    rStart = null; return;
  }
  endDrag(e);
});
cb.addEventListener("pointercancel", () => endDrag(null));

// ---------- trainer flow
function tryMove(cand, anim) {
  const mv = { from: cand.from, to: cand.to, promotion: "q" };
  if (phase === "bot") {
    const m = game.move(mv); after(m, anim);
    if (!over()) botMove();
    return;
  }
  const exp = line.plies[ply];
  if (cand.from === exp.from && cand.to === exp.to) {
    const m = game.move(mv); ply++; done++;
    after(m, anim); badge(m.to, "ok");
    bookArrow = null; hintSq = null;
    if (exp.note) feed.push({ mv: label(ply - 1, exp.san), txt: exp.note, you: true });
    tip = null; progress();
    if (ply >= line.plies.length) return finish();
    status("ok", "Correct", "");
    busy = true; timer = setTimeout(() => { busy = false; oppMove(); }, 520);
  } else {
    const m = game.move(mv);
    after(m, anim, true); badge(m.to, "bad"); sfx("bad");
    misses++; clean = false; busy = true;
    status("bad", "Not the book move", mode === "learn" ? "Follow the arrow." : "Try again.");
    timer = setTimeout(() => {
      game.undo(); badge(null); render(true); moves(); busy = false;
      prompt(true);
      if (mode === "practice" && misses >= 2) giveHint(misses >= 3 ? 2 : 1, true);
    }, 750);
  }
}
function after(m, anim, quiet) {
  render(anim);
  if (!quiet) moveSfx(m);
  moves();
}
const label = (i, san) => `${Math.floor(i / 2) + 1}${i % 2 ? "..." : "."}${san}`;

function oppMove() {
  if (phase !== "book") return;
  const exp = line.plies[ply], m = game.move(exp.san); ply++;
  badge(null); after(m, true);
  if (exp.note) feed.push({ mv: label(ply - 1, exp.san), txt: exp.note });
  if (ply >= line.plies.length) return finish();
  prompt();
}

function prompt(retry) {
  const exp = line.plies[ply], side = game.turn() === "w" ? "White" : "Black";
  bookArrow = null; tip = null;
  if (mode === "learn") {
    bookArrow = exp;
    tip = { mv: label(ply, exp.san), txt: exp.note || "" };
    status("learn", `Play ${exp.san}`, "Follow the arrow.");
  } else if (!retry) status("turn", `${side} to move`, "Find the book move.");
  paint(); coach();
}

function giveHint(level, auto) {
  const exp = line.plies[ply];
  if (!auto) { hints++; clean = false; }
  if (level >= 2) { bookArrow = exp; hintSq = null; status("hint", "Hint", `Play ${exp.san}.`); }
  else { hintSq = exp.from; status("hint", "Hint", "Move the highlighted piece."); }
  paint();
}

function finish() {
  phase = "done"; busy = false; tip = null; bookArrow = null; hintSq = null; paint();
  const p = prog(line.id); p.seen++;
  if (mode === "practice") { if (clean) { p.clean++; p.streak = Math.min(p.streak + 1, 5); } else p.streak = 0; }
  save(); sfx("done"); lines(); reps(); progress();
  let msg;
  if (mode === "learn") msg = "Now play it from memory in Practice mode.";
  else if (clean) msg = p.streak >= 3 ? "Clean run. This line is mastered." : `Clean run. ${3 - p.streak} more to master it.`;
  else msg = "Finished with some help. Run it again clean.";
  status("done", "Line complete", msg);
  actions(mode === "learn"
    ? [["Practice this line", () => { setMode("practice"); startLine(line); }, 1], ["Next line", next], [`Play on vs ${OPP}`, playOn]]
    : [["Next line", next, 1], ["Retry", () => startLine(line)], [`Play on vs ${OPP}`, playOn]]);
  try { typeof track === "function" && track("chess_line", { rep: rep.id, line: line.id, mode, clean }); } catch (e) {}
}

function startLine(l) {
  clearTimeout(timer);
  line = l; game = new Chess(); ply = 0; phase = "book"; busy = false;
  misses = 0; hints = 0; clean = true; done = 0;
  sel = null; targets = new Map(); hintSq = null; bookArrow = null; userArrows = []; marks.clear(); feed = []; tip = null;
  orient = rep.side; badge(null); coords(); render(false); moves(); lines(); progress(); players();
  actions([]);
  status("turn", l.name, rep.side === "w" ? "You have the white pieces." : "You have the black pieces. White moves first.");
  if (game.turn() === rep.side) prompt(); else { busy = true; timer = setTimeout(() => { busy = false; oppMove(); }, 650); }
}

function pickLine() {
  const ls = rep.lines.filter(l => l !== line || rep.lines.length === 1).map(l => {
    const p = S.lines[l.id] || {};
    return [l, Math.min(p.streak || 0, 3) * 10 + (p.seen || 0) * .4 + Math.random() * 3];
  });
  return ls.sort((a, b) => a[1] - b[1])[0][0];
}
const next = () => startLine(pickLine());

// ---------- bot (plays it out after the book ends)
const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const T = s => s.trim().split(/\s+/).map(Number);
const PST = {
  p: T(`0 0 0 0 0 0 0 0 50 50 50 50 50 50 50 50 10 10 20 30 30 20 10 10 5 5 10 25 25 10 5 5 0 0 0 20 20 0 0 0 5 -5 -10 0 0 -10 -5 5 5 10 10 -20 -20 10 10 5 0 0 0 0 0 0 0 0`),
  n: T(`-50 -40 -30 -30 -30 -30 -40 -50 -40 -20 0 0 0 0 -20 -40 -30 0 10 15 15 10 0 -30 -30 5 15 20 20 15 5 -30 -30 0 15 20 20 15 0 -30 -30 5 10 15 15 10 5 -30 -40 -20 0 5 5 0 -20 -40 -50 -40 -30 -30 -30 -30 -40 -50`),
  b: T(`-20 -10 -10 -10 -10 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 10 10 5 0 -10 -10 5 5 10 10 5 5 -10 -10 0 10 10 10 10 0 -10 -10 10 10 10 10 10 10 -10 -10 5 0 0 0 0 5 -10 -20 -10 -10 -10 -10 -10 -10 -20`),
  r: T(`0 0 0 0 0 0 0 0 5 10 10 10 10 10 10 5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 0 0 0 5 5 0 0 0`),
  q: T(`-20 -10 -10 -5 -5 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 5 5 5 0 -10 -5 0 5 5 5 5 0 -5 0 0 5 5 5 5 0 -5 -10 5 5 5 5 5 0 -10 -10 0 5 0 0 0 0 -10 -20 -10 -10 -5 -5 -10 -10 -20`),
  k: T(`-30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -20 -30 -30 -40 -40 -30 -30 -20 -10 -20 -20 -20 -20 -20 -20 -10 20 20 0 0 0 0 20 20 20 30 10 0 0 10 30 20`),
};
const fast = typeof game._moves === "function" && typeof game._makeMove === "function" && typeof game._undoMove === "function";
function evalPos(g) {
  let s = 0;
  if (fast) {
    const b = g._board;
    for (let i = 0; i < 120; i++) { if (i & 8) { i += 7; continue; } const p = b[i]; if (!p) continue;
      const r = i >> 4, f = i & 7, v = VAL[p.type] + PST[p.type][p.color === "w" ? r * 8 + f : (7 - r) * 8 + f];
      s += p.color === "w" ? v : -v; }
  } else {
    const b = g.board();
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { const p = b[r][f]; if (!p) continue;
      const v = VAL[p.type] + PST[p.type][p.color === "w" ? r * 8 + f : (7 - r) * 8 + f]; s += p.color === "w" ? v : -v; }
  }
  return g.turn() === "w" ? s : -s;
}
const gen = g => fast ? g._moves({ legal: true }) : g.moves({ verbose: true });
const mk = (g, m) => fast ? g._makeMove(m) : g.move(m);
const un = g => fast ? g._undoMove() : g.undo();
const score = m => (m.captured ? 10 * VAL[m.captured] - VAL[m.piece] + 1000 : 0) + (m.promotion ? 800 : 0);
const order = ms => ms.sort((a, b) => score(b) - score(a));
let nodes = 0;
function quiesce(g, a, b, d) {
  const st = evalPos(g); nodes++;
  if (st >= b) return b; if (st > a) a = st; if (!d) return a;
  for (const m of order(gen(g).filter(m => m.captured))) {
    mk(g, m); const s = -quiesce(g, -b, -a, d - 1); un(g);
    if (s >= b) return b; if (s > a) a = s;
  }
  return a;
}
function search(g, d, a, b, depth) {
  const ms = gen(g);
  if (!ms.length) return g.inCheck() ? -99999 + depth : 0;
  if (!d) return quiesce(g, a, b, LEVELS[elo].q);
  for (const m of order(ms)) {
    mk(g, m); const s = -search(g, d - 1, -b, -a, depth + 1); un(g);
    if (s >= b) return b; if (s > a) a = s;
  }
  return a;
}
function think(g) {
  nodes = 0;
  const L = LEVELS[elo], ms = order(gen(g)), sq = i => FILES[i & 7] + (8 - (i >> 4));
  let best = Math.random() < L.blunder ? ms[Math.floor(Math.random() * ms.length)] : null, bs = -Infinity;
  if (!best) for (const m of ms) {
    mk(g, m); const s = -search(g, L.depth, -Infinity, -(bs - L.noise - 7), 1) + Math.random() * L.noise; un(g);
    if (s > bs) { bs = s; best = m; }
  }
  return fast ? { from: sq(best.from), to: sq(best.to), promotion: best.promotion } : best;
}

function playOn() {
  phase = "bot"; actions([]); bookArrow = null; tip = null; badge(null); players();
  status("bot", "Out of book", `Play it out against ${OPP}, ${LEVELS[elo].blurb}.`);
  coach(); paint();
  if (game.turn() !== rep.side) botMove();
}
function botMove() {
  busy = true; status("bot", `${OPP} is thinking…`, "");
  setTimeout(() => {
    const g = new Chess(game.fen()), m = game.move(think(g));
    busy = false; after(m, true);
    if (!over()) status("bot", "Your move", "Out of book. Play it out.");
  }, 350);
}
function over() {
  if (!game.isGameOver()) return false;
  phase = "over"; busy = false;
  const mine = game.turn() !== rep.side;
  if (game.isCheckmate()) { status(mine ? "done" : "bad", mine ? "Checkmate. You win!" : `Checkmate. ${OPP} wins.`, ""); sfx(mine ? "done" : "lose"); }
  else status("turn", "Draw", game.isStalemate() ? "Stalemate." : game.isThreefoldRepetition() ? "Threefold repetition." : game.isInsufficientMaterial() ? "Insufficient material." : "50-move rule.");
  actions([["Next line", next, 1], ["Retry line", () => startLine(line)]]);
  return true;
}

// ---------- panel
let stat = { k: "turn", t: "", s: "" };
function status(k, t, s) { stat = { k, t, s }; coach(); }
const ICON = { turn: "♟", ok: "✓", bad: "✗", learn: "👉", hint: "💡", done: "🏁", bot: "👽" };
function coach() {
  $("coach-ic").textContent = ICON[stat.k] || "♟";
  $("coach").className = "cx-coach k-" + stat.k;
  $("coach-t").textContent = stat.t;
  $("coach-s").textContent = stat.s;
  let h = feed.slice(-6).map(f => `<li class="${f.you ? "you" : "opp"}"><b>${escH(f.mv)}</b> ${escH(f.txt)}</li>`).join("");
  if (tip && tip.txt) h += `<li class="tip"><b>${escH(tip.mv)}</b> ${escH(tip.txt)}</li>`;
  const ul = $("coach-feed"); ul.innerHTML = h; ul.hidden = !h; ul.scrollTop = ul.scrollHeight;
}
function actions(list) {
  const box = $("coach-act"); box.innerHTML = "";
  for (const [t, fn, primary] of list) {
    const b = document.createElement("button"); b.type = "button"; b.className = primary ? "cx-btn pri" : "cx-btn"; b.textContent = t;
    b.onclick = fn; box.append(b);
  }
  box.hidden = !list.length;
}
function moves() {
  const h = game.history(); let s = "";
  for (let i = 0; i < h.length; i += 2)
    s += `<li><span class="n">${i / 2 + 1}.</span><span class="${i === h.length - 1 ? "cur" : ""}">${escH(h[i])}</span><span class="${i + 1 === h.length - 1 ? "cur" : ""}">${escH(h[i + 1] || "")}</span></li>`;
  const ol = $("moves"); ol.innerHTML = s || `<li class="none">No moves yet</li>`; ol.scrollTop = ol.scrollHeight;
  caps();
}
function caps() {
  const start = { p: 8, n: 2, b: 2, r: 2, q: 1 }, have = { w: {}, b: {} };
  for (const row of game.board()) for (const p of row) if (p) have[p.color][p.type] = (have[p.color][p.type] || 0) + 1;
  const row = (taker, lost) => { let s = "", pts = 0;
    for (const t of "pnbrq") { const n = Math.max(0, start[t] - (have[lost][t] || 0)); pts += n * VAL[t]; for (let i = 0; i < n; i++) s += `<i class="cp ${lost}${t}"></i>`; }
    return [s, pts]; };
  const [ws, wp] = row("w", "b"), [bs, bp] = row("b", "w"), diff = Math.round((wp - bp) / 100);
  const me = rep.side, you = me === "w" ? [ws, diff] : [bs, -diff], them = me === "w" ? [bs, -diff] : [ws, diff];
  $("cap-bot").innerHTML = you[0] + (you[1] > 0 ? `<span class="adv">+${you[1]}</span>` : "");
  $("cap-top").innerHTML = them[0] + (them[1] > 0 ? `<span class="adv">+${them[1]}</span>` : "");
}
function players() {
  const opp = rep.side === "w" ? "b" : "w";
  $("p-bot-ic").className = "cx-av " + rep.side + "k";
  $("p-top-sub").textContent = (opp === "w" ? "White" : "Black") + " · " + (phase === "bot" ? "out of book" : line ? line.name : "");
  $("p-bot-sub").textContent = rep.side === "w" ? "White" : "Black";
  $("cx-board").classList.toggle("flipped", orient !== rep.side);
}
function progress() {
  const pct = line ? Math.round(done / line.mine * 100) : 0;
  $("bar").style.width = pct + "%";
  $("bar-t").textContent = line ? `${done} / ${line.mine} moves` : "";
}
const dotsFor = id => { const k = Math.min((S.lines[id] || {}).streak || 0, 3); return `<span class="cx-dots" title="${k >= 3 ? "Mastered" : k + " of 3 clean runs"}">${"●".repeat(k)}${"○".repeat(3 - k)}</span>`; };
function lines() {
  $("lines").innerHTML = rep.lines.map(l => `<li><button type="button" data-l="${l.id}" class="${l === line ? "on" : ""}">${escH(l.name)}${dotsFor(l.id)}</button></li>`).join("");
}
function reps() {
  $("reps").innerHTML = REP.map(r => {
    const m = r.lines.filter(l => ((S.lines[l.id] || {}).streak || 0) >= 3).length;
    return `<button type="button" role="tab" data-r="${r.id}" aria-selected="${r === rep}" class="${r === rep ? "on" : ""}"><i class="cx-av ${r.side}k"></i><span><b>${escH(r.name)}</b><small>${r.side === "w" ? "White" : "Black"} · ${m}/${r.lines.length}</small></span></button>`;
  }).join("");
  $("rep-blurb").textContent = rep.blurb;
}
function setMode(m) {
  mode = m; S.mode = m; save();
  for (const b of document.querySelectorAll("#mode button")) b.setAttribute("aria-pressed", b.dataset.m === m);
  $("hint").disabled = m === "learn";
}
function setRep(r) {
  rep = r; S.rep = r.id; save();
  try { history.replaceState(null, "", "#" + r.id); } catch (e) {}
  reps(); next();
}

$("reps").addEventListener("click", e => { const b = e.target.closest("[data-r]"); if (b) setRep(REP.find(r => r.id === b.dataset.r)); });
$("lines").addEventListener("click", e => { const b = e.target.closest("[data-l]"); if (b) startLine(rep.lines.find(l => l.id === b.dataset.l)); });
$("mode").addEventListener("click", e => { const b = e.target.closest("[data-m]"); if (b && b.dataset.m !== mode) { setMode(b.dataset.m); startLine(line); } });
$("hint").onclick = () => { if (phase === "book" && canMove()) giveHint(hintSq ? 2 : 1); };
$("retry").onclick = () => startLine(line);
$("next").onclick = next;
$("flip").onclick = () => { orient = orient === "w" ? "b" : "w"; coords(); pcs.classList.remove("anim"); for (const o of els) place(o.el, o.sq); badge(null); paint(); players(); };
const snd = $("snd");
const sndUI = () => { snd.textContent = sound ? "🔊" : "🔇"; snd.setAttribute("aria-pressed", sound); snd.title = sound ? "Sound on" : "Sound off"; };
const lvlUI = () => { for (const b of $("lvl").children) b.setAttribute("aria-pressed", +b.dataset.elo === elo); };
$("lvl").onclick = e => { const b = e.target.closest("button"); if (b) { elo = +b.dataset.elo; S.elo = elo; save(); lvlUI(); } };
lvlUI();
snd.onclick = () => { sound = !sound; S.sound = sound; save(); sndUI(); if (sound) { audio(); sfx("move"); } };
addEventListener("keydown", e => {
  if ((e.target instanceof Element && e.target.closest("input,textarea,select,button")) || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "h") $("hint").click(); else if (e.key === "n") next(); else if (e.key === "r") startLine(line); else if (e.key === "f") $("flip").click();
});
addEventListener("hashchange", () => { const r = REP.find(r => r.id === location.hash.slice(1)); if (r && r !== rep) setRep(r); });

sndUI(); setMode(mode); reps(); next();
})();
