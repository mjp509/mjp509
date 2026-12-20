// Homepage "Now playing" card, filled from presence.js. Hidden when nothing is playing.
(() => {
  const box = document.getElementById("now-playing");
  if (!box) return;
  let timer = null;
  const mmss = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  document.addEventListener("site:spotify", e => {
    const s = e.detail;
    clearInterval(timer);
    box.hidden = !s;
    if (!s) return;
    const url = s.track_id ? `https://open.spotify.com/track/${encodeURIComponent(s.track_id)}` : "#";
    const art = s.album_art_url ? esc(s.album_art_url) : "";
    box.innerHTML = `<a class="np" href="${url}" target="_blank" rel="noopener"${art ? ` style="--np-art:url('${art}')"` : ""}>
      ${art ? `<img class="np-art" src="${art}" alt="">` : ""}
      <span class="np-text"><span class="np-label"><span class="np-bars" aria-hidden="true"><i></i><i></i><i></i></span>Listening on Spotify</span>
        <b class="np-song">${esc(s.song || "")}</b><span class="np-artist">${esc(s.artist || "")}</span>
        <span class="np-time"><span class="np-now">0:00</span><span class="np-bar"><i></i></span><span class="np-len"></span></span></span></a>`;
    const { start, end } = s.timestamps || {};
    const tick = () => {
      if (!start || !end) return;
      const now = Math.min(Date.now(), end);
      box.querySelector(".np-bar i").style.width = `${Math.min(100, ((now - start) / (end - start)) * 100)}%`;
      box.querySelector(".np-now").textContent = mmss(now - start);
      box.querySelector(".np-len").textContent = mmss(end - start);
    };
    tick();
    timer = setInterval(tick, 1000);
  });
})();
