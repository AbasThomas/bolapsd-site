import { useRef, useState } from 'react'
import { gsap, useGSAP } from '../lib/gsap'
import { getPrefs, usePrefs } from '../lib/prefs'
import { swish } from '../lib/sound'
import { attr, backOf, lightFor } from '../lib/light'
import type { Product } from '../data/products'
import { Cutout } from './Media'

type Stop = { label: string; text: string; x: number; y: number; z: number; back?: boolean }

/* Where a published detail sits on the garment, by the words BOLAPSD used for it. */
const spots: [RegExp, number, number, number][] = [
  [/crest|badge/i, 0.39, 0.38, 2.7],
  [/logo on (the )?front|3D|silicone/i, 0.5, 0.36, 2.4],
  [/embroider/i, 0.53, 0.5, 2.1],
  [/rhinestone/i, 0.5, 0.36, 2.3],
  [/shoulder|silhouette/i, 0.5, 0.26, 1.7],
  [/side|mesh/i, 0.33, 0.6, 2.3],
  [/sublimation|print/i, 0.55, 0.55, 2],
  [/cotton|fabric|spandex|stretch/i, 0.62, 0.7, 2.6],
  [/label/i, 0.5, 0.22, 2.8],
]
const loose: [number, number, number][] = [
  [0.4, 0.42, 1.9],
  [0.62, 0.56, 2.1],
  [0.48, 0.7, 1.8],
]

/** Only facts BOLAPSD published. A piece with little on record gets a short tour. */
function stops(p: Product): Stop[] {
  const small = p.category === 'accessories'
  const out: Stop[] = [{ label: 'Colour', text: p.colour, x: 0.5, y: small ? 0.5 : 0.42, z: small ? 1.25 : 1.35 }]
  p.details?.forEach((d, i) => {
    const hit = spots.find(([re]) => re.test(d))
    const [x, y, z] = small ? [0.5 + (i % 2 ? 0.08 : -0.08), 0.52, 1.6 + (i % 3) * 0.25] : hit ? [hit[1], hit[2], hit[3]] : loose[i % loose.length]
    out.push({ label: i ? '' : 'Details', text: d, x, y, z, back: /on the back/i.test(d) && !!backOf(p) })
  })
  if (p.fit) out.push({ label: 'Fit', text: p.fit, x: 0.5, y: 0.5, z: 1.05 })
  if (backOf(p)) out.push({ label: 'Back', text: 'And from behind', x: 0.5, y: 0.46, z: 1.15, back: true })
  return out
}

/** The camera goes round the garment, one fact at a time. */
export function Tour({ p }: { p: Product }) {
  const root = useRef<HTMLElement>(null)
  const list = stops(p)
  const back = backOf(p)
  const [at, setAt] = useState(0)
  const { still } = usePrefs()
  useGSAP(
    () => {
      const el = root.current!
      const pin = el.querySelector<HTMLElement>('.tour-pin')!
      const body = el.querySelector<HTMLElement>('.tour-body')!
      const c = { x: list[0].x, y: list[0].y, z: list[0].z * 0.8, turn: 0 }
      const put = () => {
        const w = pin.clientWidth
        const h = pin.clientHeight
        const wide = w > h
        const size = Math.min(h * 0.82, w * (wide ? 0.6 : 1.02)) * c.z
        // The words keep the left on a wide screen and the floor on a tall one.
        const cx = wide ? w * 0.64 : w * 0.5
        const cy = wide ? h * 0.5 : h * 0.4
        const mirror = Math.cos((c.turn * Math.PI) / 180) < 0 ? 1 - c.x : c.x
        body.style.width = size + 'px'
        body.style.transform = `translate3d(${cx - mirror * size}px,${cy - c.y * size * 1.25}px,0) rotateY(${c.turn}deg)`
      }
      put()
      const ro = new ResizeObserver(put)
      ro.observe(pin)
      let cur = 0
      const tl = gsap.timeline({
        defaults: { ease: 'power2.inOut', duration: 0.7 },
        scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: still ? true : 0.6 },
        onUpdate: () => {
          put()
          const k = Math.min(list.length - 1, Math.max(0, Math.floor(tl.time() - 0.05)))
          if (k !== cur) {
            swish(0.9, k > cur ? 1 : -1)
            setAt((cur = k))
          }
        },
      })
      tl.to(c, { z: list[0].z, duration: 0.9, ease: 'power1.out' }, 0)
      list.slice(1).forEach((s, i) => tl.to(c, { x: s.x, y: s.y, z: s.z, turn: s.back ? 180 : 0 }, i + 0.75))
      tl.to({}, { duration: list.length + 0.15 - tl.duration() })
      if (!getPrefs().still) gsap.fromTo(body, { opacity: 0 }, { opacity: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 80%', end: 'top 10%', scrub: true } })
      return () => ro.disconnect()
    },
    { scope: root, dependencies: [still, p.slug], revertOnUpdate: true },
  )
  const s = list[at]
  return (
    <section className="tour" ref={root} data-light={attr(lightFor(p))} data-power="1.35" style={{ height: `${100 + list.length * 70}svh` }} aria-label="About this piece">
      <div className="tour-pin">
        <div className="tour-body" aria-hidden="true">
          <Cutout id={p.images[0]} width={innerWidth < 900 ? 1100 : 1700} className="is-front" alt="" />
          {back && <Cutout id={back} width={innerWidth < 900 ? 1000 : 1400} className="is-back" alt="" />}
        </div>
        <div className="tour-shade" />
        <div className="tour-text" key={at} aria-hidden="true">
          {s.label && <span>{s.label}</span>}
          <p data-long={s.text.length > 34}>
            {s.text.split(' ').map((w, i) => (
              <i key={i} style={{ '--i': i } as React.CSSProperties}>
                {w}{' '}
              </i>
            ))}
          </p>
        </div>
        {list.length > 1 && (
          <div className="tour-marks" aria-hidden="true">
            {list.map((_, i) => (
              <b key={i} data-on={i <= at} />
            ))}
          </div>
        )}
        <dl className="sr">
          {list.map((x, i) => (
            <div key={i}>
              <dt>{x.label || 'Detail'}</dt>
              <dd>{x.text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
