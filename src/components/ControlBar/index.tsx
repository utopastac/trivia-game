import { useRef, useState } from 'react'
import { Shuffle, Eye, EyeOff, Layers, Settings } from 'lucide-react'
import { PROMPT_LABELS } from '../../data/describe'
import { useAppStore } from '../../store/useAppStore'
import SandTimer from '../SandTimer'
import DeckSettingsDialog from './DeckSettingsDialog'
import SettingsDialog from './SettingsDialog'
import styles from './ControlBar.module.css'

export default function ControlBar() {
  const {
    requestShuffle, shufflePending, cardOrder, current, showEasy, toggleShowEasy,
    flipped, timerSeconds, describePack, completedPrompts,
  } = useAppStore()
  const [modal, setModal] = useState<'setup' | 'settings' | null>(null)
  const setupButton = useRef<HTMLButtonElement>(null)
  const settingsButton = useRef<HTMLButtonElement>(null)
  const revealed = !!flipped[current]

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
        <SandTimer
          key={current}
          seconds={timerSeconds}
          autoStart={!!describePack && revealed}
          paused={!!describePack && completedPrompts.size === PROMPT_LABELS.length}
          disabled={modal !== null || shufflePending || current >= cardOrder.length || (describePack ? !revealed : revealed)}
        />
      </div>
      {!describePack && (
        <button
          className={`${styles.raised} ${styles.btn}`}
          onClick={toggleShowEasy}
          aria-label="Difficulty labels"
          aria-pressed={showEasy}
          title={showEasy ? 'Hide difficulty labels' : 'Show difficulty labels'}
        >
          {showEasy ? <EyeOff size={21} aria-hidden="true" /> : <Eye size={21} aria-hidden="true" />}
        </button>
      )}
      <button
        ref={setupButton}
        className={`${styles.raised} ${styles.btn}`}
        aria-label="Game setup"
        aria-haspopup="dialog"
        title="Game setup"
        disabled={shufflePending}
        onClick={() => setModal('setup')}
      >
        <Layers size={21} aria-hidden="true" />
      </button>
      <button
        ref={settingsButton}
        className={`${styles.raised} ${styles.btn}`}
        aria-label="Settings"
        aria-haspopup="dialog"
        title="Settings"
        disabled={shufflePending}
        onClick={() => setModal('settings')}
      >
        <Settings size={21} aria-hidden="true" />
      </button>
      {modal === 'setup' && (
        <DeckSettingsDialog onClose={() => {
          setModal(null)
          setupButton.current?.focus({ preventScroll: true })
        }} />
      )}
      {modal === 'settings' && (
        <SettingsDialog onClose={() => {
          setModal(null)
          settingsButton.current?.focus({ preventScroll: true })
        }} />
      )}
    </div>
  )
}
