import { createContext, useCallback, useContext, useEffect, useMemo, useRef, type ComponentProps, type MouseEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { gsap, ScrollTrigger } from '../lib/gsap'
import { getPrefs } from '../lib/prefs'
import { lenis } from '../lib/scroll'
import { cut } from '../lib/sound'

const Go = createContext<(to: string) => void>(() => {})
// eslint-disable-next-line react-refresh/only-export-components
export const useGo = () => useContext(Go)

/** The cut between pages: the line of light that changes the polo climbs the whole screen. */
export function TransitionProvider({ children }: { children: ReactNode }) {
  const wipe = useRef<HTMLDivElement>(null)
  const busy = useRef(false)
  const nav = useNavigate()
  const loc = useLocation()
  const waiting = useRef<(() => void) | null>(null)

  useEffect(() => {
    // A plain in-page anchor needs nothing. A link that came through the cut still has to finish it.
    if (loc.hash && !waiting.current) return
    if (waiting.current) {
      const l = lenis()
      if (l) l.scrollTo(0, { immediate: true, force: true })
      else window.scrollTo(0, 0)
    }
    const id = requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        ScrollTrigger.refresh()
        waiting.current?.()
        waiting.current = null
      }),
    )
    return () => cancelAnimationFrame(id)
  }, [loc.pathname, loc.hash])

  const go = useCallback(
    (to: string) => {
      if (busy.current) return
      const same = to.split(/[?#]/)[0] === location.pathname
      if (same || getPrefs().still) {
        waiting.current = () => {}
        void nav(to)
        if (same) lenis()?.scrollTo(0)
        return
      }
      busy.current = true
      const el = wipe.current!
      cut()
      gsap
        .timeline()
        .set(el, { display: 'block' })
        .fromTo(el, { yPercent: 112 }, { yPercent: 0, duration: 0.62, ease: 'power3.inOut' })
        .add(() => {
          waiting.current = () => {
            gsap.to(el, {
              yPercent: -112,
              duration: 0.85,
              delay: 0.06,
              ease: 'power3.inOut',
              onStart: () => void (busy.current = false),
              onComplete: () => void gsap.set(el, { display: 'none' }),
            })
          }
          void nav(to)
        })
    },
    [nav],
  )

  return (
    <Go.Provider value={useMemo(() => go, [go])}>
      {children}
      <div className="wipe" ref={wipe} aria-hidden="true" />
    </Go.Provider>
  )
}

/** Site link. Plays the cut; modified clicks and new tabs behave as normal links. */
export function A({ to, onClick, ...rest }: Omit<ComponentProps<typeof Link>, 'to'> & { to: string }) {
  const go = useGo()
  return (
    <Link
      to={to}
      {...rest}
      onClick={(e: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(e)
        if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        e.preventDefault()
        go(to)
      }}
    />
  )
}
