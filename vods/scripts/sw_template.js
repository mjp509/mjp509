// Service worker (written to site/sw.js at deploy by speed.py). Keeps the site on the device so repeat visits
// are instant: versioned files and saved chat come straight from the cache, pages and data come from the
// network first (so a new VOD shows up right away) and fall back to the cache when offline or slow.
const VERSION = "__VERSION__";
const CACHE = "vods-" + VERSION;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("vods-") && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

async function fromCache(req) {
  const hit = await caches.match(req, { ignoreVary: true });
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok && res.type === "basic") (await caches.open(CACHE)).put(req, res.clone());
  return res;
}

async function fromNetwork(req, wait) {
  const cache = await caches.open(CACHE);
  const net = fetch(req).then(res => {
    if (res.ok && res.type === "basic") cache.put(req, res.clone());
    return res;
  });
  net.catch(() => {});  // a late failure after the cache already answered is fine
  const slow = new Promise(r => setTimeout(r, wait));
  try {
    const first = await Promise.race([net, slow.then(() => null)]);
    if (first) return first;
    return (await cache.match(req, { ignoreSearch: req.mode === "navigate" })) || await net;
  } catch {
    const hit = await cache.match(req, { ignoreSearch: req.mode === "navigate" });
    if (hit) return hit;
    throw new Error("offline");
  }
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;  // YouTube, Twitch, images: the browser's own cache handles those
  const path = url.pathname;
  if (url.searchParams.has("v") || path.includes("/data/chat/")) e.respondWith(fromCache(req));  // never change
  else if (req.mode === "navigate" || path.endsWith(".json")) e.respondWith(fromNetwork(req, 2500));
});
