const STORAGE_KEY = 'trivia-game:timer-enabled'

export function loadTimerEnabled(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'true'
  } catch (error) {
    if (!(error instanceof DOMException)) throw error
    console.warn('Could not read the saved sand timer preference.', error)
  }
  return false
}

export function saveTimerEnabled(enabled: boolean) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, String(enabled))
  } catch (error) {
    if (!(error instanceof DOMException)) throw error
    console.warn('Could not save the sand timer preference. It will apply for this session only.', error)
  }
}
