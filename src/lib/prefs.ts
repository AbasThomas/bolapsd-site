import { useSyncExternalStore } from 'react'

export type Currency = 'NGN' | 'USD'
type Prefs = { sound: boolean; currency: Currency; still: boolean }

const KEY = 'bolapsd.prefs'
const media = window.matchMedia('(prefers-reduced-motion: reduce)')
const read = (): Partial<Prefs> => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}')
  } catch {
    return {}
  }
}

let state: Prefs = { sound: false, currency: 'NGN', still: media.matches, ...read() }
if (media.matches) state = { ...state, still: true }
const subs = new Set<() => void>()
const apply = () => document.documentElement.classList.toggle('still', state.still)
apply()

export function setPrefs(next: Partial<Prefs>) {
  state = { ...state, ...next }
  apply()
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* private mode: the choice lasts for this visit */
  }
  subs.forEach((f) => f())
}
media.addEventListener('change', (e) => setPrefs({ still: e.matches }))

export const getPrefs = () => state
export const usePrefs = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    () => state,
  )
export const finePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches
