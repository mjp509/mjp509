// Cloudflare Worker: temporary security log of requests to itsmotch.com addresses, December 2 to 5, 2026 (see privacy.html).
// Logging was ended early on December 5, 2026 (routes removed in Cloudflare); this copy also stops logging after that date.
// Every request passes straight through to the site; the log entry is written in the background, so pages are
// never held up or broken by it. Logging stops on its own after December 25, and a daily cleanup wipes the
// whole log once January 25, 2027 has passed.
//
// Setup (Cloudflare dashboard):
// 1. Workers & Pages -> Create -> Create Worker -> name it "vods-ip-log" -> Deploy -> Edit code -> paste this file -> Deploy.
// 2. The Worker's Settings -> Bindings -> Add -> D1 database: variable name DB, database vods-ip-log.
// 3. Settings -> Domains & Routes -> Add -> Route, once for each (zone itsmotch.com, failure mode "Fail open"):
//    vods.itsmotch.com/*   itsmotch.com/*   www.itsmotch.com/*   stats.itsmotch.com/*
// 4. Settings -> Trigger Events -> Add -> Cron Triggers: 17 7 * * *  (daily cleanup check).

const LOG_UNTIL = Date.parse("2026-12-06T06:00:00Z");     // end of December 5 in Saskatchewan (UTC-6): ended early
const DELETE_AFTER = Date.parse("2027-01-25T06:00:00Z");  // the whole log is deleted after this

export default {
  async fetch(request, env, ctx) {
    if (env.DB && Date.now() < LOG_UNTIL) {
      const url = new URL(request.url);
      // Versioned scripts/data (?v=) are the same files every page loads; skipping them keeps the log readable
      if (!url.searchParams.has("v")) ctx.waitUntil(log(request, url, env).catch(() => {}));
    }
    return fetch(request);
  },

  async scheduled(event, env, ctx) {
    if (env.DB && Date.now() > DELETE_AFTER) ctx.waitUntil(env.DB.prepare("DELETE FROM visits").run());
  },
};

function log(request, url, env) {
  const cf = request.cf || {};
  const h = name => (request.headers.get(name) || "").slice(0, 300);
  return env.DB.prepare(
    "INSERT INTO visits (ts, ip, host, method, path, ua, referer, country, asn, org) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
  ).bind(new Date().toISOString(), h("CF-Connecting-IP"), url.host, request.method, (url.pathname + url.search).slice(0, 500),
    h("User-Agent"), h("Referer"), cf.country || "", cf.asn || null, (cf.asOrganization || "").slice(0, 200)).run();
}
