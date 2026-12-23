const CACHE_PREFIX = "gongkao-idiom-pwa-";
const CACHE_NAME = CACHE_PREFIX + "v68";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json?v=68",
  "./apple-touch-icon.png?v=68",
  "./icon-192.png?v=68",
  "./icon-512.png?v=68",
  "./icon-maskable-512.png?v=68"
];
// Tailwind 样式脚本（外站）。<script> 不带 crossorigin，拿到的是「看不到内容」的 opaque 响应（状态码 0）：
// 以前只缓存状态码 200 的，所以它从来没被存下来，每次冷启动都要重新下载，这是白屏的一大来源。现在专门把它存进本地。
const TAILWIND_URL = "https://cdn.tailwindcss.com/3.4.17";

// v57：冷启动「先用本地缓存秒开」。
// - 安装新版本时把页面、图标全部下载进新缓存；激活后删掉旧缓存，所以下一次打开就是新版本。
// - 本站自己的文件一律先读缓存（打开不再等校园网），同时在后台去网上取一份更新缓存。
// - Tailwind 样式脚本同样先读本地缓存（第一次装好后就存下来）。
// - 别的网站的请求（GitHub 云同步接口等）完全不经过这里，原样走网络、不缓存。
self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(ASSETS.map((url) => fetch(url, { cache: "no-cache" }).then((resp) => {
        if (resp && resp.status === 200) return cache.put(url, resp);
      }).catch(() => {})).concat([
        fetch(new Request(TAILWIND_URL, { mode: "no-cors" })).then((resp) => {
          if (resp && (resp.status === 200 || resp.type === "opaque")) return cache.put(TAILWIND_URL, resp);
        }).catch(() => {})
      ]))
    )
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (req.url === TAILWIND_URL) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) => cache.match(TAILWIND_URL).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((resp) => {
          if (resp && (resp.status === 200 || resp.type === "opaque")) cache.put(TAILWIND_URL, resp.clone());
          return resp;
        });
      }))
    );
    return;
  }
  if (url.origin !== self.location.origin) return;
  const isNav = req.mode === "navigate";
  const cacheKey = isNav ? "./index.html" : req;
  const fromNetwork = (isNav ? fetch(req.url, { cache: "no-cache" }) : fetch(req))
    .then((resp) => {
      if (resp && resp.status === 200) {
        const clone = resp.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(cacheKey, clone));
      }
      return resp;
    });
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) => cache.match(cacheKey, { ignoreSearch: isNav })).then((cached) => {
      if (cached) {
        event.waitUntil(fromNetwork.catch(() => {}));
        return cached;
      }
      return fromNetwork.catch(() => caches.match("./index.html"));
    })
  );
});
