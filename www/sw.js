/* LF2 Mobile PWA Service Worker — Network-first for code, Cache-first for media */
const CACHE_NAME = 'lf2-mobile-web-v5'
const MEDIA_EXT = /\.(png|jpg|jpeg|gif|svg|mp3|ogg|ico)$/i

self.addEventListener('install', function (event) {
  self.skipWaiting()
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

  if (MEDIA_EXT.test(url.pathname)) {
    // Cache-first for sprites, backgrounds, and audio
    event.respondWith(
      caches.match(event.request).then(function (cached) {
        if (cached) return cached
        return fetch(event.request).then(function (resp) {
          if (resp && resp.status === 200) {
            const copy = resp.clone()
            caches.open(CACHE_NAME).then(function (cache) { cache.put(event.request, copy) })
          }
          return resp
        })
      })
    )
  } else {
    // Network-first for HTML/CSS/JS so updates take effect immediately
    event.respondWith(
      fetch(event.request).then(function (resp) {
        if (resp && resp.status === 200) {
          const copy = resp.clone()
          caches.open(CACHE_NAME).then(function (cache) { cache.put(event.request, copy) })
        }
        return resp
      }).catch(function () {
        return caches.match(event.request)
      })
    )
  }
})
