import { useLayoutEffect, useRef, useState } from 'react'
import { Atom, BookOpen, Check, Clapperboard, Earth, Landmark, Play, RotateCcw, Trophy, X } from 'lucide-react'
import { DEFAULT_SETTINGS, PACKS, getCardCount, type DeckSettings, type PackId } from '../../data/cards'
import { CATEGORIES } from '../../data/categories'
import { TABLE_FINISHES } from '../../data/tables'
import { TEXT_SIZES } from '../../data/textSize'
import { useAppStore } from '../../store/useAppStore'
import MixTrack from './MixTrack'
import PackPicker from './PackPicker'
import controls from './ControlBar.module.css'
import styles from './DeckSettingsDialog.module.css'

const symbols = [Earth, Clapperboard, Landmark, BookOpen, Atom, Trophy]
const arc = 360 / CATEGORIES.length
const sectors = CATEGORIES.map(({ color }, i) => `${color} ${i * arc}deg ${(i + 1) * arc}deg`)
const categories = [
  { value: null, name: 'All categories', face: `conic-gradient(${sectors.join(', ')})`, Icon: null },
  ...CATEGORIES.map(({ name, color }, value) => ({ value, name, face: color, Icon: symbols[value] })),
]

const levels = [
  ['easy', 'Easy'],
  ['medium', 'Medium'],
  ['hard', 'Hard'],
] as const

export default function DeckSettingsDialog({ onClose }: { onClose: () => void }) {
  const {
    settings, packId, startDeck, shufflePending, tableFinish, setTableFinish,
    textSize, setTextSize,
    played, clearPlayed, includePlayed, timerSeconds, setTimerSeconds,
  } = useAppStore()
  const [draft, setDraft] = useState<DeckSettings>(settings)
  const [draftPack, setDraftPack] = useState<PackId>(packId)
  const [include, setInclude] = useState(includePlayed)
  const dialog = useRef<HTMLDialogElement>(null)

  useLayoutEffect(() => {
    const element = dialog.current
    if (element && !element.open) element.showModal()
  }, [])

  const { category, mix } = draft
  const history = played.get(draftPack)
  const playedCount = history?.size ?? 0
  const count = getCardCount(draft, draftPack, include ? undefined : history)
  const canStart = count > 0 && !shufflePending

  function start() {
    if (!canStart) return
    startDeck(draft, draftPack, include)
    dialog.current?.close()
  }

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      data-pack={draftPack}
      aria-labelledby="deck-title"
      onClose={onClose}
    >
      <header className={styles.header}>
        <h2 id="deck-title" className={styles.title}>Game setup</h2>
        <button type="button" aria-label="Cancel" title="Cancel" onClick={() => dialog.current?.close()}>
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      <div className={styles.tray}>
        <div className={styles.options}>
          <fieldset disabled={shufflePending}>
            <legend>Question pack</legend>
            <PackPicker value={draftPack} onChange={setDraftPack} />
            <div className={styles.history}>
              <label>
                <input type="checkbox" checked={include} onChange={event => setInclude(event.currentTarget.checked)} />
                Include played questions ({playedCount})
              </label>
              {playedCount > 0 && (
                <button type="button" onClick={() => {
                  const name = PACKS.find(pack => pack.id === draftPack)?.name
                  if (window.confirm(`Clear played questions for ${name} on this device?`)) clearPlayed(draftPack)
                }}>
                  Clear history
                </button>
              )}
            </div>
          </fieldset>
          <fieldset>
            <legend>Sand timer</legend>
            <label className={styles.duration}>
              <input type="range" min={5} max={300} value={timerSeconds}
                aria-label="Timer duration" aria-valuetext={`${timerSeconds} seconds`}
                onChange={event => setTimerSeconds(event.currentTarget.valueAsNumber)} />
              <strong>{Math.floor(timerSeconds / 60)}:{String(timerSeconds % 60).padStart(2, '0')}</strong>
            </label>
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
          <fieldset disabled={shufflePending}>
            <legend>Category</legend>
            <div className={styles.categories}>
              {categories.map(({ value, name, face, Icon }) => (
                <label key={name} className={styles.choice}>
                  <input
                    type="radio"
                    className={controls.radio}
                    name="deck-category"
                    value={value ?? 'all'}
                    checked={category === value}
                    onChange={() => setDraft({ ...draft, category: value })}
                  />
                  <span className={styles.token} style={{ background: face }} aria-hidden="true">
                    {Icon && <Icon size={23} strokeWidth={2.2} className={styles.symbol} />}
                    {category === value && <Check className={controls.tick} strokeWidth={4} />}
                  </span>
                  <span>{name}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset disabled={shufflePending} aria-describedby="deck-preview">
            <legend>Difficulty mix</legend>
            <div className={styles.mix}>
              {levels.map(([level, label]) => (
                <span key={level} className={styles[level]}>
                  {label} <strong>{mix[level]}%</strong>
                </span>
              ))}
            </div>
            <MixTrack
              mix={mix}
              onChange={(mix) => setDraft({ ...draft, mix })}
              disabled={shufflePending}
            />
            <button
              type="button"
              className={`${controls.raised} ${styles.reset}`}
              onClick={() => setDraft(DEFAULT_SETTINGS)}
            >
              <RotateCcw size={15} aria-hidden="true" />
              Reset to defaults
            </button>
          </fieldset>
        </div>
        <footer className={styles.actions} aria-live="polite" aria-atomic="true">
          <button type="button" className={controls.raised} disabled={!canStart} onClick={start}>
            {count > 0 && <Play size={16} fill="currentColor" aria-hidden="true" />}
            <span id="deck-preview">
              {count ? `Start ${count}-card deck`
                : !include && playedCount ? 'No complete cards. Include played questions or change the mix.'
                : 'No complete cards. Try another mix.'}
            </span>
          </button>
        </footer>
      </div>
    </dialog>
  )
}
