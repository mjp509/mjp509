// birds: homepage only, switches itself off at END
(() => {
  const END = Date.parse("2026-12-22T23:00:00Z");
  if (Date.now() >= END) return;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const css = document.createElement("style");
  css.textContent = ".birds{position:fixed;inset:0;pointer-events:none;z-index:60;overflow:hidden}"
    + ".birds b{position:absolute;left:0;top:0;will-change:transform;filter:drop-shadow(0 0 2px #ffffff70)}"
    + ".birds b svg{display:block;width:100%;fill:#000;animation:birdflap var(--f) ease-in-out infinite alternate}"
    + ".birds b u{position:absolute;left:50%;top:62%;transform:translate(-50%,-50%);text-decoration:none;font:700 var(--fs)/1.15 system-ui,sans-serif;"
    + "color:#fff;background:#000;border-radius:4px;padding:0 3px;letter-spacing:.5px;white-space:nowrap}"
    + "@keyframes birdflap{to{transform:scaleY(-.55)}}";
  const box = document.createElement("div");
  box.className = "birds"; box.setAttribute("aria-hidden", "true"); box.dataset.case = "";
  document.head.append(css); document.body.append(box);

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const BIRD = '<svg viewBox="0 0 100 50"><path d="M0 14Q24 2 45 24Q50 19 55 24Q76 2 100 14Q76 10 56 31Q50 37 44 31Q24 10 0 14Z"/></svg>';
  const roman = n => [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]].reduce((s, [v, r]) => { while (n >= v) { s += r; n -= v; } return s; }, "");
  function bird(n, first) {
    const el = document.createElement("b"), w = Math.round(rnd(54, 96));
    el.innerHTML = BIRD + `<u>${roman(n)}</u>`; el.style.width = w + "px";
    el.style.setProperty("--f", rnd(.16, .3).toFixed(2) + "s"); el.style.setProperty("--fs", Math.round(w / 7.5) + "px");
    box.append(el);
    if (still) { el.style.transform = `translate(${rnd(0, innerWidth - 100)}px, ${rnd(0, innerHeight - 50)}px)`; return; }
    const W = innerWidth, H = innerHeight, ltr = Math.random() < .5, y0 = rnd(0, H * .85), steps = 6;
    const frames = Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps, x = ltr ? -w - 10 + t * (W + w + 20) : W + 10 - t * (W + w + 20);
      return { transform: `translate(${x}px, ${y0 + Math.sin(t * Math.PI * 2 + y0) * 40 - t * 60}px)` };
    });
    el.animate(frames, { duration: rnd(5000, 10000), delay: first ? rnd(0, 6000) : 0, easing: "linear", fill: "backwards" })
      .onfinish = () => { el.remove(); if (Date.now() < END) bird(n); };
  }

  for (let i = 1; i <= 30; i++) bird(i, true);
  if (still) setTimeout(() => box.remove(), END - Date.now());
})();
