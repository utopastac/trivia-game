import { useId } from 'react'
import { Check } from 'lucide-react'
import { PACKS, isPackAvailable, type PackId } from '../../data/cards'
import controls from './ControlBar.module.css'
import styles from './PackPicker.module.css'

interface PackPickerProps {
  value: PackId
  onChange(id: PackId): void
}

export default function PackPicker({ value, onChange }: PackPickerProps) {
  const group = useId()

  return (
    <div className={styles.picker}>
      {PACKS.map(({ id, name }) => {
        const available = isPackAvailable(id)
        const statusId = `${group}-${id}`

        return (
          <label key={id} className={styles.option}>
            <input
              type="radio"
              className={controls.radio}
              name={group}
              value={id}
              aria-label={name}
              aria-describedby={available ? undefined : statusId}
              disabled={!available}
              checked={value === id}
              onChange={() => onChange(id)}
            />
            <span className={styles.box} data-pack={id}>
              <span className={styles.art} aria-hidden="true" />
              <span className={styles.caption}>
                {id === 'pub-quiz' ? <><small>The Great British</small> Pub Quiz</>
                  : id === 'children-7-12' ? <>Children <small>aged 7 to 12</small></>
                  : name}
                {!available && <span className={styles.unavailable} id={statusId}>Unavailable</span>}
              </span>
              {value === id && <Check className={controls.tick} strokeWidth={4} aria-hidden="true" />}
            </span>
          </label>
        )
      })}
    </div>
  )
}
