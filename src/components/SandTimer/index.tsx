import { useId, useLayoutEffect, useRef, useState } from 'react'
import { startCountdown } from './countdown'
import styles from './SandTimer.module.css'

export function Hourglass({ seconds, running = false }: { seconds: number; running?: boolean }) {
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
  autoStart: boolean
  paused: boolean
  showReadout: boolean
}

export default function SandTimer({ seconds, disabled, autoStart, paused, showReadout }: SandTimerProps) {
  const [remaining, setRemaining] = useState<number | null>(null)
  const countdown = useRef<ReturnType<typeof startCountdown> | null>(null)
  const wasRevealed = useRef(false)
  const timeId = useId()
  const active = remaining !== null && remaining > 0
  const expired = remaining === 0
  const state = active ? (paused ? 'paused' : 'running') : expired ? 'expired' : 'idle'
  const ratio = remaining !== null ? remaining / seconds : 1
  const urgency = !active || paused
    ? undefined
    : remaining <= 3 || ratio <= 0.1
      ? 'high'
      : remaining <= 8 || ratio <= 0.25
        ? 'medium'
        : remaining <= 15 || ratio <= 0.5
          ? 'low'
          : undefined
  const time = remaining ?? seconds
  const readout = expired ? 'Time’s up!' : `${Math.floor(time / 60)}:${String(time % 60).padStart(2, '0')}`
  const action = active ? 'Reset' : expired ? 'Restart' : 'Start'

  useLayoutEffect(() => {
    // Only the reveal starts a turn, never closing settings on an open card.
    if (autoStart && !wasRevealed.current && !disabled) {
      countdown.current = startCountdown(seconds, setRemaining)
    } else {
      setRemaining(null)
    }
    wasRevealed.current = autoStart
    return () => {
      countdown.current?.cancel()
      countdown.current = null
    }
  }, [seconds, disabled, autoStart])

  useLayoutEffect(() => {
    countdown.current?.setPaused(paused)
  }, [paused, seconds, disabled, autoStart])

  function toggle() {
    countdown.current?.cancel()
    if (active) {
      countdown.current = null
      setRemaining(null)
    } else {
      countdown.current = startCountdown(seconds, setRemaining)
    }
  }

  return (
    <>
      <button
        type="button"
        className={styles.timer}
        data-state={state}
        data-urgency={urgency}
        data-readout={showReadout || undefined}
        onClick={toggle}
        disabled={disabled || paused}
        aria-label={`${action} sand timer`}
        aria-describedby={timeId}
        title={`${action} sand timer`}
      >
        <Hourglass seconds={seconds} running={active} />
        <span id={timeId} role="timer" className={showReadout ? styles.readout : styles.announcement}>{readout}</span>
      </button>
      <span role="status" className={styles.announcement}>{expired ? readout : ''}</span>
    </>
  )
}
