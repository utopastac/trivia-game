// Vite supplies version and the path-to-integrity map for this build.
const scope = self.registration.scope
const prefix = `trivia-game:${scope}:`
const cacheName = prefix + version
const indexURL = new URL('index.html', scope).href

self.addEventListener('install', event => {
  event.waitUntil(install())
})

async function install() {
  const cache = await caches.open(cacheName)
  // Reject a partial deployment rather than mix HTML and decks from different builds.
  const requests = Object.entries(assets).map(([path, integrity]) =>
    new Request(new URL(path, scope), { cache: 'reload', integrity }))
  await cache.addAll(requests)
  await self.skipWaiting()
}

self.addEventListener('activate', event => {
  event.waitUntil(activate())
})

async function activate() {
  const names = await caches.keys()
  await Promise.all(names.filter(name => name.startsWith(prefix) && name !== cacheName)
    .map(name => caches.delete(name)))
  await self.clients.claim()
}

self.addEventListener('fetch', event => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return
  if (request.mode === 'navigate') {
    event.respondWith(navigate(request))
  } else {
    // The integrity-checked assets are identical even when module loads send a different Origin.
    event.respondWith(caches.match(request, { cacheName, ignoreVary: true }).then(hit => hit || fetch(request)))
  }
})

async function navigate(request) {
  // Pick up new builds on the next visit without interrupting a game in progress.
  try {
    const response = await fetch(request, { cache: 'no-cache' })
    if (response.ok) return response
  } catch {
    // Offline or interrupted request.
  }
  // Relative asset URLs must resolve against the app directory, even for a deep link.
  if (new URL('.', request.url).href !== scope) return Response.redirect(scope)
  return caches.match(indexURL, { cacheName })
}
