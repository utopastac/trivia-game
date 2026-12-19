import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'vite'

const scope = 'https://example.org/games/trivia/'

async function productionBuild(release) {
  const { output } = await build({
    logLevel: 'silent',
    build: { write: false },
    plugins: [{ name: 'test-release', transformIndexHtml: html => html.replace('</head>', `<meta name="release" content="${release}"></head>`) }],
  })
  return new Map(output.map(file => [file.fileName, file]))
}

const files = await productionBuild(1)

async function install(buildFiles, caches) {
  const handlers = {}
  runInNewContext(buildFiles.get('sw.js').source, {
    URL, Request, Response, caches,
    self: {
      registration: { scope },
      addEventListener: (name, handler) => { handlers[name] = handler },
      skipWaiting() {},
      clients: { claim() {} },
    },
    fetch: async () => { throw new Error('offline') },
  })
  await new Promise(resolve => handlers.install({ waitUntil: resolve }))
  return handlers
}

test('the scoped worker caches the complete build, including every local deck', async () => {
  const modules = [...files.values()].flatMap(file => Object.keys(file.modules ?? {}))
  for (const pack of readdirSync('src/data/packs').filter(name => name.endsWith('.json'))) {
    assert.ok(modules.some(id => id.endsWith(`/src/data/packs/${pack}`)), pack)
  }
  for (const pack of ['describe-standard', 'describe-children']) {
    assert.ok(modules.some(id => id.endsWith(`/src/data/${pack}.json`)), pack)
  }
  const cached = new Map()
  const handlers = await install(files, {
    open: () => ({
      addAll(requests) {
        for (const request of requests) {
          assert.ok(request.url.startsWith(scope))
          const path = request.url.slice(scope.length)
          const file = files.get(path)
          const body = file?.source ?? file?.code ?? readFileSync(`public/${path}`)
          assert.equal(request.integrity, `sha256-${createHash('sha256').update(body).digest('base64')}`, path)
          cached.set(request.url, body)
        }
      },
    }),
    match: async (key, options) => {
      // Simulate a host serving Vary: Origin and a module request with an Origin header.
      if (key.headers?.Origin && !options.ignoreVary) return undefined
      return cached.get(key.url ?? key)
    },
  })
  const request = (url, mode) => new Promise(resolve => {
    handlers.fetch({ request: { method: 'GET', url, mode, headers: { Origin: new URL(scope).origin } }, respondWith: resolve })
  })
  assert.equal(await request(`${scope}?offline`, 'navigate'), files.get('index.html').source)
  for (const [path, file] of files) {
    if (path !== 'sw.js') assert.equal(await request(scope + path), file.source ?? file.code)
  }
  const manifest = JSON.parse(await request(scope + 'manifest.webmanifest'))
  for (const icon of manifest.icons) assert.ok(cached.has(new URL(icon.src, scope).href))
})

test('an HTML-only release replaces only this installation’s cache', async () => {
  const names = new Set(['other-app', `trivia-game:${scope}another/:existing`])
  async function update(buildFiles) {
    let active
    const handlers = await install(buildFiles, {
      open(name) {
        active = name
        names.add(name)
        return { addAll() {} }
      },
      keys: () => [...names],
      delete: name => names.delete(name),
    })
    await new Promise(resolve => handlers.activate({ waitUntil: resolve }))
    return active
  }
  const first = await update(files)
  const second = await update(await productionBuild(2))
  assert.notEqual(first, second)
  assert.deepEqual([...names], ['other-app', `trivia-game:${scope}another/:existing`, second])
})
