import { useLayoutEffect, useRef, useState } from 'react'
import { Atom, BookOpen, Check, Clapperboard, Earth, Landmark, Play, RotateCcw, Trash2, Trophy, X } from 'lucide-react'
import { DEFAULT_SETTINGS, PACKS, getCardCount, getQuestionCount, isPackAvailable, type DeckSettings, type PackId } from '../../data/cards'
import { CATEGORIES } from '../../data/categories'
import { DESCRIBE_PACKS, type DescribePack } from '../../data/describe'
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
    settings, packId, startDeck, shufflePending,
    played, clearPlayed, includePlayed, describePack, startDescribe,
  } = useAppStore()
  const [draft, setDraft] = useState<DeckSettings>(settings)
  const [draftPack, setDraftPack] = useState<PackId>(packId)
  const [describe, setDescribe] = useState(describePack !== null)
  const [promptPack, setPromptPack] = useState<DescribePack>(describePack ?? DESCRIBE_PACKS[0])
  const [include, setInclude] = useState(includePlayed)
  const dialog = useRef<HTMLDialogElement>(null)

  useLayoutEffect(() => {
    const element = dialog.current
    if (element && !element.open) element.showModal()
  }, [])

  const { category, mix } = draft
  const history = played.get(draftPack)
  const playedCount = history?.size ?? 0
  const totalQuestions = getQuestionCount(draftPack)
  const playedPercent = totalQuestions ? Math.min(100, Math.round((playedCount / totalQuestions) * 100)) : 0
  const count = describe ? promptPack.rows.length : getCardCount(draft, draftPack, include ? undefined : history)
  const canStart = count > 0 && !shufflePending

  function start() {
    if (!canStart) return
    if (describe) startDescribe(promptPack)
    else startDeck(draft, draftPack, include)
    dialog.current?.close()
  }

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      data-pack={describe ? promptPack.theme : draftPack}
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
        <div className={`${styles.options} ${styles.setupOptions} ${describe ? styles.promptOptions : ''}`}>
          <fieldset disabled={shufflePending}>
            <legend>Game mode</legend>
            <div className={styles.modes}>
              <label>
                <input type="radio" name="mode" className={controls.radio} checked={!describe} onChange={() => setDescribe(false)} />
                <span>Trivia</span>
              </label>
              <label>
                <input type="radio" name="mode" className={controls.radio} checked={describe} onChange={() => setDescribe(true)} />
                <span>Describe It</span>
              </label>
            </div>
          </fieldset>
          <fieldset disabled={shufflePending} hidden={!describe}>
            <legend>Word pack</legend>
            <PackPicker packs={DESCRIBE_PACKS} value={promptPack.id} onChange={pack => setPromptPack(pack)}
              isAvailable={pack => pack.rows.length > 0} />
            <p className={styles.hint}>Tap a card to reveal the prompts and start the timer. Work from top to bottom, then swipe for the next card.</p>
          </fieldset>
          <fieldset disabled={shufflePending} hidden={describe}>
            <legend>Question pack</legend>
            <PackPicker packs={PACKS} value={draftPack} onChange={pack => setDraftPack(pack.id)}
              isAvailable={pack => isPackAvailable(pack.id)} />
          </fieldset>
          <fieldset disabled={shufflePending} hidden={describe}>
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
          <fieldset disabled={shufflePending} hidden={describe} aria-describedby="deck-preview">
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
            {playedCount > 0 && (
              <div className={styles.historyCard}>
                <label className={styles.skipPill}>
                  <input
                    type="checkbox"
                    className={controls.radio}
                    checked={!include}
                    onChange={(event) => setInclude(!event.currentTarget.checked)}
                  />
                  <span className={styles.skipFace}>
                    <span className={styles.skipDot} aria-hidden="true">
                      {!include && <Check size={12} strokeWidth={3.5} />}
                    </span>
                    <span className={styles.skipLabel}>Skip played</span>
                  </span>
                </label>
                <div className={styles.historyMeter} aria-label={`${playedCount} of ${totalQuestions} questions seen`}>
                  <div className={styles.historyFill} style={{ width: `${Math.max(playedPercent, 2)}%` }} aria-hidden="true" />
                  <span className={styles.historyStats}>
                    {playedCount}<span className={styles.historyTotal}>/{totalQuestions}</span>
                  </span>
                </div>
                <button
                  type="button"
                  className={styles.clearHistory}
                  aria-label="Clear played history"
                  title="Clear played history"
                  onClick={() => {
                    const name = PACKS.find(pack => pack.id === draftPack)?.name
                    if (window.confirm(`Clear played questions for ${name} on this device?`)) clearPlayed(draftPack)
                  }}
                >
                  <Trash2 size={15} aria-hidden="true" />
                </button>
              </div>
            )}
          </fieldset>
        </div>
        <footer className={styles.actions} aria-live="polite" aria-atomic="true">
          {!describe && (
            <button
              type="button"
              className={`${controls.raised} ${styles.reset}`}
              aria-label="Reset to defaults"
              title="Reset to defaults"
              disabled={shufflePending}
              onClick={() => setDraft(DEFAULT_SETTINGS)}
            >
              <RotateCcw size={16} aria-hidden="true" />
              Reset
            </button>
          )}
          <button type="button" className={`${controls.raised} ${styles.start}`} disabled={!canStart} onClick={start}>
            {count > 0 && <Play size={16} fill="currentColor" aria-hidden="true" />}
            <span id="deck-preview">
              {count ? `Play ${count} ${count === 1 ? 'card' : 'cards'}`
                : describe ? 'Word pack unavailable.'
                : !include && playedCount ? 'No complete cards. Turn off skip played or change the mix.'
                : 'No complete cards. Try another mix.'}
            </span>
          </button>
        </footer>
      </div>
    </dialog>
  )
}
