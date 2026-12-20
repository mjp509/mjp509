// Live status and what's playing on Spotify, for every page.
// Spotify comes from your Discord status through Lanyard (api.lanyard.rest): join discord.gg/lanyard once
// and put your Discord user ID in vods/config.json ("discord_id"). Live status also uses DecAPI as a backup.
// Other scripts listen for the "site:live" and "site:spotify" events.
(() => {
  let state = { live: false, spotify: null };
  const emit = () => {
    document.dispatchEvent(new CustomEvent("site:live", { detail: state.live }));
    document.dispatchEvent(new CustomEvent("site:spotify", { detail: state.spotify }));
  };

  async function lanyard(id) {
    try {
      const r = await fetch(`https://api.lanyard.rest/v1/users/${encodeURIComponent(id)}`, { cache: "no-store" });
      const d = (await r.json()).data || {};
      const streaming = (d.activities || []).some(a => a.type === 1 && /twitch\.tv/i.test(a.url || ""));
      return { streaming, spotify: d.listening_to_spotify ? d.spotify : null };
    } catch { return null; }
  }

  async function decapi(channel) {
    try {
      const r = await fetch(`https://decapi.me/twitch/uptime/${encodeURIComponent(channel)}`, { cache: "no-store" });
      const t = (await r.text()).toLowerCase();
      return r.ok && !/offline|not found|error/.test(t);
    } catch { return false; }
  }

  async function check() {
    const site = (await getJSON("site.json")) || {};
    const channel = site.channel || "itsmotch";
    const [ly, up] = await Promise.all([site.discord_id ? lanyard(site.discord_id) : null, decapi(channel)]);
    state = { live: Boolean((ly && ly.streaming) || up), spotify: ly ? ly.spotify : null };
    emit();
  }

  // Header Spotify button: little bars and the song name while something's playing
  document.addEventListener("site:spotify", e => {
    const a = document.querySelector(".nav-spotify");
    if (!a) return;
    const s = e.detail;
    a.classList.toggle("playing", Boolean(s));
    a.title = s ? `Listening to ${s.song} by ${s.artist}` : "itsmotch on Spotify";
    if (s && s.track_id) a.href = `https://open.spotify.com/track/${encodeURIComponent(s.track_id)}`;
  });

  check();
  setInterval(() => { if (!document.hidden) check(); }, 30000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) check(); });
})();
