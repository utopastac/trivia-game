import { DEFAULT_PACK, DEFAULT_SETTINGS, PACKS, isPackAvailable, type DeckSettings, type PackId } from './cards'
import { CATEGORIES } from './categories'
import { DESCRIBE_PACKS, type DescribePack } from './describe'

export type GameRoute =
  | { mode: 'trivia'; packId: PackId; settings: DeckSettings; includePlayed: boolean }
  | { mode: 'describe'; pack: DescribePack }

export function formatRoute(route: GameRoute): string {
  if (route.mode === 'describe') {
    return `#/describe/${route.pack.id}`
  }
  const { packId, settings, includePlayed } = route
  const params = new URLSearchParams()
  if (settings.category !== null) {
    params.set('cat', String(settings.category))
  }
  const { easy, medium, hard } = settings.mix
  const def = DEFAULT_SETTINGS.mix
  if (easy !== def.easy || medium !== def.medium || hard !== def.hard) {
    params.set('mix', `${easy},${medium},${hard}`)
  }
  if (!includePlayed) {
    params.set('fresh', '1')
  }
  const query = params.toString()
  return `#/trivia/${packId}${query ? `?${query}` : ''}`
}

function parseMix(raw: string | null): DeckSettings['mix'] {
  if (!raw) return DEFAULT_SETTINGS.mix
  const parts = raw.split(',').map(Number)
  if (parts.length !== 3) return DEFAULT_SETTINGS.mix
  const [easy, medium, hard] = parts
  if (
    [easy, medium, hard].every(n => Number.isInteger(n) && n >= 0 && n <= 100)
    && easy + medium + hard === 100
  ) {
    return { easy, medium, hard }
  }
  return DEFAULT_SETTINGS.mix
}

function parseCategory(raw: string | null): number | null {
  if (raw === null || raw === '') return null
  const value = Number(raw)
  return Number.isInteger(value) && value >= 0 && value < CATEGORIES.length ? value : null
}

export function parseRoute(hash: string): GameRoute | null {
  const cleaned = hash.replace(/^#\/?/, '')
  if (!cleaned) return null
  const [pathPart, queryPart = ''] = cleaned.split('?', 2)
  const [mode, rawId] = pathPart.split('/')

  if (mode === 'describe') {
    const pack = DESCRIBE_PACKS.find(({ id }) => id === rawId)
    if (pack && pack.rows.length > 0) return { mode: 'describe', pack }
    return null
  }

  if (mode === 'trivia') {
    const pack = PACKS.find(({ id }) => id === rawId)
    if (!pack || !isPackAvailable(pack.id)) return null
    const params = new URLSearchParams(queryPart)
    return {
      mode: 'trivia',
      packId: pack.id,
      settings: {
        category: parseCategory(params.get('cat')),
        mix: parseMix(params.get('mix')),
      },
      includePlayed: params.get('fresh') !== '1',
    }
  }

  return null
}

export function readCurrentRoute(): GameRoute | null {
  if (typeof window === 'undefined') return null
  return parseRoute(window.location.hash)
}

export function writeRoute(route: GameRoute, replace = false) {
  if (typeof window === 'undefined') return
  const next = formatRoute(route)
  if (window.location.hash === next) return
  if (replace) {
    window.history.replaceState(null, '', next)
  } else {
    window.history.pushState(null, '', next)
  }
}

export function defaultRoute(): GameRoute {
  return { mode: 'trivia', packId: DEFAULT_PACK, settings: DEFAULT_SETTINGS, includePlayed: true }
}
