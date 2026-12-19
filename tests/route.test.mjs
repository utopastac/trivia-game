import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { createServer } from 'vite'

const vite = await createServer({ appType: 'custom', server: { middlewareMode: true, hmr: false } })
after(() => vite.close())

const { DEFAULT_SETTINGS } = await vite.ssrLoadModule('/src/data/cards.ts')
const { DESCRIBE_PACKS } = await vite.ssrLoadModule('/src/data/describe.ts')
const { formatRoute, parseRoute } = await vite.ssrLoadModule('/src/data/route.ts')

test('formats and parses Trivia routes with optional filters', () => {
  const plain = { mode: 'trivia', packId: 'pub-quiz', settings: DEFAULT_SETTINGS, includePlayed: true }
  assert.equal(formatRoute(plain), '#/trivia/pub-quiz')
  assert.deepEqual(parseRoute('#/trivia/pub-quiz'), plain)

  const custom = {
    mode: 'trivia',
    packId: '2026',
    settings: { category: 3, mix: { easy: 20, medium: 50, hard: 30 } },
    includePlayed: false,
  }
  const hash = formatRoute(custom)
  assert.equal(hash, '#/trivia/2026?cat=3&mix=20%2C50%2C30&fresh=1')
  assert.deepEqual(parseRoute(hash), custom)
})

test('formats and parses Describe It routes', () => {
  for (const pack of DESCRIBE_PACKS) {
    const route = { mode: 'describe', pack }
    const hash = formatRoute(route)
    assert.equal(hash, `#/describe/${pack.id}`)
    assert.deepEqual(parseRoute(hash), route)
  }
})

test('ignores empty or invalid routes and sanitizes bad query params', () => {
  assert.equal(parseRoute(''), null)
  assert.equal(parseRoute('#/'), null)
  assert.equal(parseRoute('#/trivia/unknown'), null)
  assert.equal(parseRoute('#/describe/unknown'), null)
  assert.equal(parseRoute('#/other/thing'), null)

  assert.deepEqual(parseRoute('#/trivia/classic?cat=99&mix=50,50,50'), {
    mode: 'trivia',
    packId: 'classic',
    settings: DEFAULT_SETTINGS,
    includePlayed: true,
  })
})
