const CACHE_NAME = "gongkao-idiom-pwa-v40test"; // 对照测试版：只用自己的缓存，不删正式版的缓存
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json?v=40",
  "./apple-touch-icon.png?v=40",
  "./icon-192.png?v=40",
  "./icon-512.png?v=40",
  "./icon-maskable-512.png?v=40",
  "https://cdn.tailwindcss.com/3.4.17"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {})
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.indexOf("gongkao-idiom-pwa-v40test") === 0 && k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const isNav = event.request.mode === "navigate";
  const netFetch = isNav
    ? fetch(event.request.url, { cache: "no-cache" })
    : fetch(event.request);
  event.respondWith(
    netFetch
      .then((resp) => {
        if (resp && resp.status === 200) {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return resp;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match("./index.html")))
  );
});
