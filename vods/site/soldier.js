// A little trolling: at 2:22 AM CST a soldier crip-walks across the bottom of the homepage.
// Add ?soldier to the URL to see it any time. The video only loads when it's showing.
(() => {
  const SRC = "img/soldier.mp4";
  const force = new URLSearchParams(location.search).has("soldier");
  const isTime = () => {
    const t = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Regina", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
    return t === "02:22";
  };
  let squad = null;
  const spawn = () => {
    squad = document.createElement("div");
    squad.className = "soldiers";
    for (let i = 0; i < 14; i++) {
      const v = document.createElement("video");
      Object.assign(v, { src: SRC, muted: true, loop: true, autoplay: true, playsInline: true });
      v.setAttribute("aria-hidden", "true");
      const h = 70 + Math.random() * 220;
      v.style.cssText = `height:${h}px;top:${Math.random() * 100}vh;margin-top:${-h / 2}px;`
        + `animation-duration:${4 + Math.random() * 12}s;animation-delay:${-Math.random() * 10}s;`
        + (Math.random() < 0.4 ? "animation-direction:reverse;transform:scaleX(-1);" : "");
      v.playbackRate = 0.6 + Math.random() * 1.2;
      v.onerror = () => v.remove();
      squad.appendChild(v);
    }
    document.body.appendChild(squad);
  };
  const check = () => {
    const on = force || isTime();
    if (on && !squad) spawn();
    else if (!on && squad) { squad.remove(); squad = null; }
  };
  check();
  setInterval(check, 15000);
})();
