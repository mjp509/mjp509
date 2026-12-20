// Live player: when the channel is live (presence.js says so), a full-size Twitch player appears at the
// top of the homepage. It's only created once we know you're live, so it can autoplay and costs nothing
// while you're offline.
(() => {
  const section = document.getElementById("live");
  if (!section) return;
  let embed = null;

  function loadScript() {
    return new Promise((ok, fail) => {
      if (window.Twitch && window.Twitch.Embed) return ok();
      const s = document.createElement("script");
      s.src = "https://embed.twitch.tv/embed/v1.js";
      s.onload = ok;
      s.onerror = fail;
      document.head.appendChild(s);
    });
  }

  async function show() {
    if (embed) return;
    section.classList.add("online");
    try { await loadScript(); } catch { section.classList.remove("online"); return; }
    embed = new Twitch.Embed("twitch-embed", {
      channel: section.dataset.channel || "itsmotch",
      parent: [location.hostname],
      layout: "video", width: "100%", height: "100%", autoplay: true, muted: true,
    });
  }

  function hide() {
    if (!embed) return;
    embed = null;
    document.getElementById("twitch-embed").replaceChildren();
    section.classList.remove("online");
  }

  document.addEventListener("site:live", e => (e.detail ? show() : hide()));
})();
