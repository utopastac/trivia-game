import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { gsap } from 'gsap'
import { shuffleWithCut, useAppStore } from '../../store/useAppStore'
import TriviaCard, { CardFace, shouldCommitSwipe, type DragVelocity } from '../TriviaCard'
import styles from './CardDeck.module.css'

function pilePosition(index: number) {
  return {
    x: ((index * 17) % 19) - 9,
    y: ((index * 11) % 15) - 7,
    rotation: ((index * 13) % 29) - 14,
  }
}

const STACK_SIZE = 5

interface PilePull {
  id: number
  startX: number
  startY: number
  distance: number
  directionX: number
  directionY: number
  samples: { x: number; y: number; time: number }[]
}

function centreOffset(from: HTMLElement, to: HTMLElement) {
  const a = from.getBoundingClientRect()
  const b = to.getBoundingClientRect()
  return {
    x: b.left + b.width / 2 - (a.left + a.width / 2),
    y: b.top + b.height / 2 - (a.top + a.height / 2),
  }
}

function cardDepth(offset: number) {
  return { y: offset * 15, scale: 1 - offset * 0.02 }
}

function flyCard(
  scene: HTMLElement,
  destination: HTMLElement,
  landing: { x: number; y: number; rotation: number; scale: number },
  velocity: DragVelocity,
  finish: () => void,
) {
  const offset = centreOffset(scene, destination)
  const dx = offset.x + landing.x
  const dy = offset.y + landing.y
  const distance = Math.hypot(dx, dy)
  const speed = Math.hypot(velocity.x, velocity.y)
  const duration = gsap.utils.clamp(0.18, 0.46, (0.18 + distance * 0.00065) / (1 + speed * 0.3))
  const carry = Math.min(duration * 1000, (distance * 1.6 + 60) / Math.max(speed, 0.01))
  const x = Number(gsap.getProperty(scene, 'x'))
  const y = Number(gsap.getProperty(scene, 'y'))
  const scale = Number(gsap.getProperty(scene, 'scale'))
  const rotation = Number(gsap.getProperty(scene, 'rotation'))
  const spin = gsap.utils.clamp(-16, 16, rotation * 0.8 + velocity.x * 4 - velocity.y * 2)
  const arc = Math.min(42, distance * 0.1)
  const upward = Math.abs(dy) > Math.abs(dx)
  const bend = upward ? Math.sign(velocity.x || x || spin) * arc * 0.55 : 0
  const pose = gsap.quickSetter(scene, 'css')
  const flight = { t: 0 }

  return gsap.to(flight, {
    t: 1, duration, ease: 'none',
    onUpdate() {
      // Hermite interpolation keeps the release velocity and brings the card to rest.
      const { t } = flight
      const progress = t * t * (3 - 2 * t)
      const momentum = t * (1 - t) ** 2
      const lift = 16 * t * momentum
      pose({
        x: x + dx * progress + velocity.x * carry * momentum + bend * lift,
        y: y + dy * progress + velocity.y * carry * momentum - (upward ? 0 : arc * lift),
        rotation: rotation + (landing.rotation - rotation) * progress + spin * lift,
        scale: scale + (landing.scale - scale) * progress + 0.045 * lift,
      })
    },
    onComplete: finish,
  })
}

function animateCut(upper: HTMLElement, lower: HTMLElement, pile: HTMLElement, finish: () => void) {
  const rect = upper.getBoundingClientRect()
  const { width, height } = rect
  const pileRect = pile.getBoundingClientRect()
  const availableWidth = pileRect.left > rect.right ? pileRect.left : window.innerWidth
  const gap = 24
  // Fit both packets, including their exposed edges and a little room to turn.
  const verticalFit = (window.innerHeight - 156 - gap) / (2 * (height + 44))
  const horizontalFit = (availableWidth - 32 - gap) / (2 * (width + 44))
  const vertical = verticalFit > horizontalFit
  const scale = Math.min(0.94, Math.max(verticalFit, horizontalFit))
  const reach = ((vertical ? height : width) + 44) * scale / 2 + gap / 2
  const centre = vertical
    ? window.innerHeight / 2 - 16 - (rect.top + height / 2)
    : Math.max(2 * reach + 8 - (rect.left + width / 2), -width * 0.4)
  const axis = vertical ? 'y' : 'x'
  const across = vertical ? 'x' : 'y'
  const travel = vertical ? reach : -reach
  const swing = vertical ? Math.min(24, width * 0.06) : Math.min(42, height * 0.1)
  const timeline = gsap.timeline({ onComplete: finish })
  const top = Array.from(upper.children)
  const base = Array.from(lower.children)

  timeline
    .to(upper, { [axis]: centre + travel, scale, duration: 0.44, ease: 'power2.inOut' }, 0)
    .to(lower, { [axis]: centre - travel, scale, duration: 0.4, ease: 'power2.inOut' }, 0.06)
    .to(upper, { [across]: -swing, rotation: -5, duration: 0.32, ease: 'sine.inOut' }, 0)
    .to(upper, { [across]: swing, rotation: 4, duration: 0.36, ease: 'sine.inOut' }, 0.32)
    .to(lower, { [across]: swing * 0.35, rotation: 2, duration: 0.38, ease: 'sine.inOut' }, 0.06)
    .to(top, { rotation: (i) => i * 1.5, duration: 0.28, ease: 'sine.inOut' }, 0.16)
    .to(base, {
      y: (i) => cardDepth(i).y,
      scale: (i) => cardDepth(i).scale,
      duration: 0.4, ease: 'power2.inOut',
    }, 0.06)
    // Change the stacking order only while there is felt between the packets.
    .set(upper, { zIndex: 0 }, 0.48)
    .to(upper, { [axis]: 0, scale: 1, duration: 0.44, ease: 'power2.inOut' }, 0.51)
    .to(upper, { [across]: 0, rotation: 0, duration: 0.3, ease: 'sine.inOut' }, 0.68)
    .to(top, {
      y: (i) => cardDepth(base.length + i).y,
      scale: (i) => cardDepth(base.length + i).scale,
      rotation: 0,
      duration: 0.4, stagger: { each: 0.025, from: 'end' }, ease: 'power2.inOut',
    }, 0.51)
    .to(lower, { x: 0, y: 0, scale: 1, rotation: 0, duration: 0.44, ease: 'power2.inOut' }, 0.58)
  return timeline
}

export default function CardDeck() {
  const packName = useAppStore((s) => s.deckName)
  const cards = useAppStore((s) => s.cards)
  const cardOrder = useAppStore((s) => s.cardOrder)
  const shufflePending = useAppStore((s) => s.shufflePending)
  const completeShuffle = useAppStore((s) => s.completeShuffle)
  const current = useAppStore((s) => s.current)
  const setCurrent = useAppStore((s) => s.setCurrent)
  const [orderVersion, setOrderVersion] = useState(0)
  const [nextOrder, setNextOrder] = useState<number[] | null>(null)
  const [motion, setMotion] = useState<'discard' | 'pull' | 'restore' | 'return' | null>(null)
  const animating = motion !== null
  const motionRef = useRef(motion)
  motionRef.current = motion
  const flipped = useAppStore((s) => s.flipped)
  const setFlipped = useAppStore((s) => s.setFlipped)
  const [pileScale, setPileScale] = useState(0.25)
  const sceneRef = useRef<HTMLDivElement | null>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const deckColumnRef = useRef<HTMLDivElement>(null)
  const stackRef = useRef<HTMLDivElement>(null)
  const upperPacketRef = useRef<HTMLDivElement>(null)
  const lowerPacketRef = useRef<HTMLDivElement>(null)
  const pileRef = useRef<HTMLDivElement>(null)
  const topDiscardRef = useRef<HTMLDivElement>(null)
  const pull = useRef<PilePull | null>(null)
  const didPull = useRef(false)
  const busy = useRef(false)
  const flight = useRef<gsap.core.Tween | null>(null)
  const previousOrder = useRef(cardOrder)
  const total = cardOrder.length
  const remaining = total - current
  const visibleCount = Math.min(STACK_SIZE, remaining)
  const cutAt = Math.ceil(visibleCount / 2)

  useLayoutEffect(() => {
    const wrapper = wrapperRef.current
    const stack = stackRef.current
    const pile = pileRef.current
    if (!wrapper || !stack || !pile) return
    const mobile = window.matchMedia('(max-width: 600px)')
    let frame = 0
    const layoutPile = () => {
      if (mobile.matches) {
        pile.style.aspectRatio = ''
      } else {
        pile.style.aspectRatio = `${stack.clientWidth} / ${stack.clientHeight}`
      }
      const scaleX = pile.clientWidth / stack.clientWidth
      const scaleY = pile.clientHeight / stack.clientHeight
      setPileScale(Math.min(scaleX, scaleY))
      wrapper.scrollTop = 0
    }
    const scheduleLayout = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(layoutPile)
    }
    const observer = new ResizeObserver(scheduleLayout)
    observer.observe(stack)
    observer.observe(pile)
    layoutPile()
    mobile.addEventListener('change', scheduleLayout)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      mobile.removeEventListener('change', scheduleLayout)
    }
  }, [])

  useLayoutEffect(() => {
    if (previousOrder.current === cardOrder) return
    previousOrder.current = cardOrder
    pull.current = null
    didPull.current = false
    busy.current = false
    setNextOrder(null)
    setMotion(null)
    setOrderVersion((version) => version + 1)
  }, [cardOrder, current])

  useLayoutEffect(() => {
    if (!shufflePending || animating || nextOrder) return
    if (remaining < 2) {
      completeShuffle(cardOrder)
      return
    }
    const order = shuffleWithCut(cardOrder, current, cutAt)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      completeShuffle(order)
    } else {
      setNextOrder(order)
    }
  }, [shufflePending, animating, nextOrder, cardOrder, current, cutAt, remaining, completeShuffle])

  useLayoutEffect(() => {
    const upper = upperPacketRef.current
    const lower = lowerPacketRef.current
    const pile = pileRef.current
    if (!shufflePending || !nextOrder || !upper || !lower || !pile) return
    const timeline = animateCut(upper, lower, pile, () => completeShuffle(nextOrder))
    return () => { timeline.revert() }
  }, [shufflePending, nextOrder, completeShuffle])

  useLayoutEffect(() => () => { flight.current?.kill() }, [cardOrder])

  const handleLiftChange = useCallback((lifted: boolean) => {
    const keepLifted = lifted || motionRef.current === 'discard'
    const column = deckColumnRef.current
    if (column) {
      if (keepLifted) column.dataset.lifted = ''
      else delete column.dataset.lifted
    }
    const nextScene = stackRef.current?.querySelector<HTMLElement>('[data-next] [data-card-scene]')
    if (nextScene) {
      if (keepLifted) delete nextScene.dataset.stacked
      else nextScene.dataset.stacked = ''
    }
  }, [])

  const discard = useCallback((velocity: DragVelocity) => {
    const scene = sceneRef.current
    const pile = pileRef.current
    if (busy.current || current >= total || !scene || !pile) return
    busy.current = true
    gsap.killTweensOf(scene)
    const finishDiscard = () => {
      flight.current = null
      busy.current = false
      setMotion(null)
      setCurrent(current + 1)
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finishDiscard()
      return
    }
    setMotion('discard')
    flight.current = flyCard(scene, pile, { ...pilePosition(current), scale: pileScale }, velocity, finishDiscard)
  }, [current, total, pileScale, setCurrent])

  const settleDiscard = (restore: boolean, velocity: DragVelocity = { x: 0, y: 0 }) => {
    const card = topDiscardRef.current
    const stack = stackRef.current
    if (!card || !stack) return
    busy.current = true
    stack.style.removeProperty('--pull')
    setMotion(restore ? 'restore' : 'return')
    const home = { ...pilePosition(current - 1), scale: pileScale }
    const finish = () => {
      flight.current = null
      busy.current = false
      setMotion(null)
      if (restore) setCurrent(current - 1)
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (!restore) gsap.set(card, home)
      finish()
    } else if (restore) {
      flight.current = flyCard(card, stack, { x: 0, y: 0, rotation: 0, scale: 1 }, velocity, finish)
    } else {
      flight.current = gsap.to(card, { ...home, duration: 0.28, ease: 'back.out(1.25)', onComplete: finish })
    }
  }

  const startPull = (event: PointerEvent<HTMLButtonElement>) => {
    const card = topDiscardRef.current
    const stack = stackRef.current
    if (!event.isPrimary || event.button !== 0 || busy.current || !card || !stack) return
    const offset = centreOffset(card, stack)
    const distance = Math.hypot(offset.x, offset.y)
    event.currentTarget.setPointerCapture(event.pointerId)
    didPull.current = false
    pull.current = {
      id: event.pointerId, startX: event.clientX, startY: event.clientY,
      distance, directionX: offset.x / distance, directionY: offset.y / distance,
      samples: [{ x: 0, y: 0, time: event.timeStamp }],
    }
  }

  const movePull = (event: PointerEvent<HTMLButtonElement>) => {
    const drag = pull.current
    const card = topDiscardRef.current
    if (!drag || drag.id !== event.pointerId || !card) return
    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY
    if (!didPull.current) {
      if (Math.hypot(dx, dy) < 6 || busy.current || shufflePending) return
      didPull.current = true
      busy.current = true
      setMotion('pull')
    }
    // Project onto the line to the deck so the same gesture works from above or beside it.
    const travel = dx * drag.directionX + dy * drag.directionY
    drag.samples.push({ x: dx, y: dy, time: event.timeStamp })
    while (drag.samples.length > 1 && event.timeStamp - drag.samples[0].time > 85) drag.samples.shift()
    const progress = gsap.utils.clamp(0, 1, travel / drag.distance)
    const home = pilePosition(current - 1)
    stackRef.current?.style.setProperty('--pull', String(progress))
    const lift = 1 - Math.exp(-Math.hypot(dx, dy) / 56)
    gsap.set(card, {
      xPercent: -50, yPercent: -50,
      x: home.x + dx, y: home.y + dy,
      rotation: home.rotation * (1 - progress),
      scale: pileScale + (1 - pileScale) * progress + lift * 0.03,
    })
  }

  const endPull = (event: PointerEvent<HTMLButtonElement>) => {
    const drag = pull.current
    if (!drag || drag.id !== event.pointerId) return
    pull.current = null
    if (!didPull.current) return
    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY
    const travel = dx * drag.directionX + dy * drag.directionY
    const cross = dx * drag.directionY - dy * drag.directionX
    const recent = drag.samples.filter((sample) => event.timeStamp - sample.time <= 85)
    const first = recent[0]
    const elapsed = first ? Math.max(16, event.timeStamp - first.time) : 0
    const velocity = first
      ? { x: (dx - first.x) / elapsed, y: (dy - first.y) / elapsed }
      : { x: 0, y: 0 }
    const speed = velocity.x * drag.directionX + velocity.y * drag.directionY
    const commit = event.type === 'pointerup'
      && shouldCommitSwipe(travel, cross, speed, drag.distance)
      && !recent.some(({ x, y }) => x * drag.directionX + y * drag.directionY - travel > 20)
    settleDiscard(commit, velocity)
  }

  const visibleCards = nextOrder
    ? [...cardOrder.slice(current, current + cutAt), ...nextOrder.slice(current, current + visibleCount - cutAt)]
    : cardOrder.slice(current, current + STACK_SIZE + (motion === 'discard' ? 1 : 0))
  const renderCards = (start: number, end: number) => visibleCards.slice(start, end).map((cardIndex, packetOffset) => {
    const offset = start + packetOffset
    const index = current + offset
    const active = offset === 0
    const incoming = nextOrder !== null && offset >= cutAt
    const exposed = (incoming && offset === cutAt) || (offset === 1 && motion === 'discard')
    const restoring = motion === 'restore'
    const tail = offset === STACK_SIZE - 1
    const depthOffset = motion === 'discard' && !active ? offset - 1 : restoring ? offset + 1 : offset
    const depth = cardDepth(depthOffset)
    const cardStyle: CSSProperties | undefined = active && !restoring
      ? ({ '--depth': 0 } as CSSProperties)
      : {
          '--depth': offset,
          transform: `translateY(${depth.y}px) scale(${depth.scale})`,
          zIndex: active ? STACK_SIZE : STACK_SIZE - offset,
          opacity: restoring && tail ? 0 : undefined,
        } as CSSProperties
    return (
      <div
        key={`${orderVersion}-${index}-${cardIndex}-${incoming}`}
        className={`${styles.deckCard} ${active ? styles.activeCard : styles.nextCard}`}
        data-deck-card
        data-next={offset === 1 || undefined}
        data-tail={tail || undefined}
        style={cardStyle}
      >
        <TriviaCard
          sceneRef={active ? (el) => { sceneRef.current = el } : undefined}
          data={cards[cardIndex]}
          packName={packName}
          interactive={active && !animating && !shufflePending}
          stacked={!active && !exposed}
          onLiftChange={active ? handleLiftChange : undefined}
          onDiscard={active ? discard : undefined}
          initialFlipped={!incoming && (flipped[index] ?? false)}
          onFlipChange={(value) => setFlipped(index, value)}
        />
      </div>
    )
  })

  return (
    <div
      className={styles.deckWrapper}
      ref={wrapperRef}
      tabIndex={0}
      role="region"
      aria-label={cards[0] && 'prompts' in cards[0] ? `${packName} table` : 'Trivia table'}
      aria-keyshortcuts="ArrowRight"
      aria-description="Press the right arrow to discard the top card."
      onKeyDown={(event) => {
        if (event.key !== 'ArrowRight' || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
        if (event.target !== event.currentTarget && !sceneRef.current?.contains(event.target as Node)) return
        if (shufflePending || animating || deckColumnRef.current?.hasAttribute('data-lifted') || !remaining) return
        event.preventDefault()
        if (event.repeat) return
        event.currentTarget.focus({ preventScroll: true })
        discard({ x: 0, y: 0 })
      }}
    >
      <div className={styles.table}>
        <div className={styles.deckColumn} ref={deckColumnRef} data-lifted={motion === 'discard' || undefined}>
          <div
            className={styles.stack}
            ref={stackRef}
            data-cutting={!!nextOrder || undefined}
            data-pulling={motion === 'pull' || undefined}
            data-empty={remaining === 0 || undefined}
          >
            <div className={`${styles.packet} ${styles.lowerPacket}`} ref={lowerPacketRef}>
              {renderCards(cutAt, visibleCards.length)}
            </div>
            <div className={`${styles.packet} ${styles.upperPacket}`} ref={upperPacketRef}>
              {renderCards(0, cutAt)}
            </div>
            {remaining === 0 && (
              <div className={styles.emptyDeck}>No cards left. Restore a card or refresh to start again.</div>
            )}
          </div>
          <span className={styles.hint}>{remaining} {remaining === 1 ? 'card' : 'cards'} remaining</span>
        </div>
        <div ref={pileRef} className={styles.pile} data-lifted={motion === 'pull' || motion === 'restore' || motion === 'return' || undefined}>
          <div className={styles.pileCards} aria-hidden="true">
            {cardOrder.slice(0, current).map((cardIndex, index) => {
              const position = pilePosition(index)
              return (
                <div
                  key={`${index}-${cardIndex}`}
                  ref={index === current - 1 ? topDiscardRef : undefined}
                  className={styles.pileCard}
                  style={{ transform: `translate(-50%, -50%) translate(${position.x}px, ${position.y}px) rotate(${position.rotation}deg) scale(${pileScale})` }}
                >
                  <CardFace data={cards[cardIndex]} packName={packName} answers={flipped[index] ?? false} />
                </div>
              )
            })}
          </div>
          <button
            className={styles.pileButton}
            onPointerDown={startPull}
            onPointerMove={movePull}
            onPointerUp={endPull}
            onPointerCancel={endPull}
            onLostPointerCapture={endPull}
            onClick={(event) => {
              if (!busy.current && (!didPull.current || event.detail === 0)) settleDiscard(true)
            }}
            disabled={current === 0 || (motion !== 'pull' && (animating || shufflePending))}
            aria-label={`Discard pile, ${current} ${current === 1 ? 'card' : 'cards'}. Restore previous card`}
          />
        </div>
      </div>
    </div>
  )
}
