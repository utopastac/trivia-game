import { useId } from 'react'
import { Check } from 'lucide-react'
import type { PackId } from '../../data/cards'
import type { DescribePack } from '../../data/describe'
import controls from './ControlBar.module.css'
import styles from './PackPicker.module.css'

interface PackOption {
  id: string
  name: string
  theme?: PackId | DescribePack['theme']
}

interface PackPickerProps<T extends PackOption> {
  packs: readonly T[]
  value: T['id']
  onChange(pack: T): void
  isAvailable(pack: T): boolean
}

export default function PackPicker<T extends PackOption>({ packs, value, onChange, isAvailable }: PackPickerProps<T>) {
  const group = useId()

  return (
    <div className={styles.picker}>
      {packs.map(pack => {
        const { id, name, theme = id } = pack
        const available = isAvailable(pack)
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
              onChange={() => onChange(pack)}
            />
            <span className={styles.box} data-pack={theme}>
              <span className={styles.art} aria-hidden="true" />
              <span className={styles.caption}>
                {id === 'pub-quiz' ? <><small>The Great British</small> Pub Quiz</>
                  : id === 'children-7-12' || id === 'children' ? <>Children <small>aged 7 to 12</small></>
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
