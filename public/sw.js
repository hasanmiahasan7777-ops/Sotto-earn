// SottoEarn service worker — public/sw.js (MERGED: Monetag Push + PWA)
// Ek file e duto kaj: Monetag Push ad + PWA cache.
// Alada kore Monetag sw.js ba PWA sw.js upload korbe na — ekta file
// arektake overwrite kore dibe. Eitai public/sw.js hisebe bosabe.

// ===== Monetag Push =====
self.options = {
    "domain": "3nbf4.com",
    "zoneId": 12436723
}
self.lary = ""
importScripts('https://3nbf4.com/act/files/service-worker.min.js?r=sw')

// ===== PWA cache (SottoEarn) =====
// Cache-first for same-origin files, network fallback. Supabase API calls
// (cross-origin) are never cached. Bump CACHE name on big updates.
const CACHE = 'sottoearn-v2';
const ASSETS = ['/', '/index.html', '/manifest.json', '/icon-192.png', '/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then((cached) => {
      if (cached) return cached;
      return fetch(e.request)
        .then((res) => {
          if (res.ok && new URL(e.request.url).origin === location.origin) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copy));
          }
          return res;
        })
        .catch(() => caches.match('/index.html'));
    })
  );
});
