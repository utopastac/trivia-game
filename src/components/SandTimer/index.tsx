import { useId, useLayoutEffect, useRef, useState } from 'react'
import { startCountdown } from './countdown'
import styles from './SandTimer.module.css'

function Hourglass({ seconds, running }: { seconds: number; running: boolean }) {
  const id = useId()
  const brass = `url(#${id}-brass)`
  const glass = 'M6 5H22C22 14 15 14 15 18S22 22 22 31H6C6 22 13 22 13 18S6 14 6 5Z'
  const duration = { animationDuration: `${seconds}s` }

  return (
    <svg width="27" height="35" viewBox="0 0 28 36" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-brass`}>
          <stop stopColor="#ba7221" />
          <stop offset=".24" stopColor="#fff5bc" />
          <stop offset=".55" stopColor="#f3bb49" />
          <stop offset=".84" stopColor="#ac5e15" />
          <stop offset="1" stopColor="#ffe898" />
        </linearGradient>
        <clipPath id={`${id}-glass`}><path d={glass} /></clipPath>
      </defs>
      <path d={glass} fill="#b8eefb" fillOpacity=".25" />
      <g clipPath={`url(#${id}-glass)`} fill="#ffce57">
        <svg y="5" width="28" height="13" overflow="hidden">
          <path className={styles.top} style={duration} d="M5 2Q14 4 23 2V13H5Z" />
        </svg>
        {running && <path className={styles.stream} d="M14 17V31" stroke="#ffdf87" strokeWidth="1.4" />}
        <path className={styles.bottom} style={duration} d="M5 26L14 20L23 26V43H5Z" />
      </g>
      <path d={glass} fill="none" stroke="#d4f8ff" />
      <path d="M8 7Q8 10 10 12M8 29Q8 26 10 24" stroke="white" fill="none" strokeLinecap="round" />
      <g fill={brass} stroke="#ffde91" strokeWidth=".6">
        <rect x="2" y="4" width="2" height="28" rx="1" />
        <rect x="24" y="4" width="2" height="28" rx="1" />
        <rect x="1" y="1" width="26" height="4" rx="2" />
        <rect x="1" y="31" width="26" height="4" rx="2" />
      </g>
    </svg>
  )
}

interface SandTimerProps {
  seconds: number
  disabled: boolean
}

export default function SandTimer({ seconds, disabled }: SandTimerProps) {
  const [remaining, setRemaining] = useState<number | null>(null)
  const cancel = useRef<(() => void) | null>(null)
  const timeId = useId()
  const running = remaining !== null && remaining > 0
  const expired = remaining === 0
  const time = remaining ?? seconds
  const readout = expired ? 'Time’s up!' : `${Math.floor(time / 60)}:${String(time % 60).padStart(2, '0')}`
  const action = running ? 'Reset' : expired ? 'Restart' : 'Start'

  useLayoutEffect(() => {
    setRemaining(null)
    return () => cancel.current?.()
  }, [seconds, disabled])

  function toggle() {
    cancel.current?.()
    if (running) {
      setRemaining(null)
    } else {
      cancel.current = startCountdown(seconds, setRemaining)
    }
  }

  return (
    <>
      <button
        type="button"
        className={styles.timer}
        data-state={running ? 'running' : expired ? 'expired' : 'idle'}
        onClick={toggle}
        disabled={disabled}
        aria-label={`${action} sand timer`}
        aria-describedby={timeId}
        title={`${action} sand timer`}
      >
        <Hourglass seconds={seconds} running={running} />
        <span id={timeId} role="timer" className={styles.readout}>{readout}</span>
      </button>
      <span role="status" className={styles.announcement}>{expired ? readout : ''}</span>
    </>
  )
}
