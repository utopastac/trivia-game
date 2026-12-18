const DEFAULT_TABLE = 'green'
const STORAGE_KEY = 'trivia-game:table-finish'

export const TABLE_FINISHES = [
  { id: DEFAULT_TABLE, name: 'Green felt' },
  { id: 'burgundy', name: 'Burgundy felt' },
  { id: 'navy', name: 'Midnight blue felt' },
  { id: 'charcoal', name: 'Charcoal felt' },
  { id: 'walnut', name: 'Dark walnut' },
  { id: 'oak', name: 'Light oak' },
] as const

export type TableFinish = typeof TABLE_FINISHES[number]['id']

export function loadTableFinish(): TableFinish {
  if (typeof window === 'undefined') return DEFAULT_TABLE
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === null) return DEFAULT_TABLE
    const finish = TABLE_FINISHES.find(({ id }) => id === saved)
    if (finish) return finish.id
    console.warn('Unknown saved table finish. Using green felt.')
  } catch (error) {
    if (!(error instanceof DOMException)) throw error
    console.warn('Could not read the saved table finish.', error)
  }
  return DEFAULT_TABLE
}

export function saveTableFinish(finish: TableFinish) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, finish)
  } catch (error) {
    if (!(error instanceof DOMException)) throw error
    console.warn('Could not save the table finish. It will apply for this session only.', error)
  }
}
