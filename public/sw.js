/* KalaSetu service worker: app-shell + runtime caching for offline access to previously visited content.
   Authenticated API traffic (Supabase) is intentionally NOT cached here to avoid storing private data. */
const VERSION = 'kalasetu-v1'
const SHELL = ['/', '/index.html', '/favicon.svg', '/manifest.webmanifest']

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.hostname.endsWith('supabase.co')) return // never cache API / auth / storage-private traffic

  // Navigations: network first, fall back to cached app shell
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => { const copy = r.clone(); caches.open(VERSION).then((c) => c.put('/index.html', copy)); return r }).catch(() => caches.match('/index.html')))
    return
  }
  // Same-origin assets & fonts: stale-while-revalidate
  if (url.origin === location.origin || url.hostname.includes('fonts.g')) {
    e.respondWith(
      caches.match(req).then((cached) => {
        const net = fetch(req).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(VERSION).then((c) => c.put(req, copy)) } return r }).catch(() => cached)
        return cached || net
      })
    )
  }
})
