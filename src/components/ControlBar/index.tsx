import { useRef, useState } from 'react'
import { Shuffle, Eye, EyeOff, Settings } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import SandTimer from '../SandTimer'
import DeckSettingsDialog from './DeckSettingsDialog'
import styles from './ControlBar.module.css'

export default function ControlBar() {
  const { requestShuffle, shufflePending, cardOrder, current, showEasy, toggleShowEasy, flipped, timerSeconds } = useAppStore()
  const [editing, setEditing] = useState(false)
  const settingsButton = useRef<HTMLButtonElement>(null)

  return (
    <div className={styles.bar}>
      <div className={styles.deckControls}>
        <button
          className={`${styles.raised} ${styles.shuffle}`}
          onClick={requestShuffle}
          aria-busy={shufflePending}
          disabled={shufflePending || cardOrder.length - current < 2}
        >
          <Shuffle size={19} strokeWidth={2.4} aria-hidden="true" />
          Shuffle deck
        </button>
        <SandTimer key={current} seconds={timerSeconds}
          disabled={editing || shufflePending || current >= cardOrder.length || !!flipped[current]} />
      </div>
      <button
        className={`${styles.raised} ${styles.btn}`}
        onClick={toggleShowEasy}
        aria-label="Difficulty labels"
        aria-pressed={showEasy}
        title={showEasy ? 'Hide difficulty labels' : 'Show difficulty labels'}
      >
        {showEasy ? <EyeOff size={21} aria-hidden="true" /> : <Eye size={21} aria-hidden="true" />}
      </button>
      <button
        ref={settingsButton}
        className={`${styles.raised} ${styles.btn}`}
        aria-label="Deck settings"
        aria-haspopup="dialog"
        title="Deck settings"
        disabled={shufflePending}
        onClick={() => setEditing(true)}
      >
        <Settings size={21} aria-hidden="true" />
      </button>
      {editing && (
        <DeckSettingsDialog onClose={() => {
          setEditing(false)
          settingsButton.current?.focus({ preventScroll: true })
        }} />
      )}
    </div>
  )
}
