// 525 special: homepage only, switches itself off at END
(() => {
  const END = Date.parse("2026-12-22T20:00:00Z");
  if (Date.now() >= END) return;
  const FONTS = ["Impact, sans-serif", "'Comic Sans MS', 'Comic Neue', cursive", "Georgia, serif", "'Courier New', monospace",
    "'Arial Black', sans-serif", "'Times New Roman', serif", "Papyrus, fantasy", "'Brush Script MT', cursive", "Verdana, sans-serif",
    "var(--font-display)", "'Trebuchet MS', sans-serif", "'Lucida Console', monospace", "Garamond, serif", "system-ui"];
  const pick = a => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + Math.random() * (b - a);
  const css = document.createElement("style");
  css.textContent = ".s525{position:fixed;inset:0;pointer-events:none;z-index:60;overflow:hidden}"
    + ".s525 i,.s525 b{position:absolute;left:0;top:0;font-style:normal;line-height:1;white-space:nowrap;will-change:transform}"
    + ".s525 b{filter:drop-shadow(0 0 2px #ffffff70)}.s525 b svg{display:block;width:100%;fill:#000;animation:s525flap var(--f) ease-in-out infinite alternate}"
    + ".s525 b u{position:absolute;left:50%;top:62%;transform:translate(-50%,-50%);text-decoration:none;font:700 var(--fs)/1.15 system-ui,sans-serif;"
    + "color:#fff;background:#000;border-radius:4px;padding:0 3px;letter-spacing:.5px}"
    + "@keyframes s525flap{to{transform:scaleY(-.55)}}";
  const box = document.createElement("div");
  box.className = "s525"; box.setAttribute("aria-hidden", "true"); box.dataset.case = "";
  document.head.append(css); document.body.append(box);

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function one(x, y) {
    const el = document.createElement("i"), size = Math.round(Math.random() < .25 ? rnd(180, 340) : rnd(50, 160)), c = "#fff";
    el.textContent = "525";
    Object.assign(el.style, {
      fontFamily: pick(FONTS), fontSize: size + "px", color: c, fontWeight: pick([400, 700, 900]),
      fontStyle: Math.random() < .25 ? "italic" : "normal", letterSpacing: rnd(-2, 8) + "px",
      opacity: size > 180 ? rnd(.35, .6) : rnd(.7, 1), textShadow: `0 0 ${Math.round(size / 8)}px #ffffff90`,
    });
    box.append(el);
    if (still) { el.style.transform = `translate(${x}px, ${y}px) rotate(${rnd(-20, 20)}deg)`; return; }
    const W = innerWidth, H = innerHeight, w = el.offsetWidth, ltr = Math.random() < .5;
    const x0 = ltr ? -w - 20 : W + 20, x1 = ltr ? W + 20 : -w - 20, y0 = rnd(-40, H - 20), y1 = y0 + rnd(-H / 3, H / 3);
    const r0 = rnd(-30, 30), r1 = r0 + rnd(-120, 120);
    el.animate([{ transform: `translate(${x0}px, ${y0}px) rotate(${r0}deg)` }, { transform: `translate(${x1}px, ${y1}px) rotate(${r1}deg)` }],
      { duration: rnd(2800, 5500) * (size > 180 ? 1.3 : 1), easing: "linear" }).onfinish = () => { el.remove(); live--; };
    live++;
  }

  // 30 black birds, each one loops back in after it crosses
  const BIRD = '<svg viewBox="0 0 100 50"><path d="M0 14Q24 2 45 24Q50 19 55 24Q76 2 100 14Q76 10 56 31Q50 37 44 31Q24 10 0 14Z"/></svg>';
  const roman = n => [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]].reduce((s, [v, r]) => { while (n >= v) { s += r; n -= v; } return s; }, "");
  function bird(x, y, n) {
    const el = document.createElement("b"), w = Math.round(rnd(54, 96));
    el.innerHTML = BIRD + `<u>${roman(n)}</u>`; el.style.width = w + "px";
    el.style.setProperty("--f", rnd(.16, .3).toFixed(2) + "s"); el.style.setProperty("--fs", Math.round(w / 7.5) + "px");
    box.append(el);
    if (still) { el.style.transform = `translate(${x}px, ${y}px)`; return; }
    const W = innerWidth, H = innerHeight, ltr = Math.random() < .5, y0 = rnd(0, H * .85), steps = 6;
    const frames = Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps, x = ltr ? -w - 10 + t * (W + w + 20) : W + 10 - t * (W + w + 20);
      return { transform: `translate(${x}px, ${y0 + Math.sin(t * Math.PI * 2 + y0) * 40 - t * 60}px)` };
    });
    el.animate(frames, { duration: rnd(5000, 10000), delay: x === 0 ? rnd(0, 6000) : 0, easing: "linear", fill: "backwards" })
      .onfinish = () => { el.remove(); if (Date.now() < END) bird(undefined, 0, n); };
  }

  let live = 0;
  if (still) {
    for (let i = 0; i < 14; i++) one(rnd(0, innerWidth - 120), rnd(0, innerHeight - 60));
    for (let i = 0; i < 30; i++) bird(rnd(0, innerWidth - 100), rnd(0, innerHeight - 50), i + 1);
  } else {
    for (let i = 0; i < 6; i++) setTimeout(one, i * 250);
    for (let i = 0; i < 30; i++) bird(0, 0, i + 1);
    const spawn = setInterval(() => { if (!document.hidden && live < 24) one(); }, 330);
    setTimeout(() => clearInterval(spawn), END - Date.now());
  }
  setTimeout(() => { if (still) box.remove(); else setTimeout(() => box.remove(), 11000); }, END - Date.now());
})();
