import assert from 'node:assert/strict'
import { after, beforeEach, test } from 'node:test'
import { createServer } from 'vite'

const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
after(() => vite.close())
const { startCountdown } = await vite.ssrLoadModule('/src/components/SandTimer/countdown.ts')

beforeEach(t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'] })
  t.mock.method(console, 'warn', () => {})
  const original = Object.getOwnPropertyDescriptor(globalThis, 'AudioContext')
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'AudioContext', original)
    else delete globalThis.AudioContext
  })
})

test('delayed ticks catch up to the deadline and expire once without Web Audio', t => {
  globalThis.AudioContext = undefined
  const ticks = []
  startCountdown(5, remaining => ticks.push(remaining))
  t.mock.timers.tick(3801)
  t.mock.timers.tick(1198)
  t.mock.timers.tick(1)
  t.mock.timers.tick(2000)
  assert.deepEqual(ticks, [5, 2, 1, 0])
  assert.match(console.warn.mock.calls[0].arguments[0], /Web Audio/)
})

test('completion keeps the exact fraction of a second until undo, without ringing', t => {
  const close = t.mock.fn(async () => {})
  globalThis.AudioContext = class {
    state = 'running'
    createOscillator() { assert.fail('The bell must not ring while paused') }
    close = close
  }
  const ticks = []
  const timer = startCountdown(5, remaining => ticks.push(remaining))
  t.mock.timers.tick(1750)
  timer.setPaused(true)
  t.mock.timers.tick(10000)
  assert.equal(ticks.at(-1), 4)
  assert.equal(close.mock.callCount(), 0)

  timer.setPaused(false)
  t.mock.timers.tick(249)
  assert.equal(ticks.at(-1), 4)
  t.mock.timers.tick(1)
  assert.equal(ticks.at(-1), 3)
  timer.cancel()
  assert.equal(close.mock.callCount(), 1)
})

test('undo resumes only the remaining time and cannot restart an expired timer', t => {
  globalThis.AudioContext = undefined
  const ticks = []
  const timer = startCountdown(5, remaining => ticks.push(remaining))
  t.mock.timers.tick(4800)
  timer.setPaused(true)
  t.mock.timers.tick(5000)
  timer.setPaused(false)
  t.mock.timers.tick(199)
  assert.equal(ticks.at(-1), 1)
  t.mock.timers.tick(1)
  assert.equal(ticks.at(-1), 0)
  const expiredTicks = ticks.slice()
  timer.setPaused(true)
  timer.setPaused(false)
  t.mock.timers.tick(5000)
  assert.deepEqual(ticks, expiredTicks)
})

test('a denied audio context still allows manual reset and undo cannot restart the timer', t => {
  const denied = new DOMException('Blocked by browser', 'NotAllowedError')
  globalThis.AudioContext = class {
    constructor() { throw denied }
  }
  const ticks = []
  const timer = startCountdown(5, remaining => ticks.push(remaining))
  t.mock.timers.tick(1000)
  timer.cancel()
  timer.setPaused(true)
  timer.setPaused(false)
  t.mock.timers.tick(5000)
  assert.deepEqual(ticks, [5, 4])
  assert.equal(console.warn.mock.calls[0].arguments[1], denied)
})

test('unexpected errors are not mistaken for browser audio restrictions', () => {
  const bug = new TypeError('Incorrect audio options')
  globalThis.AudioContext = class {
    constructor() { throw bug }
  }
  assert.throws(() => startCountdown(5, () => {}), bug)
})

test('rejected playback leaves the visual expiry intact and releases the context', async t => {
  const denied = new DOMException('Playback blocked', 'NotAllowedError')
  const close = t.mock.fn(async () => {})
  globalThis.AudioContext = class {
    state = 'suspended'
    async resume() { throw denied }
    close = close
  }
  const ticks = []
  startCountdown(5, remaining => ticks.push(remaining))
  await Promise.resolve()
  t.mock.timers.tick(5000)
  assert.deepEqual(ticks, [5, 0])
  assert.equal(console.warn.mock.calls[0].arguments[1], denied)
  assert.equal(close.mock.callCount(), 1)
})
