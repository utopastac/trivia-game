import type { DeckSettings } from '../../data/cards'
import styles from './MixTrack.module.css'

type Mix = DeckSettings['mix']

type MixTrackProps = {
  mix: Mix
  onChange: (nextMix: Mix) => void
  disabled: boolean
}

export default function MixTrack({ mix, onChange, disabled }: MixTrackProps) {
  const { easy, medium, hard } = mix
  const upper = 100 - hard

  // Each range spans two colours and one fixed thumb slot. Only the middle colour overlaps.
  const columns = `${easy}fr var(--grip) ${medium}fr var(--grip) ${hard}fr`

  return (
    <div className={styles.track} style={{ gridTemplateColumns: columns }}>
      <span className={styles.channel} aria-hidden="true" />
      <input
        className={styles.lower}
        type="range"
        min={0}
        max={upper}
        step={1}
        value={easy}
        disabled={disabled}
        aria-label="Easy and medium boundary"
        aria-valuetext={`${easy}% easy, ${medium}% medium`}
        onChange={({ currentTarget: { valueAsNumber: next } }) => {
          onChange({ easy: next, medium: upper - next, hard })
        }}
      />
      <span className={styles.knob} aria-hidden="true" />
      <input
        className={styles.upper}
        type="range"
        min={easy}
        max={100}
        step={1}
        value={upper}
        disabled={disabled}
        aria-label="Medium and hard boundary"
        aria-valuetext={`${medium}% medium, ${hard}% hard`}
        onChange={({ currentTarget: { valueAsNumber: next } }) => {
          onChange({ easy, medium: next - easy, hard: 100 - next })
        }}
      />
      <span className={styles.knob} aria-hidden="true" />
    </div>
  )
}
