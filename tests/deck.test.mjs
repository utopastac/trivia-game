import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { createServer } from 'vite'

const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
after(() => vite.close())
const { DEFAULT_PACK, DEFAULT_SETTINGS, PACKS, buildDeck, getCardCount, isPackAvailable } = await vite.ssrLoadModule('/src/data/cards.ts')
const { loadPlayed, savePlayed } = await vite.ssrLoadModule('/src/data/history.ts')
const { DESCRIBE_PACKS } = await vite.ssrLoadModule('/src/data/describe.ts')
const { useAppStore, shuffleWithCut } = await vite.ssrLoadModule('/src/store/useAppStore.ts')

function checkDeck(settings, expectedCount, packId, excluded = new Set()) {
  const cards = buildDeck(settings, packId, excluded)
  assert.equal(cards.length, getCardCount(settings, packId, excluded))
  assert.equal(cards.length, expectedCount)
  for (const card of cards) {
    assert.equal(card.entries.length, 6)
    card.entries.forEach((entry, i) => assert.equal(entry.category, settings.category ?? i))
  }
  const questions = cards.flatMap(card => card.entries)
  assert.equal(new Set(questions.map(q => q.id)).size, questions.length)
  assert.ok(questions.every(q => !excluded.has(q.id)))
  for (const [level, percent] of Object.entries(settings.mix)) {
    const actual = questions.filter(q => q.difficulty === level).length
    assert.ok(Math.abs(actual - questions.length * percent / 100) < 1, `${actual} ${level} questions`)
  }
  return cards
}

test('the classic deck deals the whole collection, one question from each category', () => {
  assert.equal(useAppStore.getState().packId, DEFAULT_PACK)
  const cards = checkDeck(DEFAULT_SETTINGS, 600)
  assert.ok(cards.every(card => card.entries.some(entry => entry.difficulty === 'easy')))
})

test('Describe It deals complete, distinct prompts in each pack without affecting trivia history', t => {
  mockStorage(t)
  const original = useAppStore.getState()
  t.after(() => useAppStore.setState(original, true))
  const { startDeck, startDescribe, setFlipped, setCurrent } = original
  const settings = { ...DEFAULT_SETTINGS, category: 3 }
  startDeck(settings, 'christmas', false)
  setFlipped(0, true)
  const trivia = useAppStore.getState()
  const played = loadPlayed('christmas')
  for (const [pack, count] of [[DESCRIBE_PACKS[0], 700], [DESCRIBE_PACKS[1], 200]]) {
    setCurrent(3)
    startDescribe(pack)
    const state = useAppStore.getState()
    assert.equal(state.describePack, pack)
    assert.equal(state.current, 0)
    assert.deepEqual(state.flipped, {})
    assert.equal(state.cards.length, count)
    assert.equal(new Set(state.cardOrder).size, count)
    const prompts = state.cardOrder.flatMap(i => {
      const card = state.cards[i]
      assert.equal(card.prompts.length, 6, card.id)
      return card.prompts.map(prompt => {
        assert.ok(prompt.trim() && prompt === prompt.trim(), card.id)
        return prompt.toLowerCase()
      })
    })
    assert.equal(new Set(prompts).size, count * 6)
    setFlipped(0, true)
    assert.deepEqual(useAppStore.getState().flipped, { 0: true })
    assert.deepEqual(loadPlayed('christmas'), played)
  }
  const current = useAppStore.getState()
  current.startDeck(current.settings)
  const restored = useAppStore.getState()
  assert.equal(restored.describePack, null)
  assert.equal(restored.packId, trivia.packId)
  assert.equal(restored.settings, settings)
  assert.equal(restored.includePlayed, false)
  assert.ok(restored.cards.every(card => card.entries.every(entry => !played.has(entry.id))))
})

test('Describe It reveals once per card, keeps discard orientation, and covers the active card on restore and shuffle', t => {
  const original = useAppStore.getState()
  t.after(() => useAppStore.setState(original, true))
  const { startDescribe, setFlipped, setCurrent, requestShuffle, completeShuffle } = original
  startDescribe(DESCRIBE_PACKS[0])
  setFlipped(0, true)
  const revealed = useAppStore.getState()
  setFlipped(0, false)
  setFlipped(0, true)
  setFlipped(1, true)
  assert.equal(useAppStore.getState(), revealed)
  setCurrent(1)
  assert.deepEqual(useAppStore.getState().flipped, { 0: true })
  setFlipped(1, true)
  assert.deepEqual(useAppStore.getState().flipped, { 0: true, 1: true })
  setCurrent(0)
  assert.deepEqual(useAppStore.getState().flipped, {})
  setFlipped(0, true)
  requestShuffle()
  completeShuffle(shuffleWithCut(revealed.cardOrder, 0, 3))
  assert.deepEqual(useAppStore.getState().flipped, {})
})

test('ticks apply only to the revealed Describe It card and clear when it leaves play', t => {
  const original = useAppStore.getState()
  t.after(() => useAppStore.setState(original, true))
  const { startDescribe, setFlipped, setCurrent, togglePrompt, requestShuffle, completeShuffle } = original
  const ticks = () => useAppStore.getState().completedPrompts
  for (const pack of DESCRIBE_PACKS) {
    startDescribe(pack)
    togglePrompt(0)
    assert.equal(ticks().size, 0)
    setFlipped(0, true)
    for (const index of [3, 1, 5, 0, 4, 2]) togglePrompt(index)
    assert.equal(ticks().size, 6)
    togglePrompt(3)
    assert.deepEqual(ticks(), new Set([0, 1, 2, 4, 5]))
    setCurrent(1)
    assert.equal(ticks().size, 0)
    setFlipped(1, true)
    togglePrompt(1)
    setCurrent(0)
    assert.equal(ticks().size, 0)
    setFlipped(0, true)
    togglePrompt(2)
    requestShuffle()
    completeShuffle(shuffleWithCut(useAppStore.getState().cardOrder, 0, 3))
    assert.equal(ticks().size, 0)
  }
})

for (const packId of ['2026', 'children-7-12', 'pub-quiz', 'christmas']) {
  test(`${packId} deals 80 cards and honours played questions across category changes`, () => {
    assert.ok(isPackAvailable(packId))
    const fullDeck = checkDeck(DEFAULT_SETTINGS, 80, packId)
    const settings = { ...DEFAULT_SETTINGS, category: 5 }
    const medium = fullDeck.map(card => card.entries[5]).filter(q => q.difficulty === 'medium')
    checkDeck(settings, 11, packId, new Set(medium.slice(0, 6).map(q => q.id)))
    const cards = checkDeck(settings, 13, packId)
    const played = new Set(cards.flatMap(card => card.entries.map(q => q.id)))
    assert.equal(getCardCount(settings, packId, played), 0)
    assert.throws(() => buildDeck(settings, packId, played), RangeError)
    checkDeck(DEFAULT_SETTINGS, 2, packId, played)
    checkDeck({ ...settings, category: 0 }, 13, packId, played)
    assert.equal(getCardCount(DEFAULT_SETTINGS, packId), 80)
  })
}

test('custom quotas reserve enough easy questions for a category with no other options', () => {
  const entries = buildDeck(DEFAULT_SETTINGS).map(card => card.entries[5])
  const easy = entries.filter(q => q.difficulty === 'easy').slice(0, 6)
  const played = new Set(entries.filter(q => !easy.includes(q)).map(q => q.id))
  const settings = { category: null, mix: { easy: 20, medium: 80, hard: 0 } }
  checkDeck(settings, 6, DEFAULT_PACK, played)
  assert.equal(getCardCount({ ...settings, mix: { easy: 0, medium: 100, hard: 0 } }, DEFAULT_PACK, played), 0)
})

function mockStorage(t) {
  const values = new Map()
  globalThis.window = {
    localStorage: {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
      removeItem: key => values.delete(key),
    },
  }
  t.after(() => { delete globalThis.window })
  return values
}

test('played IDs persist separately by pack and clearing removes only that pack', t => {
  const storage = mockStorage(t)
  const ids = new Set(['GEO-001', 'GEO-002'])
  savePlayed('pub-quiz', ids)
  savePlayed('christmas', new Set(['GEO-001']))
  assert.deepEqual(loadPlayed('pub-quiz'), ids)
  assert.deepEqual(loadPlayed('classic'), new Set())
  savePlayed('pub-quiz', new Set())
  assert.equal(storage.size, 1)
  assert.deepEqual(loadPlayed('pub-quiz'), new Set())
  assert.deepEqual(loadPlayed('christmas'), new Set(['GEO-001']))
})

test('only revealing answers records questions, without changing the current deal', t => {
  mockStorage(t)
  const initial = useAppStore.getState()
  t.after(() => useAppStore.setState(initial, true))
  const { setCurrent, setFlipped, startDeck, clearPlayed, packId, cards, cardOrder } = initial
  setCurrent(1)
  assert.equal(loadPlayed(packId).size, 0)
  const ids = new Set(cards[cardOrder[1]].entries.map(entry => entry.id))
  setFlipped(1, true)
  initial.togglePrompt(0)
  assert.equal(useAppStore.getState().completedPrompts.size, 0)
  setFlipped(1, false)
  setFlipped(1, true)
  assert.deepEqual(loadPlayed(packId), ids)
  assert.equal(useAppStore.getState().cards, cards)
  startDeck(DEFAULT_SETTINGS, packId, false)
  const filtered = useAppStore.getState()
  assert.equal(filtered.cards.length, getCardCount(DEFAULT_SETTINGS, packId, ids))
  assert.ok(filtered.cards.every(card => card.entries.every(entry => !ids.has(entry.id))))
  assert.deepEqual(filtered.flipped, {})
  clearPlayed(packId)
  assert.equal(loadPlayed(packId).size, 0)
  startDeck(DEFAULT_SETTINGS)
  assert.equal(useAppStore.getState().cards.length, cards.length)
})

test('invalid saved history is ignored without losing valid IDs', t => {
  const storage = mockStorage(t)
  t.mock.method(console, 'warn', () => {})
  savePlayed('2026', new Set(['GEO-001']))
  const [key] = storage.keys()
  for (const invalid of ['{', 'null', '{}']) {
    storage.set(key, invalid)
    assert.deepEqual(loadPlayed('2026'), new Set())
  }
  storage.set(key, '["GEO-001", null, 3, " ", "GEO-001"]')
  assert.deepEqual(loadPlayed('2026'), new Set(['GEO-001']))
})

test('blocked storage degrades safely but unexpected errors propagate', t => {
  mockStorage(t)
  t.mock.method(console, 'warn', () => {})
  const fail = () => { throw new DOMException('Blocked', 'SecurityError') }
  window.localStorage = { getItem: fail, setItem: fail, removeItem: fail }
  assert.deepEqual(loadPlayed('classic'), new Set())
  savePlayed('classic', new Set(['GEO-001']))
  savePlayed('classic', new Set())
  window.localStorage = {}
  assert.throws(() => loadPlayed('classic'), TypeError)
  assert.throws(() => savePlayed('classic', new Set()), TypeError)
})

const fixtureCards = Object.fromEntries(['classic', '2026', 'children-7-12'].map(packId => [
  `./packs/${packId}.json`,
  Array.from({ length: packId === 'classic' ? 600 : 80 }, (_, i) => ({
    id: `card-${String(i + 1).padStart(3, '0')}`,
    entries: Array.from({ length: 6 }, (_, category) => ({
      id: `${packId}-${category}-${i}`, category, question: `${packId} question ${i}`,
      answer: `${i}`,
      difficulty: i < (packId === 'classic' ? 210 : 28) ? 'easy'
        : i < (packId === 'classic' ? 492 : category < 2 ? 65 : 66) ? 'medium' : 'hard',
      tricksy: false,
    })),
  })),
]))
const packVite = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  plugins: [{
    name: 'generated-pack-fixtures',
    enforce: 'pre',
    transform(code, id) {
      if (!id.endsWith('/src/data/cards.ts')) return
      const loader = "import.meta.glob<TriviaCardData[]>('./packs/*.json', { eager: true, import: 'default' })"
      assert.ok(code.includes(loader))
      return code.replace(loader, JSON.stringify(fixtureCards))
        .replace("import generatedCards from './cards.json'", `const generatedCards = ${JSON.stringify(fixtureCards['./packs/classic.json'])}`)
    },
  }],
})
after(() => packVite.close())
const packData = await packVite.ssrLoadModule('/src/data/cards.ts')
const { useAppStore: packStore } = await packVite.ssrLoadModule('/src/store/useAppStore.ts')

test('new packs preserve percentage quotas, category order and question uniqueness', () => {
  for (const packId of ['2026', 'children-7-12']) {
    assert.ok(packData.isPackAvailable(packId))
    for (const category of [null, 0, 1, 2, 3, 4, 5]) {
      const settings = { category, mix: DEFAULT_SETTINGS.mix }
      const cards = packData.buildDeck(settings, packId)
      assert.equal(cards.length, category === null ? 80 : 13)
      assert.equal(cards.length, packData.getCardCount(settings, packId))
      const entries = cards.flatMap(card => card.entries)
      assert.equal(new Set(entries.map(entry => entry.id)).size, entries.length)
      assert.ok(entries.every(entry => entry.id.startsWith(packId)))
      for (const card of cards) {
        assert.equal(card.entries.length, 6)
        card.entries.forEach((entry, i) => assert.equal(entry.category, category ?? i))
      }
      for (const [level, percent] of Object.entries(settings.mix)) {
        assert.ok(Math.abs(entries.filter(e => e.difficulty === level).length - entries.length * percent / 100) < 1)
      }
      if (category === null) {
        assert.deepEqual(['easy', 'medium', 'hard'].map(level => entries.filter(e => e.difficulty === level).length), [168, 226, 86])
        for (let column = 0; column < 6; column++) {
          assert.deepEqual(['easy', 'medium', 'hard'].map(level => cards.filter(c => c.entries[column].difficulty === level).length),
            column < 2 ? [28, 37, 15] : [28, 38, 14])
        }
      }
    }
  }
})

test('unequal category supplies still fill complete cards for custom difficulty mixes', () => {
  for (const packId of ['2026', 'children-7-12']) {
    for (const [mix, expectedCount] of [
      [{ easy: 34, medium: 50, hard: 16 }, 75],
      [{ easy: 23, medium: 36, hard: 41 }, 35],
      [{ easy: 0, medium: 100, hard: 0 }, 37],
      [{ easy: 0, medium: 0, hard: 100 }, 14],
    ]) {
      const settings = { category: null, mix }
      const cards = packData.buildDeck(settings, packId)
      assert.equal(cards.length, expectedCount)
      assert.equal(packData.getCardCount(settings, packId), expectedCount)
      const entries = cards.flatMap(card => card.entries)
      assert.equal(new Set(entries.map(entry => entry.id)).size, entries.length)
      for (const card of cards) {
        assert.equal(card.entries.length, 6)
        card.entries.forEach((entry, column) => assert.equal(entry.category, column))
      }
      for (const [level, percent] of Object.entries(mix)) {
        assert.ok(Math.abs(entries.filter(e => e.difficulty === level).length - entries.length * percent / 100) < 1)
      }
    }
  }
})

test('switching packs clears discards and order, preserves settings and visibility, and respects shuffle lock', () => {
  const settings = { category: 2, mix: { easy: 50, medium: 30, hard: 20 } }
  const { startDeck, setCurrent, toggleShowEasy, requestShuffle, completeShuffle } = packStore.getState()
  startDeck(settings)
  toggleShowEasy()
  for (const packId of ['2026', 'children-7-12', 'classic']) {
    setCurrent(4)
    const previous = packStore.getState()
    startDeck(previous.settings, packId)
    const state = packStore.getState()
    assert.equal(state.packId, packId)
    assert.equal(state.settings, settings)
    assert.equal(state.showEasy, true)
    assert.equal(state.current, 0)
    assert.notEqual(state.cardOrder, previous.cardOrder)
    assert.equal(new Set(state.cardOrder).size, state.cards.length)
    assert.ok(state.cards.flatMap(c => c.entries).every(e => e.category === 2))
    startDeck(settings)
    assert.equal(packStore.getState().packId, packId)
  }
  requestShuffle()
  const locked = packStore.getState()
  startDeck(settings, '2026')
  assert.equal(packStore.getState(), locked)
  completeShuffle(locked.cardOrder)
})

test('changing the table keeps the live deck and persists across pack changes', (t) => {
  const original = packStore.getState()
  t.after(() => packStore.setState(original, true))
  original.setCurrent(4)
  const before = packStore.getState()
  before.setTableFinish('walnut')
  const after = packStore.getState()
  assert.equal(after.tableFinish, 'walnut')
  assert.equal(after.cards, before.cards)
  assert.equal(after.cardOrder, before.cardOrder)
  assert.equal(after.current, before.current)
  assert.equal(after.settings, before.settings)
  after.startDeck(DEFAULT_SETTINGS, '2026')
  assert.equal(packStore.getState().tableFinish, 'walnut')
})

test('unknown packs cannot replace a live deck', () => {
  const before = packStore.getState()
  assert.equal(packData.getCardCount(DEFAULT_SETTINGS, 'missing'), 0)
  assert.throws(() => before.startDeck(DEFAULT_SETTINGS, 'missing'), RangeError)
  assert.equal(packStore.getState(), before)
})

for (const { id } of PACKS.filter(pack => !isPackAvailable(pack.id))) {
  test(`the unavailable ${id} pack cannot replace a live deck`, () => {
    const before = useAppStore.getState()
    assert.equal(getCardCount(DEFAULT_SETTINGS, id), 0)
    assert.throws(() => before.startDeck(DEFAULT_SETTINGS, id), RangeError)
    assert.equal(useAppStore.getState(), before)
  })
}

test('difficulty percentages apply to complete packs including single-category and all-hard decks', () => {
  const mix = { easy: 50, medium: 30, hard: 20 }
  checkDeck({ category: null, mix }, 420)
  checkDeck({ category: 0, mix }, 70)
  checkDeck({ category: 5, mix: { easy: 0, medium: 0, hard: 100 } }, 18)
  checkDeck({ category: null, mix: { easy: 23, medium: 36, hard: 41 } }, 263)
  checkDeck({ category: 3, mix: { easy: 23, medium: 36, hard: 41 } }, 44)
})

test('invalid percentages cannot replace a live deck', () => {
  const original = useAppStore.getState()
  for (const mix of [
    { easy: 40, medium: 50, hard: 20 },
    { easy: -5, medium: 100, hard: 5 },
    { easy: 0.5, medium: 0.5, hard: 99 },
  ]) {
    const settings = { category: null, mix }
    assert.equal(getCardCount(settings), 0)
    assert.throws(() => original.startDeck(settings), RangeError)
    assert.equal(useAppStore.getState(), original)
  }
})

test('starting a new deck clears the pile, whereas cutting it keeps discards and moves the top packet to the bottom', () => {
  const { setCurrent, startDeck, requestShuffle, completeShuffle } = useAppStore.getState()
  setCurrent(12)
  startDeck({ category: 2, mix: DEFAULT_SETTINGS.mix })
  const { current, cards, cardOrder } = useAppStore.getState()
  assert.equal(current, 0)
  assert.equal(cardOrder.length, 100)
  assert.ok(cardOrder.every(i => cards[i].entries.every(q => q.category === 2)))
  setCurrent(4)
  requestShuffle()
  completeShuffle(shuffleWithCut(cardOrder, 4, 3))
  const shuffled = useAppStore.getState()
  assert.equal(shuffled.current, 4)
  assert.deepEqual(shuffled.cardOrder.slice(0, 4), cardOrder.slice(0, 4))
  assert.deepEqual(shuffled.cardOrder.slice(-3), cardOrder.slice(4, 7))
  assert.equal(new Set(shuffled.cardOrder).size, cards.length)
})
