import { useRef } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '../../lib/gsap'
import { finePointer, usePrefs } from '../../lib/prefs'
import { lookbooks } from '../../data/lookbooks'
import type { AssetId } from '../../data/assets'
import { LAMP, type RGB } from '../../lib/light'
import { swish } from '../../lib/sound'
import { Img } from '../Media'
import { Poster } from '../Poster'
import { A } from '../Transition'

const doors: { id: string; image: AssetId; at: string; lamp: RGB }[] = [
  { id: 'summer-2026', image: 'summer0', at: '50% 30%', lamp: LAMP.red },
  { id: 'l005', image: 'locker6', at: '70% 45%', lamp: LAMP.orange },
  { id: 'studio', image: 'greenM', at: '50% 24%', lamp: LAMP.green },
  { id: 'l002', image: 'stairs3', at: '64% 30%', lamp: LAMP.rose },
  { id: 'l11', image: 'select2', at: '50% 50%', lamp: LAMP.white },
]
const N = doors.length
const ease = (t: number) => t * t * (3 - 2 * t)
const part = (v: number, a: number, b: number) => gsap.utils.clamp(0, 1, (v - a) / (b - a))

/**
 * Five slits of light, one for each lookbook. They widen into doors, then open one after another.
 * With a mouse, any door opens when you point at it.
 */
export function Reel() {
  const root = useRef<HTMLElement>(null)
  const { still } = usePrefs()
  useGSAP(
    () => {
      const el = root.current!
      const pin = el.querySelector<HTMLElement>('.doors-pin')!
      const items = gsap.utils.toArray<HTMLElement>('.door', el)
      const word = el.querySelector<HTMLElement>('.doors-word')!
      const s = { p: 0, over: -1, seen: false, cur: -1 }
      const open = items.map(() => 0)

      const paint = () => {
        const tall = innerWidth < innerHeight
        const [W, H] = [pin.clientWidth, pin.clientHeight]
        // On a phone the last strip runs on under the bar at the bottom.
        const under = tall ? parseFloat(getComputedStyle(pin).paddingBottom) || 0 : 0
        const T = tall ? H - under : W
        const slim = tall ? 0.088 : 0.066
        // Slits, then equal doors, then one door at a time.
        const wide = ease(part(s.p, 0.02, 0.17))
        const focus = ease(part(s.p, 0.17, 0.28))
        const q = part(s.p, 0.3, 0.94) * (N - 1)
        const near = Math.floor(q) + ease(part(q % 1, 0.3, 0.7))
        let from = 0
        let best = 0
        items.forEach((_, i) => {
          const want = s.over >= 0 ? (s.over === i ? 1 : 0) : Math.max(0, 1 - Math.abs(i - near))
          open[i] += (want - open[i]) * (still ? 1 : s.over >= 0 ? 0.14 : 0.3)
          if (open[i] > open[best]) best = i
        })
        const sum = open.reduce((a, b) => a + b, 0) || 1
        items.forEach((it, i) => {
          const o = (open[i] / sum) * focus
          const cell = 1 / N + (slim + (open[i] / sum) * (1 - N * slim) - 1 / N) * focus
          const size = cell * T * (0.018 + 0.982 * wide)
          const at = from * T + (cell * T - size) / 2
          from += cell
          it.style.transform = tall ? `translate3d(0,${at}px,0)` : `translate3d(${at}px,0,0)`
          it.style[tall ? 'height' : 'width'] = Math.ceil(size) + 1 + (i === N - 1 ? under * wide : 0) + 'px'
          it.style[tall ? 'width' : 'height'] = '100%'
          it.style.setProperty('--o', o.toFixed(3))
          it.style.setProperty('--w', wide.toFixed(3))
          it.style.setProperty('--f', focus.toFixed(3))
          it.style.zIndex = String(Math.round(o * 5))
        })
        pin.style.setProperty('--full', T * (1 - (N - 1) * slim) + 'px')
        const gone = part(s.p, 0.03, 0.15)
        word.style.opacity = String(1 - gone)
        word.style.transform = `scale(${1 + gone * 0.5})`
        if (focus > 0.5 && best !== s.cur) {
          if (s.cur >= 0) swish(0.9, best > s.cur ? 1 : -1)
          s.cur = best
          items.forEach((it, i) => (it.dataset.open = String(i === best)))
          // The room reads its lamp from here, so the next scene can change it back.
          el.dataset.light = doors[best].lamp.join(' ')
        }
      }
      const st = ScrollTrigger.create({
        trigger: el,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (t) => {
          s.p = t.progress
        },
      })
      s.p = st.progress
      paint()
      const tick = () => {
        if (s.seen) paint()
      }
      gsap.ticker.add(tick)
      const io = new IntersectionObserver(([e]) => {
        s.seen = e.isIntersecting
        if (!s.seen) s.over = -1
      })
      io.observe(pin)
      const ro = new ResizeObserver(paint)
      ro.observe(pin)
      const enter = (e: PointerEvent) => {
        const i = items.indexOf((e.target as Element).closest<HTMLElement>('.door')!)
        if (i >= 0 && s.p > 0.2) s.over = i
      }
      const focusIn = (e: FocusEvent) => {
        const i = items.indexOf((e.target as Element).closest<HTMLElement>('.door')!)
        if (i >= 0 && (e.target as Element).matches(':focus-visible')) s.over = i
      }
      const leave = () => (s.over = -1)
      if (finePointer()) {
        pin.addEventListener('pointermove', enter)
        pin.addEventListener('pointerleave', leave)
      }
      addEventListener('wheel', leave, { passive: true })
      pin.addEventListener('focusin', focusIn)
      pin.addEventListener('focusout', leave)
      return () => {
        gsap.ticker.remove(tick)
        io.disconnect()
        ro.disconnect()
        pin.removeEventListener('pointermove', enter)
        pin.removeEventListener('pointerleave', leave)
        removeEventListener('wheel', leave)
        pin.removeEventListener('focusin', focusIn)
        pin.removeEventListener('focusout', leave)
      }
    },
    { scope: root, dependencies: [still], revertOnUpdate: true },
  )
  return (
    <section className="doors" data-chapter="Lookbook" ref={root} data-light="0.7 0.03 0.06" aria-labelledby="doors-h">
      <h2 id="doors-h" className="sr">
        Lookbook
      </h2>
      <div className="doors-pin">
        {doors.map((d) => {
          const b = lookbooks.find((x) => x.id === d.id)!
          return (
            <A key={d.id} to={`/lookbook#${d.id}`} className="door" data-tag="Open" style={{ '--c': d.lamp.map((v) => Math.round(Math.min(1, v * 1.35) * 255)).join(' ') } as React.CSSProperties}>
              <span className="door-pic">
                <Img id={d.image} style={{ objectPosition: d.at }} alt="" />
              </span>
              <span className="door-side" aria-hidden="true">
                {b.title}
              </span>
              <span className="door-text" style={{ '--n': b.title.length } as React.CSSProperties}>
                <b>{b.title}</b>
                <span>{b.note}</span>
              </span>
            </A>
          )
        })}
        <Poster text="Lookbook" className="doors-word" />
      </div>
    </section>
  )
}
