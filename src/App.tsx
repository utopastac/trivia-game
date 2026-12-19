import { useEffect, useRef } from 'react'
import CardDeck from './components/CardDeck'
import ControlBar from './components/ControlBar'
import { formatRoute, readCurrentRoute, writeRoute, type GameRoute } from './data/route'
import { useAppStore } from './store/useAppStore'
import styles from './App.module.css'

function App() {
  const packId = useAppStore((state) => state.packId)
  const settings = useAppStore((state) => state.settings)
  const includePlayed = useAppStore((state) => state.includePlayed)
  const describePack = useAppStore((state) => state.describePack)
  const tableFinish = useAppStore((state) => state.tableFinish)
  const textSize = useAppStore((state) => state.textSize)
  const theme = describePack?.theme ?? packId
  const mounted = useRef(false)
  const syncingFromHash = useRef(false)

  useEffect(() => {
    const route: GameRoute = describePack
      ? { mode: 'describe', pack: describePack }
      : { mode: 'trivia', packId, settings, includePlayed }

    if (!mounted.current) {
      mounted.current = true
      writeRoute(route, true)
      return
    }
    if (syncingFromHash.current) {
      syncingFromHash.current = false
      return
    }
    writeRoute(route, false)
  }, [describePack, packId, settings, includePlayed])

  useEffect(() => {
    const onHashChange = () => {
      const next = readCurrentRoute()
      if (!next) return
      const state = useAppStore.getState()
      const current: GameRoute = state.describePack
        ? { mode: 'describe', pack: state.describePack }
        : { mode: 'trivia', packId: state.packId, settings: state.settings, includePlayed: state.includePlayed }
      if (formatRoute(next) === formatRoute(current)) return
      syncingFromHash.current = true
      if (next.mode === 'describe') state.startDescribe(next.pack)
      else state.startDeck(next.settings, next.packId, next.includePlayed)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  return (
    <div className={styles.container} data-pack={theme} data-table={tableFinish} data-text-size={textSize}>
      <CardDeck />
      <ControlBar />
    </div>
  )
}

export default App
