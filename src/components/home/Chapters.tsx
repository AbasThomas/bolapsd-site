import { useEffect, useState } from 'react'
import { lenis } from '../../lib/scroll'

/* The data-chapter names on the page, in order. */
const names = ['Opening', 'Pieces', 'Close up', 'Fitting room', 'Emblem', 'Lookbook', 'Basement', 'Spray wall']

/** Scene marks at the edge of the screen. Hover for the name, press to cut to it. */
export function Chapters() {
  const [at, setAt] = useState(0)
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('[data-chapter]'))
    const on = () => {
      let k = 0
      els.forEach((e, i) => e.getBoundingClientRect().top <= innerHeight * 0.5 && (k = i))
      setAt(k)
    }
    on()
    addEventListener('scroll', on, { passive: true })
    return () => removeEventListener('scroll', on)
  }, [])
  const go = (i: number) => {
    const y = document.querySelectorAll<HTMLElement>('[data-chapter]')[i].getBoundingClientRect().top + scrollY
    const l = lenis()
    if (l) l.scrollTo(y, { duration: 1.4 })
    else scrollTo({ top: y })
  }
  return (
    <nav className="chapters" aria-label="Scenes">
      {names.map((n, i) => (
        <button key={n} type="button" aria-current={i === at} onClick={() => go(i)}>
          <span>{n}</span>
        </button>
      ))}
    </nav>
  )
}
