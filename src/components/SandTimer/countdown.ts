function prepareBell() {
  if (typeof AudioContext !== 'function') {
    console.warn('Web Audio is unavailable. The sand timer will finish without a bell.')
    return null
  }

  // Audio must be unlocked by the tap, not by the expiry callback.
  let audio: AudioContext
  try {
    audio = new AudioContext()
  } catch (error) {
    if (!(error instanceof DOMException)) throw error
    console.warn('Could not initialise the sand timer bell. The countdown will continue.', error)
    return null
  }
  if (audio.state === 'suspended') {
    void audio.resume().catch(error => {
      console.warn('Could not enable the sand timer bell. The countdown will continue.', error)
    })
  }
  return audio
}

function ring(audio: AudioContext) {
  const now = audio.currentTime
  // A short, inharmonic overtone gives the strike a metallic sound.
  for (const [frequency, volume, decay] of [[880, 0.16, 1.4], [2310, 0.05, 0.5]]) {
    const tone = audio.createOscillator()
    const envelope = audio.createGain()
    tone.frequency.value = frequency
    envelope.gain.setValueAtTime(0, now)
    envelope.gain.linearRampToValueAtTime(volume, now + 0.008)
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + decay)
    tone.connect(envelope).connect(audio.destination)
    tone.start(now)
    tone.stop(now + decay)
  }
}

export function startCountdown(seconds: number, update: (remaining: number) => void) {
  const deadline = Date.now() + seconds * 1000
  const audio = prepareBell()
  let timeout: number

  function cancel() {
    clearTimeout(timeout)
    if (audio && audio.state !== 'closed') {
      void audio.close().catch(error => console.warn('Could not release the sand timer audio context.', error))
    }
  }

  function tick() {
    const ms = Math.max(0, deadline - Date.now())
    update(Math.ceil(ms / 1000))
    if (ms > 0) {
      timeout = setTimeout(tick, ms % 1000 || 1000)
    } else if (audio?.state === 'running') {
      ring(audio)
      timeout = setTimeout(cancel, 1500)
    } else {
      if (audio) console.warn(`Sand timer bell skipped: audio is ${audio.state}.`)
      cancel()
    }
  }

  tick()
  return cancel
}
