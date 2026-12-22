// 525 special: homepage only, switches itself off at END
(() => {
  const END = Date.parse("2026-12-22T20:00:00Z");
  if (Date.now() >= END) return;
  const FONTS = ["Impact, sans-serif", "'Comic Sans MS', 'Comic Neue', cursive", "Georgia, serif", "'Courier New', monospace",
    "'Arial Black', sans-serif", "'Times New Roman', serif", "Papyrus, fantasy", "'Brush Script MT', cursive", "Verdana, sans-serif",
    "var(--font-display)", "'Trebuchet MS', sans-serif", "'Lucida Console', monospace", "Garamond, serif", "system-ui"];
  const COLORS = ["#ff6ee6", "#f47ee4", "#7ef4ff", "#ffe66e", "#9dff6e", "#ffffff", "#b98cff", "#ff9b5e"];
  const pick = a => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + Math.random() * (b - a);
  const css = document.createElement("style");
  css.textContent = ".s525{position:fixed;inset:0;pointer-events:none;z-index:60;overflow:hidden}"
    + ".s525 i{position:absolute;left:0;top:0;font-style:normal;line-height:1;white-space:nowrap;will-change:transform}";
  const box = document.createElement("div");
  box.className = "s525"; box.setAttribute("aria-hidden", "true"); box.dataset.case = "";
  document.head.append(css); document.body.append(box);

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function one(x, y) {
    const el = document.createElement("i"), size = Math.round(Math.random() < .2 ? rnd(90, 190) : rnd(16, 80)), c = pick(COLORS);
    el.textContent = "525";
    Object.assign(el.style, {
      fontFamily: pick(FONTS), fontSize: size + "px", color: c, fontWeight: pick([400, 700, 900]),
      fontStyle: Math.random() < .25 ? "italic" : "normal", letterSpacing: rnd(-2, 8) + "px",
      opacity: size > 90 ? rnd(.25, .45) : rnd(.55, .9), textShadow: `0 0 ${Math.round(size / 6)}px ${c}`,
    });
    if (Math.random() < .2) Object.assign(el.style, { color: "transparent", webkitTextStroke: `2px ${c}` });
    box.append(el);
    if (still) { el.style.transform = `translate(${x}px, ${y}px) rotate(${rnd(-20, 20)}deg)`; return; }
    const W = innerWidth, H = innerHeight, w = el.offsetWidth, ltr = Math.random() < .5;
    const x0 = ltr ? -w - 20 : W + 20, x1 = ltr ? W + 20 : -w - 20, y0 = rnd(-40, H - 20), y1 = y0 + rnd(-H / 3, H / 3);
    const r0 = rnd(-30, 30), r1 = r0 + rnd(-120, 120);
    el.animate([{ transform: `translate(${x0}px, ${y0}px) rotate(${r0}deg)` }, { transform: `translate(${x1}px, ${y1}px) rotate(${r1}deg)` }],
      { duration: rnd(7000, 15000) * (size > 90 ? 1.6 : 1), easing: "linear" }).onfinish = () => el.remove();
  }

  if (still) { for (let i = 0; i < 14; i++) one(rnd(0, innerWidth - 120), rnd(0, innerHeight - 60)); }
  else {
    for (let i = 0; i < 6; i++) setTimeout(one, i * 250);
    const spawn = setInterval(() => { if (!document.hidden && box.childElementCount < 28) one(); }, 650);
    setTimeout(() => clearInterval(spawn), END - Date.now());
  }
  setTimeout(() => { if (still) box.remove(); else setTimeout(() => box.remove(), 25000); }, END - Date.now());
})();
