import { shuffle } from '../utils/shuffle'
import generatedCards from './cards.json'
import { CATEGORIES } from './categories'

const difficulties = ['easy', 'medium', 'hard'] as const
type Difficulty = typeof difficulties[number]
type Counts = Record<Difficulty, number>
type Pool = Record<Difficulty, CardEntry[]>

export interface CardEntry {
  id: string
  category: number
  question: string
  answer: string
  difficulty: Difficulty
  fact?: string
  tricksy: boolean
}

export interface TriviaCardData {
  id: string
  entries: CardEntry[]
}

export type DeckSettings = {
  category: number | null
  mix: Counts
}

export const DEFAULT_SETTINGS: DeckSettings = {
  category: null,
  mix: { easy: 35, medium: 47, hard: 18 },
}

export const DEFAULT_PACK = 'classic'
export const PACKS = [
  { id: DEFAULT_PACK, name: 'Classic' },
  { id: '2026', name: '2026' },
  { id: 'children-7-12', name: 'Children aged 7 to 12' },
  { id: 'pub-quiz', name: 'The Great British Pub Quiz' },
  { id: 'christmas', name: 'Christmas' },
] as const
export type PackId = typeof PACKS[number]['id']

// Missing packs remain unavailable until their source has been generated.
const generatedPacks = import.meta.glob<TriviaCardData[]>('./packs/*.json', { eager: true, import: 'default' })
const collections = new Map(PACKS.map(({ id }) => {
  const cards = id === DEFAULT_PACK ? generatedCards as TriviaCardData[] : generatedPacks[`./packs/${id}.json`] ?? []
  const pools = CATEGORIES.map((_, category) => {
    const pool: Pool = { easy: [], medium: [], hard: [] }
    for (const card of cards) {
      const entry = card.entries[category]
      pool[entry.difficulty].push(entry)
    }
    return pool
  })
  return [id, { cards, pools }] as const
}))

export function isPackAvailable(packId: PackId): boolean {
  return (collections.get(packId)?.cards.length ?? 0) > 0
}

export function getQuestionCount(packId: PackId): number {
  return (collections.get(packId)?.cards.length ?? 0) * CATEGORIES.length
}

function quotas(total: number, mix: Counts): Counts {
  const counts = { easy: 0, medium: 0, hard: 0 }
  let extra = total
  for (const level of difficulties) {
    counts[level] = Math.floor(total * mix[level] / 100)
    extra -= counts[level]
  }
  // Integer remainders keep ties in easy, medium, hard order.
  const order = [...difficulties].sort((a, b) => (total * mix[b]) % 100 - (total * mix[a]) % 100)
  for (const level of order.slice(0, extra)) counts[level]++
  return counts
}

function poolSize(pool: Pool) {
  return pool.easy.length + pool.medium.length + pool.hard.length
}

function allocate(selected: Pool[], count: number, counts: Counts) {
  const slots = count * CATEGORIES.length / selected.length
  const left = { ...counts }
  const allocation: Counts[] = []

  for (const [column, pool] of selected.entries()) {
    const rest = selected.slice(column + 1)
    let remainder = column
    const limits = difficulties.map(level => {
      const share = counts[level] + remainder
      remainder = share % selected.length
      // Bound the round-robin share by this category's supply and what the
      // remaining categories can take while still filling every slot.
      const min = Math.max(0, left[level] - rest.reduce((sum, other) => sum + Math.min(slots, other[level].length), 0))
      // Each remaining category can omit only its own surplus questions.
      const required = rest.reduce((sum, other) => sum + Math.max(0, other[level].length - (poolSize(other) - slots)), 0)
      const max = Math.min(pool[level].length, left[level] - required)
      const take = Math.max(min, Math.min(Math.floor(share / selected.length), max))
      return { level, min, max, take }
    })
    let gap = slots - limits.reduce((sum, limit) => sum + limit.take, 0)
    const takes: Counts = { easy: 0, medium: 0, hard: 0 }
    for (const { level, min, max, take } of limits) {
      if (min > max) return null
      takes[level] = Math.max(min, Math.min(take + gap, max))
      gap -= takes[level] - take
      left[level] -= takes[level]
    }
    if (gap !== 0) return null
    allocation.push(takes)
  }
  return allocation
}

function planDeck({ category, mix }: DeckSettings, packId: PackId, excluded: ReadonlySet<string>) {
  const collection = collections.get(packId)
  if (!collection?.cards.length) return null
  const { cards, pools } = collection
  if (category !== null && (!Number.isInteger(category) || !pools[category])) return null
  if (!mix || Object.keys(mix).length !== difficulties.length) return null
  let total = 0
  for (const level of difficulties) {
    const value = mix[level]
    if (!Number.isInteger(value) || value < 0 || value > 100) return null
    total += value
  }
  if (total !== 100) return null

  const categories = category === null ? pools : [pools[category]]
  const unplayed = (entry: CardEntry) => !excluded.has(entry.id)
  const selected = excluded.size === 0 ? categories : categories.map(pool => ({
    easy: pool.easy.filter(unplayed),
    medium: pool.medium.filter(unplayed),
    hard: pool.hard.filter(unplayed),
  }))
  const supply = Object.fromEntries(difficulties.map(level => [
    level, selected.reduce((sum, pool) => sum + pool[level].length, 0),
  ])) as Counts
  const maximum = Math.floor(Math.min(...selected.map(poolSize)) * selected.length / CATEGORIES.length)
  // Largest-remainder quotas need not increase monotonically with pack size.
  for (let count = maximum; count > 0; count--) {
    const counts = quotas(count * CATEGORIES.length, mix)
    if (difficulties.every(level => counts[level] <= supply[level])) {
      const allocation = allocate(selected, count, counts)
      if (allocation) return { count, selected, allocation, cards }
    }
  }
  return null
}

export function getCardCount(
  settings: DeckSettings, packId: PackId = DEFAULT_PACK, excluded: ReadonlySet<string> = new Set(),
): number {
  return planDeck(settings, packId, excluded)?.count ?? 0
}

// Exchange matching slots between cards, keeping the category order intact.
function spread(rows: CardEntry[][], matches: (entry: CardEntry) => boolean, keepDifficulty: boolean) {
  const missing = rows.filter(row => !row.some(matches))
  for (const row of rows) {
    if (!missing.length) break
    let spare = row.filter(matches).length - 1
    for (const [i, entry] of row.entries()) {
      if (spare <= 0) break
      if (!matches(entry)) continue
      const target = missing.findIndex(other => !keepDifficulty || other[i].difficulty === entry.difficulty)
      if (target < 0) continue
      const [other] = missing.splice(target, 1)
      row[i] = other[i]
      other[i] = entry
      spare--
    }
  }
}

export function buildDeck(
  settings: DeckSettings, packId: PackId = DEFAULT_PACK, excluded: ReadonlySet<string> = new Set(),
): TriviaCardData[] {
  const plan = planDeck(settings, packId, excluded)
  if (!plan) throw new RangeError('Choose an available pack, a valid category and whole percentages totalling 100%.')

  const { count, selected, allocation } = plan
  const rows = Array.from({ length: count }, (): CardEntry[] => [])
  for (const [column, pool] of selected.entries()) {
    const questions = difficulties.flatMap(level => shuffle(pool[level]).slice(0, allocation[column][level]))
    shuffle(questions).forEach((entry, i) => rows[i % count].push(entry))
  }

  spread(rows, entry => entry.difficulty === 'easy', false)
  spread(rows, entry => entry.tricksy, true)

  return rows.map((entries, i) => ({ id: plan.cards[i].id, entries }))
}
