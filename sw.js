/* 鳳梨出貨系統：讓 App 在沒網路時也打得開
 * 網頁本身：先上網拿最新版，拿不到才用手機裡存的那份（所以更新會馬上生效）
 * 後台資料（Google）：完全不經過這裡，照常由 App 自己處理斷線
 */
var CACHE = 'pb-shell-v1';
var FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // 網頁本身一定向伺服器確認有沒有新版，不沿用瀏覽器存的舊檔（GitHub 預設會讓它沿用 10 分鐘）
  var page = req.mode === 'navigate';
  e.respondWith((page ? fetch(req.url, { cache: 'no-cache' }) : fetch(req)).then(function (res) {
    if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: true }).then(function (r) { return r || caches.match('./index.html'); });
  }));
});
