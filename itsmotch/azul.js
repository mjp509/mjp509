// azul shoutout, Dec 26 2026: 525 rain on one side, the flag waving with "wakala" on the other
(() => {
  const START = Date.parse("2026-12-26T04:00:00Z"), END = Date.parse("2026-12-27T06:00:00Z");
  // a tab left open flips over by itself when the shoutout starts or ends
  const next = Date.now() < START ? START : Date.now() < END ? END : 0;
  if (next && next - Date.now() < 864e5) setTimeout(() => location.reload(), next - Date.now() + 2000);
  if (!document.documentElement.classList.contains("azul")) return;

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const fit = cv => {
    const w = cv.clientWidth, h = cv.clientHeight;
    cv.width = Math.max(1, Math.round(w * DPR)); cv.height = Math.max(1, Math.round(h * DPR));
    return [w, h];
  };

  // ---- 525 rain: white 5 2 5 columns, every other one falling down or rising up ----
  // on desktop a giant 5 / 2 / 5 made of tiny digits sits in it, green, white and red, and the rain takes its colour
  const TINT = [null, "#2fbf71", "#ffffff", "#ff3b55"];
  function rain(cv) {
    const ctx = cv.getContext("2d"), GLYPH = ["5", "2", "5"];
    let W, H, size, rows, cols = [], sprites, big = null, mask = null, clock = 0;
    const sprite = (ch, glow, tint = "#fff") => {
      const c = document.createElement("canvas"), s = Math.ceil(size * DPR * 1.6);
      c.width = c.height = s;
      const g = c.getContext("2d");
      g.font = `700 ${size * .86 * DPR}px Roboto, system-ui, sans-serif`;
      g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = tint;
      if (glow) { g.shadowColor = "rgba(255,255,255,.95)"; g.shadowBlur = size * .7 * DPR; g.fillText(ch, s / 2, s / 2); }
      g.fillText(ch, s / 2, s / 2);
      return c;
    };
    const column = (i, first) => {
      const c = {
        up: i % 2 === 1,
        pos: first ? rnd(-rows * .9, rows) : -rnd(2, rows * .7),
        speed: rnd(8, 20),           // cells a second
        trail: rnd(7, 22),           // cells of tail
        lit: new Float32Array(rows), last: -1,
      };
      if (c.pos > 0) {             // already mid-fall on first paint: give it a tail that fades out
        c.last = Math.floor(c.pos);
        for (let k = Math.max(0, c.last - Math.ceil(c.trail)); k <= c.last && k < rows; k++) c.lit[c.up ? rows - 1 - k : k] = 1 - (c.last - k) / c.trail;
      }
      return c;
    };
    function layout() {
      [W, H] = fit(cv);
      size = W < 520 ? 17 : W < 900 ? 19 : 21;
      rows = Math.ceil(H / size) + 1;
      sprites = { 5: sprite("5"), 2: sprite("2"), h5: sprite("5", true), h2: sprite("2", true) };
      for (let k = 1; k < 4; k += 2) for (const ch of "52") sprites[k + ch] = sprite(ch, false, TINT[k]);
      cols = Array.from({ length: Math.ceil(W / size) }, (_, i) => column(i, true));
      bigLayout();
    }
    // the giant 525: stacked top to bottom, drawn once into its own canvas
    function bigLayout() {
      big = mask = null;
      if (getComputedStyle(cv).position === "fixed" || W < 240) return;   // phones: rain stays behind the text, no giant digits
      const fs = Math.min(H * .84 / 3 / .76, W * .62 / .6), lh = fs * .8, cx = W * .44, y0 = H / 2 - lh;
      const shape = document.createElement("canvas");
      shape.width = cv.width; shape.height = cv.height;
      const g = shape.getContext("2d");
      g.scale(DPR, DPR);
      g.font = `700 ${fs}px Roboto, system-ui, sans-serif`;
      g.textAlign = "center"; g.textBaseline = "middle";
      GLYPH.forEach((ch, k) => { g.fillStyle = TINT[k + 1]; g.fillText(ch, cx, y0 + k * lh); });
      // which rain cells fall inside which digit
      const px = g.getImageData(0, 0, shape.width, shape.height).data;
      mask = cols.map((_, i) => Uint8Array.from({ length: rows }, (_, r) => {
        const x = Math.round((i + .5) * size * DPR), y = Math.round((r + .5) * size * DPR);
        if (x >= shape.width || y >= shape.height || px[(y * shape.width + x) * 4 + 3] < 128) return 0;
        return Math.min(3, Math.max(1, 1 + Math.floor((y / DPR - (y0 - lh / 2)) / lh)));
      }));
      // fill the digits with a fine grid of tiny 5 2 5s, over a faint solid body
      big = document.createElement("canvas");
      big.width = cv.width; big.height = cv.height;
      const b = big.getContext("2d"), t = 9, step = 10;
      b.scale(DPR, DPR);
      b.font = `700 ${t}px Roboto, system-ui, sans-serif`; b.textAlign = "center"; b.textBaseline = "middle"; b.fillStyle = "#fff";
      for (let y = step / 2, r = 0; y < H; y += step, r++) for (let x = step / 2; x < W; x += step) b.fillText(GLYPH[r % 3], x, y);
      b.setTransform(1, 0, 0, 1, 0, 0);
      b.globalCompositeOperation = "source-in"; b.drawImage(shape, 0, 0);
      b.globalCompositeOperation = "destination-over"; b.globalAlpha = .16; b.drawImage(shape, 0, 0);
    }
    function step(dt) {
      clock += dt;
      for (let i = 0; i < cols.length; i++) {
        const c = cols[i], fade = dt * c.speed / c.trail;
        for (let r = 0; r < rows; r++) if (c.lit[r] > 0) c.lit[r] -= fade;
        c.pos += c.speed * dt;
        const cell = Math.floor(c.pos);
        for (let k = Math.max(c.last + 1, 0); k <= cell && k < rows; k++) c.lit[c.up ? rows - 1 - k : k] = 1;
        c.last = cell;
        if (c.pos > rows + c.trail) cols[i] = column(i, false);
      }
    }
    function draw() {
      ctx.clearRect(0, 0, cv.width, cv.height);
      if (big) { ctx.globalAlpha = .62 + .16 * Math.sin(clock * 1.3); ctx.drawImage(big, 0, 0); }
      const off = (size * 1.6 - size) / 2 * DPR, s = size * DPR;
      for (let i = 0; i < cols.length; i++) {
        const c = cols[i], x = i * s - off, head = Math.floor(c.pos), m = mask && mask[i];
        for (let r = 0; r < rows; r++) {
          const a = c.lit[r];
          if (a <= .02) continue;
          const ch = GLYPH[r % 3], k = c.up ? rows - 1 - r : r, tint = m && m[r];
          ctx.globalAlpha = k === head ? 1 : Math.pow(a, 1.6) * (tint ? 1 : .8);
          ctx.drawImage(k === head ? sprites["h" + ch] : tint && tint !== 2 ? sprites[tint + ch] : sprites[ch], x, r * s - off);
        }
      }
      ctx.globalAlpha = 1;
    }
    layout();
    return { layout, step, draw };
  }

  // ---- the flag: official Mexican flag on a pole, waving, with "wakala" sliding across it ----
  function flag(cv, word) {
    const ctx = cv.getContext("2d"), img = new Image();
    let W, H, fw, fh, fx, fy, px, art, ready = false, ww = 0, wh = 0;
    img.src = "azul/mx.svg";
    // how far each point of the flag lifts (u: 0 at the pole, 1 at the free end), and how steep it is there
    const lift = (u, t) => fh * .06 * Math.pow(u, .9) * (Math.sin(u * 7.6 - t * 2.4) + .38 * Math.sin(u * 15.2 - t * 3.5 + 1.2));
    const tilt = (u, t) => (lift(Math.min(1, u + .01), t) - lift(Math.max(0, u - .01), t)) / (fw * .02);
    function layout() {
      [W, H] = fit(cv);
      const band = W / H > 1.15;            // phone layout: flag sits in a short wide band
      fw = Math.min(W * (band ? .74 : .76), H * (band ? .66 : .5) * 7 / 4);
      fh = fw * 4 / 7;
      px = (W - fw) / 2 - 4; fx = px + 6;
      fy = band ? (H - fh) / 2 + fh * .04 : H * .46 - fh / 2;
      if (img.complete && img.naturalWidth) bake();
      word.style.fontSize = Math.round(fh * .3) + "px";
      ww = word.offsetWidth; wh = word.offsetHeight;
    }
    function bake() {
      art = document.createElement("canvas");
      art.width = Math.round(fw * DPR); art.height = Math.round(fh * DPR);
      art.getContext("2d").drawImage(img, 0, 0, art.width, art.height);
      ready = true;
    }
    img.onload = () => { bake(); if (still) draw(7.3); };
    function pole() {
      const top = fy - fh * .1, x = px * DPR, w = 5 * DPR;
      const g = ctx.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, "#6b6f73"); g.addColorStop(.45, "#e9ecef"); g.addColorStop(1, "#55595d");
      ctx.fillStyle = g; ctx.fillRect(x, top * DPR, w, H * DPR - top * DPR);
      const r = 6.5 * DPR, cx = x + w / 2, cy = top * DPR - r * .6, b = ctx.createRadialGradient(cx - r * .35, cy - r * .35, r * .1, cx, cy, r);
      b.addColorStop(0, "#fff3c4"); b.addColorStop(.5, "#e0b23a"); b.addColorStop(1, "#8a6512");
      ctx.fillStyle = b; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    }
    function draw(t) {
      ctx.clearRect(0, 0, cv.width, cv.height);
      pole();
      if (!ready) return;
      // one device pixel wide slices, each lifted by the wave: smooth edges, no seams
      const sh = art.height, dh = fh * DPR, n = art.width, x0 = Math.round(fx * DPR);
      for (let sx = 0; sx < n; sx++) {
        const u = sx / n, y = (fy + lift(u, t)) * DPR, s = Math.max(-1, Math.min(1, tilt(u, t) * 2.2));
        ctx.drawImage(art, sx, 0, 1, sh, x0 + sx, y, 1, dh);
        // light on the slopes facing up, shade on the ones facing down
        ctx.fillStyle = s < 0 ? `rgba(255,255,255,${(-s * .16).toFixed(3)})` : `rgba(0,0,0,${(s * .3).toFixed(3)})`;
        ctx.fillRect(x0 + sx, y, 1, dh);
      }
      // wakala: glides edge to edge and back, riding the wave
      if (ww) {
        const p = still ? .5 : (1 - Math.cos(t * .62)) / 2, pad = fw * .03 + ww * .05;
        const cx = fx + pad + ww / 2 + p * Math.max(0, fw - 2 * pad - ww);
        const u = Math.max(0, Math.min(1, (cx - fx) / fw));
        const cy = fy + fh / 2 + lift(u, t);
        const rot = Math.atan(tilt(u, t)) * .55;
        word.style.transform = `translate(${(cx - ww / 2).toFixed(1)}px, ${(cy - wh / 2).toFixed(1)}px) rotate(${rot.toFixed(4)}rad)`;
        word.classList.add("on");
      }
    }
    layout();
    return { layout, draw };
  }

  const R = rain(document.getElementById("az-rain"));
  const F = flag(document.getElementById("az-flag"), document.getElementById("az-wakala"));
  let timer;
  const relayout = () => { clearTimeout(timer); timer = setTimeout(() => { R.layout(); F.layout(); if (still) frame0(); }, 120); };
  new ResizeObserver(relayout).observe(document.querySelector(".az"));
  addEventListener("orientationchange", relayout);
  document.fonts && document.fonts.ready.then(() => { R.layout(); F.layout(); if (still) frame0(); });

  function frame0() {                       // reduced motion: one still frame of each
    for (let i = 0; i < 90; i++) R.step(1 / 30);
    R.draw(); F.draw(7.3);
  }
  if (still) { frame0(); return; }

  let last = performance.now(), t = 0;
  function loop(now) {
    const dt = Math.min(.05, (now - last) / 1000);
    last = now; t += dt;
    R.step(dt); R.draw(); F.draw(t);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
