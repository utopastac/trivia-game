import { useLayoutEffect, useRef } from 'react'
import { Check, Eye, EyeOff, X } from 'lucide-react'
import { TABLE_FINISHES } from '../../data/tables'
import { TEXT_SIZES } from '../../data/textSize'
import { useAppStore } from '../../store/useAppStore'
import { Hourglass } from '../SandTimer'
import controls from './ControlBar.module.css'
import styles from './DeckSettingsDialog.module.css'

const MIN_SECONDS = 5
const MAX_SECONDS = 300

export default function SettingsDialog({ onClose }: { onClose: () => void }) {
  const {
    packId,
    tableFinish,
    setTableFinish,
    textSize,
    setTextSize,
    timerEnabled,
    setTimerEnabled,
    timerSeconds,
    setTimerSeconds,
  } = useAppStore()
  const dialog = useRef<HTMLDialogElement>(null)
  const progress = ((timerSeconds - MIN_SECONDS) / (MAX_SECONDS - MIN_SECONDS)) * 100

  useLayoutEffect(() => {
    const element = dialog.current
    if (element && !element.open) element.showModal()
  }, [])

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      data-pack={packId}
      aria-labelledby="settings-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close()
      }}
      onClose={onClose}
    >
      <header className={styles.header}>
        <h2 id="settings-title" className={styles.title}>Settings</h2>
        <button type="button" aria-label="Close" title="Close" onClick={() => dialog.current?.close()}>
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      <div className={styles.tray}>
        <div className={`${styles.options} ${styles.setupOptions} ${styles.settingsOptions}`}>
          <fieldset>
            <legend>Sand timer</legend>
            <div className={styles.timerCard}>
              <span className={styles.timerIcon} aria-hidden="true">
                <Hourglass seconds={timerSeconds} />
              </span>
              <div className={styles.timerSliderWrap} style={{ '--progress': `${progress}%` } as React.CSSProperties}>
                <div className={styles.timerTrack} aria-hidden="true">
                  <div className={styles.timerFill} />
                </div>
                <input
                  type="range"
                  className={styles.timerRange}
                  min={MIN_SECONDS}
                  max={MAX_SECONDS}
                  value={timerSeconds}
                  aria-label="Timer duration"
                  aria-valuetext={`${timerSeconds} seconds`}
                  onChange={(event) => setTimerSeconds(event.currentTarget.valueAsNumber)}
                />
              </div>
              <button
                type="button"
                className={styles.timerReadoutToggle}
                aria-pressed={timerEnabled}
                aria-label="Show countdown number"
                title={timerEnabled ? 'Hide countdown number' : 'Show countdown number'}
                onClick={() => setTimerEnabled(!timerEnabled)}
              >
                <strong className={styles.timerReadout}>
                  {Math.floor(timerSeconds / 60)}:{String(timerSeconds % 60).padStart(2, '0')}
                </strong>
                {timerEnabled ? <Eye size={14} aria-hidden="true" /> : <EyeOff size={14} aria-hidden="true" />}
              </button>
            </div>
          </fieldset>
          <fieldset>
            <legend>Text size</legend>
            <div className={styles.textSizes}>
              {TEXT_SIZES.map(({ id, name, scale }) => (
                <label key={id} className={styles.textSizeChoice}>
                  <input
                    type="radio"
                    className={controls.radio}
                    name="text-size"
                    value={id}
                    checked={textSize === id}
                    onChange={() => setTextSize(id)}
                  />
                  <span className={styles.textSizeOption}>
                    <span className={styles.textSizeSample} style={{ fontSize: `${scale * 0.95}rem` }} aria-hidden="true">Aa</span>
                    <span>{name}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Table</legend>
            <div className={styles.tables}>
              {TABLE_FINISHES.map(({ id, name }) => (
                <label key={id} className={styles.choice}>
                  <input
                    type="radio"
                    className={controls.radio}
                    name="table-finish"
                    value={id}
                    checked={tableFinish === id}
                    onChange={() => setTableFinish(id)}
                  />
                  <span className={styles.token} data-table={id} aria-hidden="true">
                    {tableFinish === id && <Check className={controls.tick} strokeWidth={4} />}
                  </span>
                  <span>{name}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </div>
    </dialog>
  )
}
