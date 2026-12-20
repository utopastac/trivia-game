import { memo, useRef, useState, useCallback, useEffect, useId, useLayoutEffect, type MouseEvent } from 'react'
import { gsap } from 'gsap'
import { Check, Info, X } from 'lucide-react'
import { CATEGORIES } from '../../data/categories'
import type { CardEntry } from '../../data/cards'
import { PROMPT_LABELS, type GameCard } from '../../data/describe'
import { useAppStore } from '../../store/useAppStore'
import { parseInline } from '../../utils/parseInline'
import styles from './TriviaCard.module.css'

export interface DragVelocity {
  x: number
  y: number
}

export function shouldCommitSwipe(travel: number, cross: number, velocity: number, size: number) {
  const threshold = gsap.utils.clamp(56, 92, size * 0.19)
  // Project a short flick, allowing natural thumb arcs while letting a deliberate reversal cancel.
  return travel >= 16 && travel >= Math.abs(cross) * 0.55
    && velocity > -0.25 && travel + velocity * 100 >= threshold
}

interface Props {
  data: GameCard
  packName: string
  sceneRef?: (el: HTMLDivElement | null) => void
  interactive: boolean
  onLiftChange?: (lifted: boolean) => void
  onDiscard?: (velocity: DragVelocity) => void
  initialFlipped?: boolean
  onFlipChange?: (flipped: boolean) => void
  stacked?: boolean
}

interface FaceProps {
  data: GameCard
  packName: string
  answers: boolean
  back?: boolean
  active?: boolean
  onShowFact?: (entry: CardEntry) => void
  onPromptClick?: (event: MouseEvent, index: number) => void
}

export const CardFace = memo(function CardFace({ data, packName, answers, back, active, onShowFact, onPromptClick }: FaceProps) {
  const showEasy = useAppStore((s) => s.showEasy)
  const describe = 'prompts' in data
  const playedIds = useAppStore((s) => !describe && s.showEasy ? s.played.get(s.packId) : undefined)
  const completed = useAppStore((s) => describe && back ? s.completedPrompts : undefined)
  const label = describe ? packName : showEasy ? data.id : answers ? 'Answers' : packName
  const rowsLabel = describe ? 'Prompts' : answers ? 'Answers' : 'Questions'
  const rowsRef = useRef<HTMLDivElement>(null)
  const [overflow, setOverflow] = useState(false)
  const scrollable = active && overflow

  useLayoutEffect(() => {
    const rows = rowsRef.current
    if (!active || !rows) return
    const measure = () => setOverflow(rows.scrollHeight > rows.clientHeight)
    const observer = new ResizeObserver(measure)
    observer.observe(rows)
    for (const row of rows.children) observer.observe(row)
    measure()
    return () => observer.disconnect()
  }, [active, data])

  if (describe && !answers && !back) {
    return (
      <div className={styles.face} aria-hidden={!active} inert={!active}>
        <button type="button" className={styles.cover} data-clickable="false">
          <span className={styles.coverTitle}>{packName}</span>
        </button>
      </div>
    )
  }

  return (
    <div className={back ? `${styles.face} ${styles.back}` : styles.face} aria-hidden={!active} inert={!active}>
      <div className={styles.brandBand}>
        {active && !describe ? (
          <button
            type="button"
            className={styles.bandLabel}
            data-clickable="false"
            aria-label={answers ? 'Show questions' : 'Show answers'}
            aria-description={packName}
          >
            {label}
          </button>
        ) : <span className={styles.bandLabel}>{label}</span>}
      </div>
      <div
        ref={rowsRef}
        className={styles.rows}
        data-scrollable={scrollable || undefined}
        tabIndex={scrollable ? 0 : describe && active ? -1 : undefined}
        role={scrollable || describe ? 'region' : undefined}
        aria-label={scrollable || describe ? rowsLabel : undefined}
      >
        {describe ? PROMPT_LABELS.map((category, index) => (
          <button
            type="button"
            key={category}
            className={`${styles.row} ${styles.promptRow}`}
            data-category={category}
            data-clickable="false"
            aria-pressed={completed?.has(index)}
            onClick={(event) => onPromptClick?.(event, index)}
          >
            <span className={styles.promptLabel} role="img" aria-label={category} title={category}>
              {category[0]}
            </span>
            <span className={`${styles.rowContent} ${styles.promptText}`}>{data.prompts[index]}</span>
            <Check className={styles.promptTick} size={20} strokeWidth={3} aria-hidden="true" />
          </button>
        )) : data.entries.map((entry) => {
          const cat = CATEGORIES[entry.category]
          return (
            <div key={entry.id} className={styles.row}>
              <div className={styles.category}>
                <span className={styles.categoryOval} style={{ background: cat.color }}>{cat.abbr}</span>
                {showEasy && !answers && (
                  <>
                    <span className={`${styles.easyBadge} ${styles[entry.difficulty]}`}>{entry.difficulty}</span>
                    {playedIds?.has(entry.id) && (
                      <span className={styles.seenBadge}>Seen</span>
                    )}
                  </>
                )}
              </div>
              <div className={styles.rowContent}>
                <span className={answers ? styles.answerText : styles.questionText}>
                  {parseInline(answers ? entry.answer : entry.question)}
                </span>
              </div>
              {active && answers && entry.fact?.trim() && onShowFact && (
                <button
                  type="button"
                  className={styles.infoButton}
                  aria-label={`Show fact about ${entry.answer.replace(/\*/g, '')}`}
                  aria-haspopup="dialog"
                  onClick={(event) => {
                    event.stopPropagation()
                    event.currentTarget.focus({ preventScroll: true })
                    onShowFact(entry)
                  }}
                >
                  <Info size={18} aria-hidden="true" />
                </button>
              )}
            </div>
          )
        })}
      </div>
      <div className={`${styles.brandBand} ${styles.crestBand}`} aria-hidden="true" />
    </div>
  )
})

export default function TriviaCard({
  data,
  packName,
  sceneRef,
  interactive,
  onLiftChange,
  onDiscard,
  initialFlipped = false,
  onFlipChange,
  stacked = false,
}: Props) {
  const cardRef = useRef<HTMLDivElement>(null)
  const sceneEl = useRef<HTMLDivElement | null>(null)
  const describe = 'prompts' in data
  const [isFlipped, setIsFlipped] = useState(!describe && initialFlipped)
  const isFlipping = useRef(false)
  const refocus = useRef(false)
  const [factEntry, setFactEntry] = useState<CardEntry | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const factId = useId()

  useLayoutEffect(() => {
    if (factEntry && interactive && isFlipped) dialogRef.current?.showModal()
    else dialogRef.current?.close()
  }, [factEntry, interactive, isFlipped])

  useLayoutEffect(() => {
    if (!refocus.current) return
    const selector = describe ? `.${styles.rows}` : `button.${styles.bandLabel}`
    cardRef.current?.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true })
    refocus.current = false
  }, [describe, isFlipped])

  const onDiscardRef = useRef(onDiscard)
  useEffect(() => { onDiscardRef.current = onDiscard }, [onDiscard])

  useLayoutEffect(() => {
    const card = cardRef.current
    if (!card) return
    // Restoring a discard can put the previous top card back into the stack.
    if (describe) {
      setIsFlipped(false)
      isFlipping.current = false
    }
    gsap.set(card, describe ? { rotateY: 0, z: 0 } : { rotateY: isFlipped ? 180 : 0 })
    return () => { gsap.killTweensOf(card) }
  }, [describe && data.id, describe && stacked])

  const suppressFlip = useRef(false)
  const togglePrompt = useAppStore((s) => s.togglePrompt)

  const flip = useCallback(() => {
    if (isFlipping.current || (describe && isFlipped)) return
    const card = cardRef.current
    if (!card) return
    isFlipping.current = true
    if (describe) {
      onFlipChange?.(true)
      refocus.current = card.contains(document.activeElement)
      setIsFlipped(true)
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        gsap.set(card, { rotateY: 180 })
        isFlipping.current = false
        return
      }
    }
    const timeline = gsap.timeline({
      onComplete: () => {
        isFlipping.current = false
        if (describe) return
        const flipped = !isFlipped
        refocus.current = card.contains(document.activeElement)
        setIsFlipped(flipped)
        onFlipChange?.(flipped)
      },
    })
    timeline
      .to(card, { z: 52, duration: 0.16, ease: 'power2.out' })
      .to(card, { rotateY: isFlipped ? 0 : 180, duration: 0.42, ease: 'back.out(1.75)' }, 0)
      .to(card, { z: 0, duration: 0.22, ease: 'back.out(1.4)' }, 0.16)
  }, [describe, isFlipped, onFlipChange])

  useEffect(() => {
    const el = sceneEl.current
    if (!el || !interactive) return

    interface DragState {
      id: number
      pointerType: string
      startX: number
      startY: number
      lastX: number
      lastY: number
      gripX: number
      gripY: number
      width: number
      height: number
      scrollRows: HTMLElement | null
      scrollStart: number
      gesture: 'pending' | 'scroll' | 'swipe'
      samples: { x: number; y: number; time: number }[]
    }

    let drag: DragState | null = null
    let returning: gsap.core.Tween | undefined
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const setPose = gsap.quickSetter(el, 'css')

    const applyPose = (x: number, y: number) => {
      if (!drag) return
      if (reduced.matches) {
        setPose({ x, y })
        return
      }
      const lift = 1 - Math.exp(-Math.hypot(x, y) / 48)
      const torque = drag.gripX * y - drag.gripY * x
      const rotation = 13 * Math.tanh((torque + x * 0.16 - y * 0.06) / 95)
      setPose({ x, y, rotation, scale: 1 + lift * 0.045 })
    }

    const record = (state: DragState, x: number, y: number, time: number) => {
      const prev = state.samples[state.samples.length - 1]
      if (!prev || time - prev.time >= 4) {
        state.samples.push({ x, y, time })
      } else {
        prev.x = x
        prev.y = y
        prev.time = time
      }
      while (state.samples.length > 1 && time - state.samples[0].time > 100) {
        state.samples.shift()
      }
    }

    const onPointerDown = (event: globalThis.PointerEvent) => {
      if (!event.isPrimary || event.button !== 0) return
      const target = event.target
      // Let interactive controls (like the fact info button) handle their own presses.
      if (target instanceof Element && target.closest('button:not([data-clickable="false"])')) {
        suppressFlip.current = true
        return
      }
      suppressFlip.current = false
      const rect = el.getBoundingClientRect()
      const scrollRows = target instanceof Element ? target.closest<HTMLElement>('[data-scrollable]') : null
      drag = {
        id: event.pointerId,
        pointerType: event.pointerType,
        startX: event.clientX,
        startY: event.clientY,
        lastX: 0,
        lastY: 0,
        gripX: rect.width ? (event.clientX - rect.left) / rect.width - 0.5 : 0,
        gripY: rect.height ? (event.clientY - rect.top) / rect.height - 0.5 : 0,
        width: el.clientWidth,
        height: el.clientHeight,
        scrollRows,
        scrollStart: scrollRows?.scrollTop ?? 0,
        gesture: 'pending',
        samples: [{ x: 0, y: 0, time: event.timeStamp }],
      }
    }

    const onPointerMove = (event: globalThis.PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return
      const dx = event.clientX - drag.startX
      const dy = event.clientY - drag.startY

      if (drag.gesture === 'pending') {
        const distance = Math.hypot(dx, dy)
        if (distance < 6) return
        if (drag.scrollRows) {
          if (Math.abs(dx) > Math.abs(dy) * 1.15) {
            drag.gesture = 'swipe'
          } else if (Math.abs(dy) > Math.abs(dx) * 1.15) {
            drag.gesture = 'scroll'
          } else if (distance >= 12) {
            drag.gesture = Math.abs(dx) > Math.abs(dy) ? 'swipe' : 'scroll'
          } else {
            return
          }
        } else {
          drag.gesture = 'swipe'
        }
        suppressFlip.current = true
        if (drag.gesture === 'scroll') return
        gsap.killTweensOf(el)
        returning = undefined
        onLiftChange?.(true)
        if (drag.pointerType === 'mouse') {
          try { el.setPointerCapture(drag.id) } catch { /* pointer may already be gone */ }
        }
      }

      if (drag.gesture === 'scroll') {
        // Touch scrolls natively via touch-action: pan-y; for mouse drags, scroll the rows.
        if (drag.pointerType === 'mouse' && drag.scrollRows) {
          drag.scrollRows.scrollTop = drag.scrollStart - dy
        }
        return
      }

      drag.lastX = dx
      drag.lastY = dy
      record(drag, dx, dy, event.timeStamp)
      applyPose(dx, dy)
    }

    const onTouchMove = (event: TouchEvent) => {
      if (!drag) return
      if (drag.gesture === 'swipe') {
        if (event.cancelable) event.preventDefault()
        return
      }
      if (!drag.scrollRows && event.cancelable) {
        event.preventDefault()
      }
    }

    const onPointerEnd = (event: globalThis.PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return
      const state = drag
      drag = null

      // Leave pending taps for handleClick and leave scrolled cards completely untouched.
      if (state.gesture !== 'swipe') return

      const dx = event.type === 'pointerup' ? event.clientX - state.startX : state.lastX
      const dy = event.type === 'pointerup' ? event.clientY - state.startY : state.lastY
      // Flush the exact release pose so flyCard starts seamlessly from where the finger lifted.
      setPose({ x: dx, y: dy })
      if (!reduced.matches) {
        const lift = 1 - Math.exp(-Math.hypot(dx, dy) / 48)
        const torque = state.gripX * dy - state.gripY * dx
        const rotation = 13 * Math.tanh((torque + dx * 0.16 - dy * 0.06) / 95)
        setPose({ rotation, scale: 1 + lift * 0.045 })
      }

      record(state, dx, dy, event.timeStamp)
      const first = state.samples[0]
      const last = state.samples[state.samples.length - 1]
      const elapsed = Math.max(16, last.time - first.time)
      const vx = (last.x - first.x) / elapsed
      const vy = (last.y - first.y) / elapsed
      const recent = state.samples.filter((point) => last.time - point.time <= 45)
      const travel = Math.hypot(dx, dy)
      const ux = travel ? dx / travel : 0
      const uy = travel ? dy / travel : 0
      const speed = vx * ux + vy * uy
      const size = Math.min(state.width, state.height)
      const fling = travel > 0
        && shouldCommitSwipe(travel, 0, speed, size)
        && !recent.some((point) => (point.x - dx) * ux + (point.y - dy) * uy > 20)

      if (event.type === 'pointerup' && fling && onDiscardRef.current) {
        onDiscardRef.current({ x: vx, y: vy })
        return
      }
      returning = gsap.to(el, {
        x: 0, y: 0, rotation: 0, scale: 1,
        duration: reduced.matches ? 0 : gsap.utils.clamp(0.22, 0.36, 0.18 + Math.hypot(dx, dy) / 1000),
        ease: 'back.out(1.25)',
        onComplete: () => {
          returning = undefined
          onLiftChange?.(false)
        },
      })
    }

    el.addEventListener('pointerdown', onPointerDown)
    el.addEventListener('touchmove', onTouchMove, { passive: false })
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerEnd)
    window.addEventListener('pointercancel', onPointerEnd)

    return () => {
      returning?.kill()
      el.removeEventListener('pointerdown', onPointerDown)
      el.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerEnd)
      window.removeEventListener('pointercancel', onPointerEnd)
      onLiftChange?.(false)
    }
  }, [interactive, onLiftChange])

  const handleClick = useCallback((event: MouseEvent) => {
    if (suppressFlip.current && event.detail !== 0) return
    if (interactive) flip()
  }, [interactive, flip])

  const handlePromptClick = useCallback((event: MouseEvent, index: number) => {
    event.stopPropagation()
    if (!interactive || isFlipping.current || (suppressFlip.current && event.detail !== 0)) return
    togglePrompt(index)
  }, [interactive, togglePrompt])

  return (
    <>
      <div
        ref={(el) => { sceneEl.current = el; sceneRef?.(el) }}
        className={styles.scene}
        aria-hidden={!interactive}
        data-card-scene
        data-stacked={stacked || undefined}
      >
        <div ref={cardRef} className={styles.card} onClick={describe && isFlipped ? undefined : handleClick}>
          <CardFace data={data} packName={packName} answers={false} active={interactive && !isFlipped} />
          {(!describe || isFlipped) && (
            <CardFace data={data} packName={packName} answers back active={interactive && isFlipped}
              onShowFact={setFactEntry} onPromptClick={handlePromptClick} />
          )}
        </div>
      </div>
      {!describe && factEntry?.fact && (
        <dialog
          ref={dialogRef}
          className={styles.factDialog}
          aria-labelledby={`${factId}-answer`}
          aria-describedby={factId}
          onClick={(event) => {
            if (event.target === event.currentTarget) event.currentTarget.close()
          }}
          onClose={() => setFactEntry(null)}
        >
          <header className={styles.factHeader}>
            <h2 id={`${factId}-answer`}>{parseInline(factEntry.answer)}</h2>
            <button type="button" aria-label="Close fact" onClick={() => dialogRef.current?.close()}>
              <X size={20} aria-hidden="true" />
            </button>
          </header>
          <div id={factId} className={styles.factBody}>
            <p>{parseInline(factEntry.question.split(' A) ', 1)[0])}</p>
            <p>{parseInline(factEntry.fact)}</p>
          </div>
        </dialog>
      )}
    </>
  )
}
