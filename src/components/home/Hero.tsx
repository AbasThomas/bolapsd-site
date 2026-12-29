import { useCallback, useEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '../../lib/gsap'
import { finePointer, getPrefs, usePrefs } from '../../lib/prefs'
import { Film, type Kit } from '../../lib/film'
import { bySlug } from '../../data/products'
import { price } from '../../lib/cart'
import { pluck } from '../../lib/sound'
import { A } from '../Transition'
import still from '../../media/hero/still.webp'

/* Real League Polo colourways. Each brings its own light. */
const kits: ({ slug: string; word: string } & Kit)[] = [
  { slug: 'red-league-polo', word: 'Red', cloth: [1, 0, 0], light: [0.07, 0.47, 0.05] },
  { slug: 'blue-league-polo', word: 'Blue', cloth: [0.03, 0.14, 0.33], light: [0.85, 0.42, 0.03] },
  { slug: 'green-league-polo', word: 'Green', cloth: [0.01, 0.33, 0.22], light: [0.75, 0.1, 0.2] },
  { slug: 'triple-black-league-polo', word: 'Black', cloth: [0.06, 0.07, 0.055], light: [0.7, 0.03, 0.06] },
]
const N = kits.length
const HOLD = 4.6
const wrap = (v: number) => ((v % N) + N) % N

let played = false

/**
 * One shot. He comes out of the dark, then three more of him step out from behind, one per colour.
 * Drag to turn the line-up. Scrolling moves in on the stitching.
 */
export function Hero() {
  const root = useRef<HTMLElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const film = useRef<Film | null>(null)
  const auto = useRef<gsap.core.Tween | null>(null)
  const [now, setNow] = useState(0)
  const [plain, setPlain] = useState(false)
  const [attempt, setTry] = useState(0)
  const { still: calm, currency } = usePrefs()

  /** Turns the line-up to a place on the ring; whole numbers put a man in front. */
  const turn = useCallback((to: number, dur = 1.5) => {
    const f = film.current
    if (!f) return
    setNow(wrap(Math.round(to)))
    if (getPrefs().still) {
      f.s.turn = to
      f.draw()
      return
    }
    gsap.killTweensOf(f.s, 'turn')
    gsap.to(f.s, { turn: to, duration: dur, ease: 'power3.inOut' })
  }, [])

  const cycle = useCallback(() => {
    auto.current?.kill()
    const el = root.current!
    auto.current = gsap.fromTo(
      el,
      { '--p': 0 },
      { '--p': 1, duration: HOLD, ease: 'none', repeat: -1, onRepeat: () => film.current && turn(Math.round(film.current.s.turn) + 1) },
    )
  }, [turn])
  /** Someone took over: no more turning by itself. */
  const hold = useCallback(() => {
    auto.current?.kill()
    auto.current = null
    root.current?.style.setProperty('--p', '1')
  }, [])
  const pick = (i: number) => {
    hold()
    pluck(0.4)
    const f = film.current
    if (!f) return
    const cur = Math.round(f.s.turn)
    const d = wrap(i - cur)
    turn(cur + (d > N / 2 ? d - N : d))
  }

  useGSAP(
    () => {
      let live = true
      let visible = true
      let tick: ((t: number, dt: number) => void) | null = null
      const el = root.current!
      const pin = el.querySelector<HTMLElement>('.film-pin')!
      const ui = el.querySelectorAll('.film-ui > *')
      setNow(0)

      const st = ScrollTrigger.create({
        trigger: el,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (s) => {
          const f = film.current
          if (!f) return
          const off = getPrefs().still
          f.s.zoom = off ? 0 : gsap.utils.clamp(0, 1, s.progress / 0.82)
          f.s.dark = off ? 0 : gsap.utils.clamp(0, 1, (s.progress - 0.88) / 0.12)
          const out = 1 - gsap.utils.clamp(0, 1, s.progress * 5)
          el.style.setProperty('--ui', String(off ? 1 : out))
          el.classList.toggle('film-moved', out < 0.1)
          if (off) f.draw()
          // Nobody moves while the camera is close.
          if (s.progress > 0.08) auto.current?.pause()
          else auto.current?.resume()
        },
      })
      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting
        if (!visible) auto.current?.pause()
        else if (st.progress < 0.08) auto.current?.resume()
      })
      io.observe(el)

      Film.create(cv.current!, kits, () => live)
        .then((f) => {
          if (!f) return
          if (!live) return f.destroy()
          film.current = f
          const s = f.s
          s.zoom = gsap.utils.clamp(0, 1, st.progress / 0.82)
          if (calm) {
            Object.assign(s, { lit: 1, body: 1, word: 1, spread: 1, zoom: 0 })
            gsap.set(ui, { autoAlpha: 1 })
            f.draw()
            return
          }
          tick = (_, dt) => {
            if (!visible) return
            f.time += Math.min(dt, 50) / 1000
            f.draw()
          }
          gsap.ticker.add(tick)
          const tl = gsap.timeline({ onComplete: () => void ((played = true), cycle()) })
          tl.to(s, { lit: 1, duration: 2, ease: 'power2.inOut' }, 0.1)
            .to(s, { body: 1, duration: 2, ease: 'power2.inOut' }, 0.5)
            .to(s, { word: 1, duration: 1.6, ease: 'power2.out' }, 1.3)
            .to(s, { spread: 1, duration: 2.2, ease: 'power3.inOut' }, 1.5)
            .fromTo(ui, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.12 }, 2.7)
          if (played || st.progress > 0.05) tl.progress(1)
        })
        .catch((e) => {
          if (!live) return
          console.warn('bolapsd: opening shot fell back to the still.', e)
          setPlain(true)
          gsap.set(ui, { autoAlpha: 1 })
        })

      // The browser can drop the context (sleep, driver reset). Take it back and start the shot again.
      const canvas = cv.current!
      const lost = (e: Event) => {
        e.preventDefault()
        canvas.addEventListener('webglcontextrestored', () => setTry((n) => n + 1), { once: true })
      }
      canvas.addEventListener('webglcontextlost', lost)
      const redraw = new ResizeObserver(() => film.current?.draw())
      redraw.observe(canvas)

      // Drag the line-up round.
      let from: { x: number; turn: number } | null = null
      let vel = 0
      let last = 0
      let moved = false
      const down = (e: PointerEvent) => {
        const f = film.current
        if (!f || e.button || st.progress > 0.08 || (e.target as Element).closest('a,button')) return
        from = { x: e.clientX, turn: f.s.turn }
        last = e.clientX
        vel = 0
        moved = false
      }
      const move = (e: PointerEvent) => {
        const f = film.current
        if (!f || !visible) return
        if (from) {
          const d = e.clientX - from.x
          if (!moved && Math.abs(d) > 6) {
            moved = true
            hold()
            gsap.killTweensOf(f.s, 'turn')
            from.turn = f.s.turn
            from.x = e.clientX
          }
          if (!moved) return
          vel = vel * 0.6 + (e.clientX - last) * 0.4
          last = e.clientX
          f.s.turn = from.turn - (e.clientX - from.x) / (innerWidth * (innerWidth < innerHeight ? 0.6 : 0.34))
          if (getPrefs().still) f.draw()
        } else if (finePointer() && !calm) gsap.to(f.s, { lookX: (e.clientX / innerWidth) * 2 - 1, lookY: (e.clientY / innerHeight) * 2 - 1, duration: 1.6, ease: 'power2.out', overwrite: 'auto' })
      }
      const up = () => {
        const f = film.current
        if (from && moved && f) {
          pluck(0.4)
          const k = Math.round(f.s.turn - vel * 0.02)
          setNow(wrap(k))
          if (calm) turn(k)
          else gsap.to(f.s, { turn: k, duration: 0.9, ease: 'power3.out' })
        }
        from = null
      }
      pin.addEventListener('pointerdown', down)
      addEventListener('pointermove', move, { passive: true })
      addEventListener('pointerup', up)
      addEventListener('pointercancel', up)
      return () => {
        live = false
        io.disconnect()
        redraw.disconnect()
        pin.removeEventListener('pointerdown', down)
        removeEventListener('pointermove', move)
        removeEventListener('pointerup', up)
        removeEventListener('pointercancel', up)
        if (tick) gsap.ticker.remove(tick)
        auto.current?.kill()
        canvas.removeEventListener('webglcontextlost', lost)
        if (film.current) gsap.killTweensOf(film.current.s)
        film.current?.destroy()
        film.current = null
      }
    },
    { scope: root, dependencies: [calm, attempt], revertOnUpdate: true },
  )
  useEffect(() => () => void auto.current?.kill(), [])

  const p = bySlug(kits[now].slug)!
  return (
    <section className="film-hero" data-chapter="Opening" ref={root} data-light={kits[now].light.join(' ')}>
      <h1 className="sr">bolapsd. This life I live is forever.</h1>
      <div className="film-pin" data-tag={plain ? undefined : 'Drag'}>
        <canvas key={`${calm}${attempt}`} ref={cv} role="img" aria-label={`Model in the BOLAPSD League Polo, ${kits[now].word.toLowerCase()} in front`} hidden={plain} />
        {plain && <img src={still} alt="Model in the red BOLAPSD League Polo against green light" />}
        <div className="film-ui">
          <div className="film-who" data-tag="">
            <A to={`/shop/${p.slug}`} className="film-name" key={p.slug}>
              <b>{p.name}</b>
              <span>{price(p, currency)}</span>
            </A>
          </div>
          <A to="/shop" className="btn btn-full film-shop" data-tag="">
            Shop
          </A>
          {!plain && (
            <div className="film-kits" role="group" aria-label="Polo colour" data-tag="">
              {kits.map((k, i) => (
                <button key={k.slug} type="button" aria-pressed={i === now} onClick={() => pick(i)} style={{ '--c': k.light.map((v) => Math.round(Math.min(1, v * 1.7) * 255)).join(' ') } as React.CSSProperties}>
                  {k.word}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
