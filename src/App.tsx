import CardDeck from './components/CardDeck'
import ControlBar from './components/ControlBar'
import { useAppStore } from './store/useAppStore'
import styles from './App.module.css'

function App() {
  const packId = useAppStore((state) => state.describePack?.theme ?? state.packId)
  const tableFinish = useAppStore((state) => state.tableFinish)
  const textSize = useAppStore((state) => state.textSize)

  return (
    <div className={styles.container} data-pack={packId} data-table={tableFinish} data-text-size={textSize}>
      <CardDeck />
      <ControlBar />
    </div>
  )
}

export default App
