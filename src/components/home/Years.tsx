import { useRef, useState } from 'react'
import { gsap, useGSAP } from '../../lib/gsap'
import { finePointer, usePrefs } from '../../lib/prefs'
import { lamp as click, metal, through } from '../../lib/sound'
import { LAMP, setLight, type RGB } from '../../lib/light'
import { Emblem } from '../../lib/emblem'
import type { AssetId } from '../../data/assets'
import { Cutout, Img } from '../Media'
import { A } from '../Transition'

type Thing = { z: number; x: number; y: number; w: number; r?: number } & ({ year: string } | { id: AssetId; cut?: boolean })
/* x and y are parts of the screen from its centre; w is width in vmin; z is distance. Dates as sourced in story.ts. */
const things: Thing[] = [
  { year: '2023', z: 1900, x: 0, y: -0.02, w: 0 },
  { id: 'redF', cut: true, z: 2600, x: 0.26, y: 0.04, w: 74, r: -14 },
  { year: '2024', z: 3500, x: 0, y: -0.02, w: 0 },
  { id: 'poster2024', z: 4100, x: -0.3, y: 0.02, w: 52, r: 18 },
  { id: 'boxes', z: 4800, x: 0.3, y: -0.05, w: 56, r: -16 },
  { year: '2025', z: 5600, x: 0, y: -0.02, w: 0 },
  { id: 'poster2025', z: 6300, x: 0.31, y: 0.05, w: 54, r: -18 },
  { id: 'basementStage', z: 7100, x: -0.29, y: -0.04, w: 62, r: 15 },
  { year: '2026', z: 8200, x: 0, y: -0.02, w: 0 },
  { id: 'pinkF', cut: true, z: 8900, x: -0.27, y: 0.03, w: 78, r: 14 },
  { id: 'poster2026', z: 9700, x: 0.3, y: 0.03, w: 54, r: -16 },
  { id: 'summer2', z: 10500, x: -0.29, y: -0.02, w: 60, r: 16 },
  { id: 'summer0', z: 11300, x: 0.28, y: 0.02, w: 62, r: -14 },
]
/* The room changes lamp as each year goes by. */
const lamps: Record<number, RGB> = { 0: LAMP.red, 2: LAMP.orange, 5: LAMP.red, 8: LAMP.rose }
const END = 11700
const GATE = 0.3

/** Spin the emblem, then fly through it. The label's years are on the other side. */
export function Years() {
  const root = useRef<HTMLElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const [flat, setFlat] = useState(false)
  const { still } = usePrefs()

  useGSAP(
    () => {
      const el = root.current!
      const items = gsap.utils.toArray<HTMLElement>('.year-thing', el)
      const world = el.querySelector<HTMLElement>('.year-world')!
      const s = { p: 0, spin: -0.5, vel: 0, tilt: 0.1, px: 0, py: 0 }
      let em: Emblem | null = null
      let live = true
      let year = 0
      let lamp = LAMP.red
      let seen = false
      let past = false
      let held: { x: number; y: number } | null = null

      const place = () => {
        const cam = gsap.utils.clamp(0, 1, (s.p - GATE * 0.8) / (1 - GATE * 0.8)) * END
        const y = things.reduce((n, t, i) => ('year' in t && cam > t.z - 900 ? i : n), 0)
        if (y !== year) {
          year = y
          lamp = lamps[y] ?? LAMP.red
          if (seen) {
            setLight(lamp)
            click(lamp)
          }
        }
        items.forEach((it, i) => {
          const d = things[i].z - cam
          const on = d > -700 && d < 3600
          it.style.visibility = on ? 'visible' : 'hidden'
          if (!on) return
          // Out of the dark, past your shoulder.
          const far = gsap.utils.clamp(0, 1, (3600 - d) / 1700)
          const close = gsap.utils.clamp(0, 1, (d + 700) / 420)
          it.style.opacity = String(far * far * close)
          it.style.transform = `translate(-50%,-50%) translate3d(${things[i].x * innerWidth}px,${things[i].y * innerHeight}px,${-d}px) rotateY(${things[i].r ?? 0}deg)`
        })
        world.style.transform = `rotateY(${s.px * 5}deg) rotateX(${s.py * -3.5}deg)`
      }
      const tick = (_: number, dt: number) => {
        if (!seen) return
        const gate = gsap.utils.clamp(0, 1, s.p / GATE)
        const t = gsap.utils.clamp(0, 1, (gate - 0.42) / 0.58)
        const k = t * t * (3 - 2 * t)
        if (em) {
          if (!held) {
            s.spin += (s.vel + 0.0045 * (still ? 0 : 1)) * Math.min(2, dt / 16.7) * (1 - k)
            s.vel *= 0.95
          }
          // Coming up to the gate it turns to face you, so the way through is open.
          const face = Math.round(s.spin / (Math.PI * 2)) * Math.PI * 2
          em.s.ry = s.spin + (face - s.spin) * k + s.px * 0.18 * (1 - k)
          em.s.rx = (s.tilt + s.py * 0.16) * (1 - k)
          em.s.cam = 3.5 - k * 3.85
          // The widest gap in the logo, between the ring and the wing.
          em.s.x = -0.58 * k
          em.s.y = 0.1 * k
          em.lamp = lamp
          em.s.sweep = Math.sin(performance.now() / 2600) * 0.7
          const gone = em.s.cam < -0.2
          cv.current!.style.visibility = gone ? 'hidden' : 'visible'
          if (!gone) em.draw()
        }
        if (gate > 0.7 !== past) {
          past = gate > 0.7
          through()
        }
        const seenWorld = gsap.utils.clamp(0, 1, (gate - 0.72) / 0.28)
        world.style.opacity = String(seenWorld)
        world.style.display = seenWorld ? '' : 'none'
        place()
      }

      Emblem.create(cv.current!, () => live)
        .then((e) => {
          if (e && live) em = e
          else e?.destroy()
        })
        .catch(() => live && setFlat(true))

      const io = new IntersectionObserver(([e]) => (seen = e.isIntersecting))
      io.observe(el)
      gsap.to(s, { p: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: still ? true : 0.7 } })
      gsap.to('.year-say', { autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: el, start: '2% top', end: '9% top', scrub: true } })
      gsap.ticker.add(tick)

      const look = (e: PointerEvent) => {
        if (held) {
          const dx = e.clientX - held.x
          s.vel = dx * 0.0016
          s.spin += dx * 0.0085
          s.tilt = gsap.utils.clamp(-0.7, 0.7, s.tilt + (e.clientY - held.y) * 0.004)
          held = { x: e.clientX, y: e.clientY }
        } else if (seen && finePointer()) gsap.to(s, { px: (e.clientX / innerWidth) * 2 - 1, py: (e.clientY / innerHeight) * 2 - 1, duration: 1.1, ease: 'power2.out', overwrite: 'auto' })
      }
      const down = (e: PointerEvent) => {
        if (s.p >= GATE * 0.5) return
        held = { x: e.clientX, y: e.clientY }
        metal(0.8)
      }
      const up = () => (held = null)
      const pad = el.querySelector<HTMLElement>('.year-pin')!
      pad.addEventListener('pointerdown', down)
      addEventListener('pointermove', look, { passive: true })
      addEventListener('pointerup', up)
      addEventListener('pointercancel', up)
      return () => {
        live = false
        em?.destroy()
        io.disconnect()
        gsap.ticker.remove(tick)
        gsap.killTweensOf(s)
        pad.removeEventListener('pointerdown', down)
        removeEventListener('pointermove', look)
        removeEventListener('pointerup', up)
        removeEventListener('pointercancel', up)
      }
    },
    { scope: root, dependencies: [still], revertOnUpdate: true },
  )

  return (
    <section className="year" ref={root} data-light="0.7 0.03 0.06" data-power="1.2" data-chapter="Emblem" aria-label="The emblem and the years">
      <div className="year-pin">
        <div className="year-world">
          {things.map((t, i) =>
            'year' in t ? (
              <span key={t.year} className="year-thing year-num" aria-hidden="true">
                {t.year}
              </span>
            ) : (
              <div key={i} className="year-thing" style={{ width: t.w + 'vmin' }}>
                <A to="/forever" tabIndex={-1} aria-hidden="true" data-tag="Story">
                  {t.cut ? <Cutout id={t.id} width={900} alt="" /> : <Img id={t.id} sizes="60vmin" max={1400} alt="" />}
                </A>
              </div>
            ),
          )}
        </div>
        <canvas ref={cv} className="year-emblem" role="img" aria-label="BOLAPSD emblem in metal. Drag to turn it." hidden={flat} />
        {flat && <i className="year-flat" />}
        <p className="year-say">Drag to turn it. Scroll to go through.</p>
      </div>
    </section>
  )
}
