import { useCallback, useEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger } from '../../lib/gsap'
import { getPrefs, usePrefs } from '../../lib/prefs'
import { products, stockLabel } from '../../data/products'
import { attr, lightFor } from '../../lib/light'
import { price } from '../../lib/cart'
import { pluck, swish } from '../../lib/sound'
import { Cutout } from '../Media'
import { Poster } from '../Poster'
import { Ring } from '../Ring'
import { A } from '../Transition'

const cast = ['division-jersey', 'red-league-polo', 'league-tracksuit-jacket', 'green-league-polo', 'red-emberline-romper', 'eagle-stripe-jersey', 'pink-league-polo-dress', 'core-logo-tee', 'chopper-belt'].map(
  (s) => products.find((p) => p.slug === s)!,
)
const N = cast.length
const wrap = (d: number) => ((((d + N / 2) % N) + N) % N) - N / 2

/** Pieces wait in the dark as silhouettes. Drag to bring the next one into the light. */
export function Turn() {
  const root = useRef<HTMLElement>(null)
  const pos = useRef({ v: 0, fan: 1 })
  const paint = useRef<() => void>(() => {})
  const [now, setNow] = useState(0)
  const { currency } = usePrefs()
  const p = cast[now]

  const to = useCallback((target: number, dur = 0.95) => {
    pluck(0.4)
    gsap.to(pos.current, { v: target, duration: getPrefs().still ? 0 : dur, ease: 'power3.out', overwrite: true, onUpdate: () => paint.current() })
    if (getPrefs().still) paint.current()
  }, [])
  const step = (d: number) => {
    swish(1, d)
    to(Math.round(pos.current.v) + d)
  }

  useEffect(() => {
    const el = root.current!
    const ring = el.querySelector<HTMLElement>('.turn-ring')!
    const items = Array.from(el.querySelectorAll<HTMLElement>('.turn-item'))
    let shown = 0
    paint.current = () => {
      const w = ring.clientWidth
      const fan = pos.current.fan
      const gap = Math.max(w * 0.27, 190) * fan
      items.forEach((it, i) => {
        const d = wrap(i - pos.current.v)
        const a = Math.abs(d)
        const off = a > 2.6
        it.style.visibility = off ? 'hidden' : 'visible'
        if (off) return
        const spin = Math.max(-1, Math.min(1, d))
        it.style.transform = `translate(-50%,-50%) translate3d(${d * gap * (1 - 0.07 * a)}px,${a * 1.2}%,${-a * 260}px) rotateY(${spin * -52 * fan}deg) scale(${0.72 + 0.28 * fan})`
        it.style.setProperty('--on', String(Math.max(0, 1 - a * 1.25)))
        it.style.zIndex = String(10 - Math.round(a * 2))
      })
      const k = ((Math.round(pos.current.v) % N) + N) % N
      if (k !== shown) {
        shown = k
        setNow(k)
      }
    }
    paint.current()
    // They hang together in the dark and fan out as you arrive.
    const state = pos.current
    let st: ScrollTrigger | undefined
    if (!getPrefs().still) {
      state.fan = 0.12
      st = ScrollTrigger.create({
        trigger: el,
        start: 'top 75%',
        end: 'top top',
        onUpdate: (t) => {
          state.fan = 0.12 + 0.88 * (1 - (1 - t.progress) ** 2)
          paint.current()
        },
      })
      state.fan = 0.12 + 0.88 * (1 - (1 - st.progress) ** 2)
      paint.current()
    }
    const ro = new ResizeObserver(() => paint.current())
    ro.observe(ring)

    let from: { x: number; y: number; v: number; t: number } | null = null
    let moved = false
    let vel = 0
    let lastX = 0
    const down = (e: PointerEvent) => {
      if (e.button) return
      from = { x: e.clientX, y: e.clientY, v: pos.current.v, t: performance.now() }
      lastX = e.clientX
      moved = false
      vel = 0
    }
    const move = (e: PointerEvent) => {
      if (!from) return
      const dx = e.clientX - from.x
      if (!moved && Math.abs(dx) > 6) {
        moved = true
        gsap.killTweensOf(pos.current)
        swish(0.7, Math.sign(dx))
        ring.classList.add('dragging')
      }
      if (!moved) return
      vel = vel * 0.6 + (e.clientX - lastX) * 0.4
      lastX = e.clientX
      pos.current.v = from.v - dx / Math.max(ring.clientWidth * 0.27, 190)
      paint.current()
    }
    const up = () => {
      if (!from) return
      from = null
      ring.classList.remove('dragging')
      if (moved) to(Math.round(pos.current.v - vel * 0.045))
    }
    const click = (e: MouseEvent) => {
      const it = (e.target as Element).closest<HTMLElement>('.turn-item')
      if (moved) {
        e.preventDefault()
        e.stopPropagation()
        moved = false
      } else if (it) {
        const d = wrap(items.indexOf(it) - pos.current.v)
        if (Math.abs(d) > 0.4) {
          e.preventDefault()
          e.stopPropagation()
          to(pos.current.v + d)
        }
      }
    }
    ring.addEventListener('pointerdown', down)
    addEventListener('pointermove', move)
    addEventListener('pointerup', up)
    addEventListener('pointercancel', up)
    ring.addEventListener('click', click, true)
    return () => {
      st?.kill()
      ro.disconnect()
      ring.removeEventListener('pointerdown', down)
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', up)
      ring.removeEventListener('click', click, true)
    }
  }, [to])

  return (
    <section className="turn" data-chapter="Pieces" ref={root} data-light={attr(lightFor(p))} data-power="1.35" aria-labelledby="turn-h">
      <h2 id="turn-h" className="sr">
        Selected pieces
      </h2>
      <Poster key={p.slug} text={p.name} className="turn-word" tall={0.58} />
      <div className="turn-ring" data-tag="Drag">
        <ul>
          {cast.map((c, i) => (
            <li key={c.slug} className="turn-item">
              <A to={`/shop/${c.slug}`} aria-label={`${c.name}, ${price(c, currency)}, ${stockLabel[c.stock]}`} onFocus={() => to(pos.current.v + wrap(i - pos.current.v), 0.5)} draggable={false}>
                <Cutout id={c.images[0]} width={820} alt="" />
              </A>
            </li>
          ))}
        </ul>
      </div>
      <div className="turn-foot">
        <p key={p.slug} aria-live="polite">
          <A to={`/shop/${p.slug}`}>{p.name}</A>
          <span>
            {price(p, currency)}
            {p.stock !== 'available' && `, ${stockLabel[p.stock].toLowerCase()}`}
          </span>
        </p>
        <Ring way="prev" onClick={() => step(-1)} aria-label="Previous piece" />
        <Ring way="next" onClick={() => step(1)} aria-label="Next piece" />
      </div>
    </section>
  )
}
