// Wall of Aga: the agas in data/agas.json (the sync adds new ones from 7TV), loaded as you scroll, looping forever
getJSON("agas.json").then(d => {
  const A = d?.agas || [];
  if (!A.length) return;
  const wall = document.getElementById("aga-wall"), end = document.getElementById("aga-end"), seen = document.getElementById("aga-seen");
  const BATCH = 101, esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  let i = 0, lap = 1, shown = 0;
  function more() {
    let h = "";
    if (i === A.length) { i = 0; lap++; h += `<div class="aga-lap"><span>lap ${lap}</span></div>`; }
    const part = A.slice(i, i + BATCH);
    for (const [id, name] of part)
      h += `<a class="aga" href="https://7tv.app/emotes/${id}" target="_blank" rel="noopener" title="${esc(name)}"><img src="https://cdn.7tv.app/emote/${id}/2x.webp" alt="${esc(name)}" loading="lazy" decoding="async"></a>`;
    i = Math.min(i + BATCH, A.length);
    shown += part.length;
    wall.insertAdjacentHTML("beforeend", h);
    seen.textContent = shown.toLocaleString();
  }
  function fill() {
    for (let n = 0; n < 20 && end.getBoundingClientRect().top < innerHeight + 1500; n++) more();
  }
  new IntersectionObserver(es => es[0].isIntersecting && fill(), { rootMargin: "1500px 0px" }).observe(end);
  fill();
});
