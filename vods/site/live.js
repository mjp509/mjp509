// The Twitch player is heavy, so its script loads only after the page itself has finished loading
function loadTwitch() {
  const s = document.createElement("script");
  s.src = "https://embed.twitch.tv/embed/v1.js";
  s.onload = startLive;
  s.onerror = () => document.getElementById("live").remove();
  document.head.appendChild(s);
}
if (document.readyState === "complete") setTimeout(loadTwitch, 300);
else addEventListener("load", () => setTimeout(loadTwitch, 300), { once: true });

function startLive() {
  const section = document.getElementById("live");
  if (!window.Twitch) return section.remove();

  // Collapsed until Twitch says the channel is live, so the VODs come first
  const embed = new Twitch.Embed("twitch-embed", {
    channel: "itsmotch",
    parent: [location.hostname],
    layout: "video",
    width: "100%",
    height: "100%",
    autoplay: true,
    muted: true,
  });

  embed.addEventListener(Twitch.Embed.VIDEO_READY, () => {
    const p = embed.getPlayer();
    p.addEventListener(Twitch.Player.ONLINE, () => section.classList.add("online"));
    p.addEventListener(Twitch.Player.OFFLINE, () => section.classList.remove("online"));
  });
}
