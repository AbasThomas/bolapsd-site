import Lenis from 'lenis'
import { gsap, ScrollTrigger } from './gsap'
import { finePointer, getPrefs } from './prefs'

let instance: Lenis | null = null
export const lenis = () => instance

/** Smooth wheel on desktop only. Touch keeps the phone's own scrolling. */
export function startScroll() {
  if (instance || getPrefs().still || !finePointer()) return () => {}
  const l = new Lenis({ lerp: 0.13, wheelMultiplier: 1, prevent: (n) => n.closest?.('dialog') != null })
  instance = l
  l.on('scroll', ScrollTrigger.update)
  const tick = (t: number) => l.raf(t * 1000)
  gsap.ticker.add(tick)
  gsap.ticker.lagSmoothing(0)
  return () => {
    gsap.ticker.remove(tick)
    l.destroy()
    instance = null
  }
}

let locks = 0
export function lockScroll(on: boolean) {
  locks = Math.max(0, locks + (on ? 1 : -1))
  document.documentElement.classList.toggle('locked', locks > 0)
  if (locks > 0) instance?.stop()
  else instance?.start()
}
