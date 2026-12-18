const DEFAULT_TEXT_SIZE = 'medium'
const STORAGE_KEY = 'trivia-game:text-size'

export const TEXT_SIZES = [
  { id: 'small', name: 'Small', scale: 0.88 },
  { id: DEFAULT_TEXT_SIZE, name: 'Default', scale: 1 },
  { id: 'large', name: 'Large', scale: 1.2 },
  { id: 'xlarge', name: 'Extra large', scale: 1.42 },
] as const

export type TextSize = typeof TEXT_SIZES[number]['id']

export function loadTextSize(): TextSize {
  if (typeof window === 'undefined') return DEFAULT_TEXT_SIZE
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === null) return DEFAULT_TEXT_SIZE
    const option = TEXT_SIZES.find(({ id }) => id === saved)
    if (option) return option.id
    console.warn('Unknown saved text size. Using default.')
  } catch (error) {
    if (!(error instanceof DOMException)) throw error
    console.warn('Could not read the saved text size.', error)
  }
  return DEFAULT_TEXT_SIZE
}

export function saveTextSize(size: TextSize) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, size)
  } catch (error) {
    if (!(error instanceof DOMException)) throw error
    console.warn('Could not save the text size. It will apply for this session only.', error)
  }
}
