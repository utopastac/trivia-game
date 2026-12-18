import { memo, useRef, useState, useCallback, useEffect, useId, useLayoutEffect, type MouseEvent } from 'react'
import { gsap } from 'gsap'
import { Draggable } from 'gsap/dist/Draggable'
import { Info, X } from 'lucide-react'
import { CATEGORIES } from '../../data/categories'
import type { CardEntry, TriviaCardData } from '../../data/cards'
import { useAppStore } from '../../store/useAppStore'
import { parseInline } from '../../utils/parseInline'
import styles from './TriviaCard.module.css'

gsap.registerPlugin(Draggable)

export interface DragVelocity {
  x: number
  y: number
}

export function shouldCommitSwipe(travel: number, cross: number, velocity: number, size: number) {
  const threshold = gsap.utils.clamp(60, 96, size * 0.2)
  // Project a short flick, but let a deliberate reversal cancel even a long pull.
  return travel >= 18 && travel >= Math.abs(cross) * 0.65
    && velocity > -0.35 && travel + velocity * 95 >= threshold
}

interface Props {
  data: TriviaCardData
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
  data: TriviaCardData
  packName: string
  answers: boolean
  back?: boolean
  active?: boolean
  onShowFact?: (entry: CardEntry) => void
}

export const CardFace = memo(function CardFace({ data, packName, answers, back, active, onShowFact }: FaceProps) {
  const showEasy = useAppStore((s) => s.showEasy)
  const label = showEasy ? data.id : answers ? 'Answers' : packName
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

  return (
    <div className={back ? `${styles.face} ${styles.back}` : styles.face} aria-hidden={!active} inert={!active}>
      <div className={styles.brandBand}>
        {active ? (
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
        tabIndex={scrollable ? 0 : undefined}
        role={scrollable ? 'region' : undefined}
        aria-label={scrollable ? (answers ? 'Answers' : 'Questions') : undefined}
      >
        {data.entries.map((entry) => {
          const cat = CATEGORIES[entry.category]
          return (
            <div key={entry.id} className={styles.row}>
              <div className={styles.category}>
                <span className={styles.categoryOval} style={{ background: cat.color }}>{cat.abbr}</span>
                {showEasy && !answers && (
                  <span className={`${styles.easyBadge} ${styles[entry.difficulty]}`}>{entry.difficulty}</span>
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
  const [isFlipped, setIsFlipped] = useState(initialFlipped)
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
    cardRef.current?.querySelector<HTMLButtonElement>(`button.${styles.bandLabel}`)?.focus({ preventScroll: true })
    refocus.current = false
  }, [isFlipped])

  const onDiscardRef = useRef(onDiscard)
  useEffect(() => { onDiscardRef.current = onDiscard }, [onDiscard])

  useLayoutEffect(() => {
    const card = cardRef.current
    if (!card) return
    gsap.set(card, { rotateY: initialFlipped ? 180 : 0 })
    return () => { gsap.killTweensOf(card) }
  }, [])

  const suppressFlip = useRef(false)

  const flip = useCallback(() => {
    if (isFlipping.current) return
    const card = cardRef.current
    if (!card) return
    isFlipping.current = true
    const timeline = gsap.timeline({
      onComplete: () => {
        const flipped = !isFlipped
        refocus.current = card.contains(document.activeElement)
        setIsFlipped(flipped)
        onFlipChange?.(flipped)
        isFlipping.current = false
      },
    })
    timeline
      .to(card, { z: 40, duration: 0.15, ease: 'power2.out' })
      .to(card, { rotateY: isFlipped ? 0 : 180, duration: 0.3, ease: 'power2.inOut' }, 0)
      .to(card, { z: 0, duration: 0.15, ease: 'power2.in' }, 0.15)
  }, [isFlipped, onFlipChange])

  useEffect(() => {
    const el = sceneEl.current
    if (!el || !interactive) return

    let gripX = 0
    let gripY = 0
    let width = 0
    let height = 0
    let scrollRows: HTMLElement | null = null
    let scrollStart = 0
    let scrolling = false
    let samples: { x: number; y: number; time: number }[] = []
    let returning: gsap.core.Tween | undefined
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const mobile = window.matchMedia('(max-width: 600px)')

    const record = (drag: Draggable) => {
      const time = drag.pointerEvent.timeStamp
      samples.push({ x: drag.x, y: drag.y, time })
      while (samples.length > 1 && time - samples[0].time > 85) samples.shift()
    }

    const [d] = Draggable.create(el, {
      type: 'x,y',
      minimumMovement: 6,
      zIndexBoost: false,
      dragClickables: false,
      allowEventDefault: true,
      onPress(this: Draggable) {
        // Releasing an info-button press outside the button can click its parent.
        suppressFlip.current = !this.isPressed
        if (!this.isPressed) return
        gsap.killTweensOf(el)
        const target = this.pointerEvent.target
        scrollRows = target instanceof Element ? target.closest<HTMLElement>('[data-scrollable]') : null
        scrollStart = scrollRows?.scrollTop ?? 0
        scrolling = false
        const rect = el.getBoundingClientRect()
        width = el.clientWidth
        height = el.clientHeight
        gripX = (this.pointerX - rect.left) / rect.width - 0.5
        gripY = (this.pointerY - rect.top) / rect.height - 0.5
        samples = []
        record(this)
      },
      onMove(this: Draggable) {
        record(this)
      },
      onDragStart(this: Draggable) {
        suppressFlip.current = true
        scrolling = !!scrollRows && Math.abs(this.y - this.startY) >= Math.abs(this.x - this.startX)
        if (!scrolling) onLiftChange?.(true)
      },
      onDrag(this: Draggable) {
        if (scrolling && scrollRows) {
          // Touch pans natively. For a mouse drag, move the rows instead of the card.
          if ('pointerType' in this.pointerEvent && this.pointerEvent.pointerType === 'mouse') {
            scrollRows.scrollTop = scrollStart - (this.y - this.startY)
          }
          gsap.set(el, { x: this.startX, y: this.startY })
          return
        }
        if (reduced.matches) return
        const { x, y } = this
        const lift = 1 - Math.exp(-Math.hypot(x, y) / 48)
        const torque = gripX * y - gripY * x
        const rotation = 13 * Math.tanh((torque + x * 0.16 - y * 0.06) / 95)
        gsap.set(el, { rotation, scale: 1 + lift * 0.045 })
      },
      onRelease(this: Draggable) {
        if ((!suppressFlip.current || scrolling) && !this.x && !this.y) return
        record(this)
        const first = samples[0]
        const elapsed = Math.max(16, this.pointerEvent.timeStamp - first.time)
        const vx = (this.x - first.x) / elapsed
        const vy = (this.y - first.y) / elapsed
        const dx = this.x - this.startX
        const dy = this.y - this.startY
        // A quick pull-back can still have a positive average velocity over the whole sample.
        const right = shouldCommitSwipe(dx, dy, vx, width)
          && !samples.some((point) => point.x - this.x > 14)
        const up = !scrollRows && mobile.matches && shouldCommitSwipe(-dy, dx, -vy, height)
          && !samples.some((point) => this.y - point.y > 14)
        const released = /^(pointerup|mouseup|touchend)$/.test(this.pointerEvent.type)
        if (released && suppressFlip.current && !scrolling && (right || up) && onDiscardRef.current) {
          onLiftChange?.(false)
          onDiscardRef.current({ x: vx, y: vy })
          return
        }
        returning = gsap.to(el, {
          x: 0, y: 0, rotation: 0, scale: 1,
          duration: reduced.matches ? 0 : gsap.utils.clamp(0.22, 0.38, 0.2 + Math.hypot(dx, dy) / 1000),
          ease: 'back.out(1.25)',
          onComplete: () => onLiftChange?.(false),
        })
      },
    })

    return () => {
      returning?.kill()
      d.kill()
      onLiftChange?.(false)
    }
  }, [interactive, onLiftChange])

  const handleClick = useCallback((event: MouseEvent) => {
    if (suppressFlip.current && event.detail !== 0) return
    if (interactive) flip()
  }, [interactive, flip])

  return (
    <>
      <div
        ref={(el) => { sceneEl.current = el; sceneRef?.(el) }}
        className={styles.scene}
        aria-hidden={!interactive}
        data-stacked={stacked || undefined}
      >
        <div ref={cardRef} className={styles.card} onClick={handleClick}>
          <CardFace data={data} packName={packName} answers={false} active={interactive && !isFlipped} />
          <CardFace data={data} packName={packName} answers back active={interactive && isFlipped} onShowFact={setFactEntry} />
        </div>
      </div>
      {factEntry?.fact && (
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
