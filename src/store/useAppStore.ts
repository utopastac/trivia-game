import { create } from 'zustand'
import { buildDeck, DEFAULT_PACK, DEFAULT_SETTINGS, PACKS, type DeckSettings, type PackId, type TriviaCardData } from '../data/cards'
import { loadPlayed, savePlayed } from '../data/history'
import { loadTableFinish, saveTableFinish, type TableFinish } from '../data/tables'
import { loadTextSize, saveTextSize, type TextSize } from '../data/textSize'
import { shuffle } from '../utils/shuffle'

export function shuffleWithCut(order: number[], current = 0, cutSize = 0): number[] {
  const remaining = shuffle(order.slice(current + cutSize))
  return [...order.slice(0, current), ...remaining, ...order.slice(current, current + cutSize)]
}

function newDeck(settings: DeckSettings, packId: PackId, excluded?: ReadonlySet<string>) {
  const cards = buildDeck(settings, packId, excluded)
  return { settings, packId, cards, cardOrder: shuffle(cards.map((_, i) => i)), current: 0, flipped: {} }
}

interface AppState {
  tableFinish: TableFinish
  setTableFinish: (finish: TableFinish) => void
  textSize: TextSize
  setTextSize: (size: TextSize) => void
  packId: PackId
  settings: DeckSettings
  cards: TriviaCardData[]
  cardOrder: number[]
  current: number
  startDeck: (settings: DeckSettings, packId?: PackId, includePlayed?: boolean) => void
  includePlayed: boolean
  played: ReadonlyMap<PackId, ReadonlySet<string>>
  clearPlayed: (packId: PackId) => void
  flipped: Record<number, boolean>
  setFlipped: (index: number, answers: boolean) => void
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

export const useAppStore = create<AppState>((set) => ({
  ...newDeck(DEFAULT_SETTINGS, DEFAULT_PACK),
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
  includePlayed: true,
  played: new Map(PACKS.map(({ id }) => [id, loadPlayed(id)])),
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
  setFlipped: (index, answers) => set((state) => {
    const flipped = { ...state.flipped, [index]: answers }
    if (!answers) return { flipped }
    const { cards, cardOrder, packId, played } = state
    const ids = new Set(played.get(packId))
    const previous = ids.size
    for (const entry of cards[cardOrder[index]].entries) ids.add(entry.id)
    if (ids.size === previous) return { flipped }
    savePlayed(packId, ids)
    return { flipped, played: new Map(played).set(packId, ids) }
  }),
  timerSeconds: 30,
  setTimerSeconds: (timerSeconds) => set({ timerSeconds }),
  setCurrent: (current) => set({ current }),
  shufflePending: false,
  showEasy: false,
  requestShuffle: () => set((state) => state.shufflePending ? state : { shufflePending: true }),
  completeShuffle: (cardOrder) => set(({ flipped, current }) => ({
    cardOrder, shufflePending: false,
    flipped: Object.fromEntries(Object.entries(flipped).filter(([index]) => Number(index) < current)),
  })),
  resetOrder: () => set(({ cards }) => ({ cardOrder: cards.map((_, i) => i), current: 0, flipped: {}, shufflePending: false })),
  toggleShowEasy: () => set((s) => ({ showEasy: !s.showEasy })),
}))
