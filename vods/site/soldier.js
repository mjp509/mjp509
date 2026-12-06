// A little trolling: at 2:22 AM CST a soldier crip-walks across the bottom of the homepage.
// Add ?soldier to the URL to see it any time. The video only loads when it's showing.
(() => {
  const SRC = "img/soldier.mp4";
  const force = new URLSearchParams(location.search).has("soldier");
  const isTime = () => {
    const t = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Regina", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
    return t === "02:22";
  };
  let el = null;
  const check = () => {
    const on = force || isTime();
    if (on && !el) {
      el = document.createElement("video");
      Object.assign(el, { src: SRC, muted: true, loop: true, autoplay: true, playsInline: true });
      el.setAttribute("aria-hidden", "true");
      el.className = "soldier";
      el.onerror = () => { el.remove(); };
      document.body.appendChild(el);
    } else if (!on && el) { el.remove(); el = null; }
  };
  check();
  setInterval(check, 15000);
})();
