import { useRef, useState } from 'react'
import { Shuffle, Eye, EyeOff, Layers, Settings } from 'lucide-react'
import { DESCRIBE_PACKS, PROMPT_LABELS, type DescribePack } from '../../data/describe'
import { useAppStore } from '../../store/useAppStore'
import SandTimer from '../SandTimer'
import DeckSettingsDialog from './DeckSettingsDialog'
import SettingsDialog from './SettingsDialog'
import styles from './ControlBar.module.css'

export default function ControlBar() {
  const {
    requestShuffle, shufflePending, cardOrder, current, showEasy, toggleShowEasy,
    flipped, timerEnabled, timerSeconds, describePack, startDescribe, startDeck, settings,
    packId, includePlayed, completedPrompts,
  } = useAppStore()
  const [modal, setModal] = useState<'setup' | 'settings' | null>(null)
  const setupButton = useRef<HTMLButtonElement>(null)
  const settingsButton = useRef<HTMLButtonElement>(null)
  const lastDescribe = useRef<DescribePack>(describePack ?? DESCRIBE_PACKS[0])
  if (describePack) lastDescribe.current = describePack
  const revealed = !!flipped[current]
  const isDescribe = describePack !== null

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
          showReadout={timerEnabled}
          autoStart={isDescribe && revealed}
          paused={isDescribe && completedPrompts.size === PROMPT_LABELS.length}
          disabled={modal !== null || shufflePending || current >= cardOrder.length || (isDescribe ? !revealed : revealed)}
        />
      </div>
      {!isDescribe && (
        <button
          className={`${styles.raised} ${styles.btn} ${styles.eye}`}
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
      <div className={styles.modeSwitch} role="group" aria-label="Game mode">
        <button
          type="button"
          className={styles.modeOption}
          aria-pressed={!isDescribe}
          disabled={shufflePending}
          onClick={() => {
            if (isDescribe) startDeck(settings, packId, includePlayed)
          }}
        >
          Trivia
        </button>
        <button
          type="button"
          className={styles.modeOption}
          aria-pressed={isDescribe}
          disabled={shufflePending}
          onClick={() => {
            if (!isDescribe) startDescribe(lastDescribe.current)
          }}
        >
          Describe It
        </button>
      </div>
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
