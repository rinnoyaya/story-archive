// 劇情歸檔室：讓工具沒有網路也能打開。只存工具本身的檔案，你的劇情不會經過這裡。
// 更新工具時，把下面的版本號加 1（例如 v3），已經加到主畫面的人下次打開就會換成新版。
const VERSION = "v2", CACHE = "story-archive-" + VERSION;
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./apple-touch-icon.png", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png"];

self.addEventListener("install", e => {
  // cache: "reload" → 安裝時一定從網路拿最新檔案，不用瀏覽器暫存的舊檔
  e.waitUntil(caches.open(CACHE)
    .then(c => Promise.all(CORE.map(u => fetch(new Request(u, {cache: "reload"})).then(r => { if (r.ok) return c.put(u, r); }).catch(() => {}))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  // 只清這個工具自己的舊快取（同一個網域下還有其他工具）
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("story-archive-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  // 頁面：有網路就一定拿最新版，離線時才用存起來的
  if (req.mode === "navigate") {
    e.respondWith(fetch(req.url, {cache: "no-store"})
      .then(r => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put("./index.html", cp)); } return r; })
      .catch(() => caches.open(CACHE).then(c => c.match("./index.html"))));
    return;
  }
  e.respondWith(caches.open(CACHE).then(c => c.match(req)).then(hit => hit || fetch(req)));
});
