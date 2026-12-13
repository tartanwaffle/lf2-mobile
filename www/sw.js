/* LF2 Mobile PWA Service Worker — offline cache for www/ */
const CACHE_NAME = 'lf2-mobile-web-v2'
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './third_party/require.js',
  './game/game.js',
  './game/buildinfo.js',
  './LF/application.css',
  './LF/mobile.css',
  './LF/mobile-ui.js',
  './LF/stagemode.js',
  './LF/touchcontroller.js',
  './LF/soundpack.js',
  './LF2_19/lf2-data-bundle.js',
  './LF2_19/sound/soundpack.mp3',
  './LF2_19/sprite/icon.png'
]

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(CORE_ASSETS)
    }).then(function () {
      return self.skipWaiting()
    })
  )
})

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE_NAME }).map(function (k) { return caches.delete(k) })
      )
    }).then(function () {
      return self.clients.claim()
    })
  )
})

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  if (url.origin !== self.location.origin) return

  event.respondWith(
    caches.match(event.request).then(function (cached) {
      if (cached) return cached
      return fetch(event.request).then(function (resp) {
        if (resp && resp.status === 200) {
          const copy = resp.clone()
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(event.request, copy)
          })
        }
        return resp
      })
    })
  )
})
