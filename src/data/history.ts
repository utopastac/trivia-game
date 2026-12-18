import type { PackId } from './cards'

const storageKey = (packId: PackId) => `trivia-game:played:${packId}`

export function loadPlayed(packId: PackId): Set<string> {
  if (typeof window === 'undefined') return new Set()
  try {
    const saved = window.localStorage.getItem(storageKey(packId))
    if (saved === null) return new Set()
    const ids: unknown = JSON.parse(saved)
    if (Array.isArray(ids)) {
      const valid = ids.filter(id => typeof id === 'string' && id.trim().length > 0)
      if (valid.length !== ids.length) console.warn('Ignoring invalid played question IDs.')
      return new Set(valid)
    }
    console.warn('Ignoring invalid question history.')
  } catch (error) {
    if (!(error instanceof DOMException || error instanceof SyntaxError)) throw error
    console.warn('Could not read the saved question history.', error)
  }
  return new Set()
}

export function savePlayed(packId: PackId, ids: ReadonlySet<string>): void {
  if (typeof window === 'undefined') return
  try {
    if (ids.size === 0) window.localStorage.removeItem(storageKey(packId))
    else window.localStorage.setItem(storageKey(packId), JSON.stringify([...ids]))
  } catch (error) {
    if (!(error instanceof DOMException)) throw error
    console.warn('Could not save the question history. It will apply for this session only.', error)
  }
}
