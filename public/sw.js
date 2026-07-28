const CACHE_NAME = 'cr7-hourly-2d-v2'
const APP_SHELL = ['/', '/index.html', '/manifest.webmanifest', '/favicon.svg', '/app-icon-192.png?v=2', '/app-icon-512.png?v=2']
const DYNAMIC_MANIFEST = '/__dynamic_pwa_manifest__'

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)))
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('message', (event) => {
  if (event.data?.type !== 'UPDATE_MANIFEST' || !event.data.manifest) return

  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.put(
        DYNAMIC_MANIFEST,
        new Response(JSON.stringify(event.data.manifest), {
          headers: {
            'Content-Type': 'application/manifest+json',
            'Cache-Control': 'no-cache',
          },
        }),
      ))
      .then(() => event.ports[0]?.postMessage({ updated: true })),
  )
})

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return

  if (url.pathname === '/manifest.webmanifest') {
    event.respondWith(
      caches.match(DYNAMIC_MANIFEST).then((manifest) => manifest || fetch(event.request)),
    )
    return
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone()
          void caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy))
        }
        return response
      })
      .catch(async () => {
        const cached = await caches.match(event.request)
        if (cached) return cached
        if (event.request.mode === 'navigate') return caches.match('/index.html')
        return Response.error()
      }),
  )
})
