// src/app/accueil/sw.js/route.ts
/** Service worker de /accueil : garde la page et ses fichiers pour l'ouvrir sans réseau. Ne touche pas au reste du site. */
export const dynamic = "force-static";

const SW = `
const CACHE = "accueil-v1";
const PAGE = "/accueil";
const kept = (url) =>
  (url.origin === location.origin && url.pathname.startsWith("/_next/static/")) ||
  url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";

async function keep(cache, url) {
  if (await cache.match(url, { ignoreVary: true })) return;
  const same = new URL(url, location.origin).origin === location.origin;
  const res = await fetch(url, same ? {} : { mode: url.includes("gstatic") ? "cors" : "no-cors" });
  if (res.ok || res.type === "opaque") await cache.put(url, res);
}
async function keepPage(res) {
  const cache = await caches.open(CACHE);
  const html = await res.clone().text();
  await cache.put(PAGE, res);
  const files = new Set(html.match(/\\/_next\\/static\\/[^"'\\\\ )]+/g) || []);
  await Promise.allSettled([...files].map((f) => keep(cache, f)));
}

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(fetch(PAGE, { cache: "no-store" }).then((r) => r.ok && keepPage(r)));
});
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("message", (e) => {
  const urls = (e.data && e.data.keep) || [];
  e.waitUntil(caches.open(CACHE).then((c) => Promise.allSettled(urls.filter((u) => kept(new URL(u))).map((u) => keep(c, u)))));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (e.request.mode === "navigate" && url.origin === location.origin && url.pathname === PAGE) {
    e.respondWith((async () => {
      const saved = await caches.match(PAGE, { ignoreVary: true });
      const live = fetch(e.request).then((r) => {
        if (r.ok) e.waitUntil(keepPage(r.clone()));
        return r;
      });
      if (!saved) return live;
      // Réseau coupé ou trop lent : la copie gardée
      const slow = new Promise((ok) => setTimeout(() => ok(saved), 4000));
      return Promise.race([live.catch(() => saved), slow]);
    })());
  } else if (kept(url)) {
    e.respondWith(caches.match(e.request, { ignoreVary: true }).then((r) => r || fetch(e.request)));
  }
});
`;

export function GET() {
  return new Response(SW, {
    headers: { "Content-Type": "text/javascript; charset=utf-8", "Service-Worker-Allowed": "/accueil", "Cache-Control": "no-cache" },
  });
}
