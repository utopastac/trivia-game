import { create } from 'zustand'
import { buildDeck, DEFAULT_PACK, DEFAULT_SETTINGS, PACKS, type DeckSettings, type PackId } from '../data/cards'
import type { DescribePack, GameCard } from '../data/describe'
import { loadPlayed, savePlayed } from '../data/history'
import { readCurrentRoute } from '../data/route'
import { loadTableFinish, saveTableFinish, type TableFinish } from '../data/tables'
import { loadTextSize, saveTextSize, type TextSize } from '../data/textSize'
import { loadTimerEnabled, saveTimerEnabled } from '../data/timer'
import { shuffle } from '../utils/shuffle'

export function shuffleWithCut(order: number[], current = 0, cutSize = 0): number[] {
  const remaining = shuffle(order.slice(current + cutSize))
  return [...order.slice(0, current), ...remaining, ...order.slice(current, current + cutSize)]
}

function faceDown() {
  return { flipped: {}, completedPrompts: new Set<number>() }
}

function deal(cards: GameCard[], deckName: string) {
  return { cards, deckName, cardOrder: shuffle(cards.map((_, i) => i)), current: 0, ...faceDown() }
}

function newDeck(settings: DeckSettings, packId: PackId, excluded?: ReadonlySet<string>) {
  const cards = buildDeck(settings, packId, excluded)
  const pack = PACKS.find(({ id }) => id === packId)
  if (!pack) throw new RangeError(`Unknown trivia pack: ${packId}`)
  return { settings, packId, describePack: null, ...deal(cards, pack.name) }
}

function newDescribe(describePack: DescribePack) {
  const cards = describePack.rows.map((prompts, i) => ({ id: `describe-${describePack.id}-${i}`, prompts }))
  const name = describePack.id === 'children' ? 'Describe It: Children' : 'Describe It'
  return { describePack, ...deal(cards, name) }
}

function initialGame(played: ReadonlyMap<PackId, ReadonlySet<string>>) {
  const route = readCurrentRoute()
  if (route?.mode === 'describe') {
    return { settings: DEFAULT_SETTINGS, packId: DEFAULT_PACK as PackId, includePlayed: true, ...newDescribe(route.pack) }
  }
  if (route?.mode === 'trivia') {
    const excluded = route.includePlayed ? undefined : played.get(route.packId)
    const deck = newDeck(route.settings, route.packId, excluded)
    if (deck.cards.length > 0) return { ...deck, includePlayed: route.includePlayed }
    const fallback = newDeck(route.settings, route.packId)
    if (fallback.cards.length > 0) return { ...fallback, includePlayed: true }
  }
  return { ...newDeck(DEFAULT_SETTINGS, DEFAULT_PACK), includePlayed: true }
}

interface AppState {
  tableFinish: TableFinish
  setTableFinish: (finish: TableFinish) => void
  textSize: TextSize
  setTextSize: (size: TextSize) => void
  packId: PackId
  settings: DeckSettings
  describePack: DescribePack | null
  startDescribe: (pack: DescribePack) => void
  deckName: string
  cards: GameCard[]
  cardOrder: number[]
  current: number
  startDeck: (settings: DeckSettings, packId?: PackId, includePlayed?: boolean) => void
  includePlayed: boolean
  played: ReadonlyMap<PackId, ReadonlySet<string>>
  clearPlayed: (packId: PackId) => void
  flipped: Record<number, boolean>
  setFlipped: (index: number, answers: boolean) => void
  completedPrompts: ReadonlySet<number>
  togglePrompt: (index: number) => void
  timerEnabled: boolean
  setTimerEnabled: (enabled: boolean) => void
  timerSeconds: number
  setTimerSeconds: (seconds: number) => void
  setCurrent: (current: number) => void
  shufflePending: boolean
  showEasy: boolean
  requestShuffle: () => void
  completeShuffle: (cardOrder: number[]) => void
  resetOrder: () => void
  toggleShowEasy: () => void
}

export const useAppStore = create<AppState>((set) => {
  const played = new Map(PACKS.map(({ id }) => [id, loadPlayed(id)]))
  return {
  ...initialGame(played),
  tableFinish: loadTableFinish(),
  setTableFinish: (tableFinish) => {
    saveTableFinish(tableFinish)
    set({ tableFinish })
  },
  textSize: loadTextSize(),
  setTextSize: (textSize) => {
    saveTextSize(textSize)
    set({ textSize })
  },
  played,
  clearPlayed: (packId) => set(({ played }) => {
    const empty = new Set<string>()
    savePlayed(packId, empty)
    return { played: new Map(played).set(packId, empty) }
  }),
  startDeck: (settings, packId, includePlayed) => set((state) => {
    if (state.shufflePending) return state
    const pack = packId ?? state.packId
    const include = includePlayed ?? state.includePlayed
    return { ...newDeck(settings, pack, include ? undefined : state.played.get(pack)), includePlayed: include }
  }),
  startDescribe: (describePack) => set((state) => {
    if (state.shufflePending) return state
    return newDescribe(describePack)
  }),
  setFlipped: (index, answers) => set((state) => {
    const card = state.cards[state.cardOrder[index]]
    if ('prompts' in card) {
      if (!answers || index !== state.current || state.flipped[index] || state.shufflePending) return state
      return { flipped: { ...state.flipped, [index]: true } }
    }
    const flipped = { ...state.flipped, [index]: answers }
    if (!answers) return { flipped }
    const { packId, played } = state
    const ids = new Set(played.get(packId))
    const previous = ids.size
    for (const entry of card.entries) ids.add(entry.id)
    if (ids.size === previous) return { flipped }
    savePlayed(packId, ids)
    return { flipped, played: new Map(played).set(packId, ids) }
  }),
  togglePrompt: (index) => set((state) => {
    const card = state.cards[state.cardOrder[state.current]]
    if (!state.flipped[state.current] || state.shufflePending) return state
    if (!card || !('prompts' in card) || !card.prompts[index]) return state
    const completedPrompts = new Set(state.completedPrompts)
    if (completedPrompts.has(index)) completedPrompts.delete(index)
    else completedPrompts.add(index)
    return { completedPrompts }
  }),
  timerEnabled: loadTimerEnabled(),
  setTimerEnabled: (timerEnabled) => {
    saveTimerEnabled(timerEnabled)
    set({ timerEnabled })
  },
  timerSeconds: 30,
  setTimerSeconds: (timerSeconds) => set({ timerSeconds }),
  setCurrent: (current) => set((state) => {
    if (!state.describePack || current === state.current) return { current }
    const flipped = Object.fromEntries(
      Object.entries(state.flipped).filter(([index]) => Number(index) < current),
    )
    return { current, flipped, completedPrompts: new Set<number>() }
  }),
  shufflePending: false,
  showEasy: false,
  requestShuffle: () => set((state) => state.shufflePending ? state : { shufflePending: true }),
  completeShuffle: (cardOrder) => set(({ flipped, current }) => ({
    cardOrder, shufflePending: false, completedPrompts: new Set<number>(),
    flipped: Object.fromEntries(Object.entries(flipped).filter(([index]) => Number(index) < current)),
  })),
  resetOrder: () => set(({ cards }) => ({
    cardOrder: cards.map((_, i) => i), current: 0, ...faceDown(), shufflePending: false,
  })),
  toggleShowEasy: () => set((s) => ({ showEasy: !s.showEasy })),
  }
})
