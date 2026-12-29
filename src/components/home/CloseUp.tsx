import { useRef, useState } from 'react'
import { gsap, useGSAP } from '../../lib/gsap'
import { finePointer, usePrefs } from '../../lib/prefs'
import { Sew } from '../../lib/sew'
import { machine, stitch } from '../../lib/sound'
import { Cutout } from '../Media'
import { A } from '../Transition'

const lines = ['', 'A rider, borrowed from the classics. Bola never hid that.', 'A crest and a crown of his own.', 'And one line across the chest.', '']

/**
 * It opens on bare cloth. Scrolling runs the machine: the rider, the crest and the line are sewn in,
 * stitch by stitch, out of the real photograph. The pointer is the torch.
 */
export function CloseUp() {
  const root = useRef<HTMLElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const [line, setLine] = useState(0)
  const [flat, setFlat] = useState(false)
  const { still } = usePrefs()

  useGSAP(
    () => {
      const el = root.current!
      const pin = el.querySelector<HTMLElement>('.sew-pin')!
      const arm = el.querySelector<SVGGElement>('.sew-needle')!
      const thread = el.querySelector<SVGPathElement>('.sew-thread')!
      const glow = el.querySelector<HTMLElement>('.sew-glow')!
      const cam = el.querySelector<HTMLElement>('.sew-flat')
      let live = true
      let seen = false
      let sew: Sew | null = null
      // The camera is animated from the start; the picture catches up when it has loaded.
      const s = { x: 0.52, y: 0.36, z: 1.12, flood: 0.16, lit: 0, a: 0, b: 0, c: 0 }
      const torch = { x: 0.5, y: 0.4 }
      const hand = { x: 0.5, y: 0.4, on: 0 }
      const pose = { x: innerWidth / 2, y: -200, show: 0 }
      let last = 0
      let phase = 0
      let speed = 0

      let cur = 0
      const tl = gsap.timeline({
        defaults: { ease: 'power2.inOut' },
        scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: still ? true : 0.5 },
        onUpdate: () => {
          const t = tl.time()
          const k = t < 1.1 ? 0 : t < 3 ? 1 : t < 5 ? 2 : t < 7.6 ? 3 : 4
          if (k !== cur) setLine((cur = k))
        },
      })
      const portrait = innerWidth < innerHeight
      const z = portrait ? 1.5 : 1
      tl.fromTo('.sew-title', { scale: 1, autoAlpha: 1 }, { scale: 1.9, autoAlpha: 0, duration: 0.6, ease: 'power2.in' }, 0.4)
        .to(s, { x: 0.86, y: 0.325, z: 2.1 * z, flood: 0.05, duration: 1 }, 0.5)
        .to(s, { a: 1, duration: 1.5, ease: 'none' }, 1.25)
        .to(s, { x: 0.36, y: 0.495, z: 1.95 * z, duration: 0.9 }, 2.75)
        .to(s, { b: 1, duration: 1.5, ease: 'none' }, 3.45)
        .to(s, { x: 0.36, y: 0.66, z: 1.6 * z, duration: 0.8 }, 4.95)
        .to(s, { c: 1, duration: 2, ease: 'none' }, 5.6)
        .to(s, { x: 0.86, duration: 1.9, ease: 'none' }, 5.7)
        .to(s, { x: 0.5, y: portrait ? 0.55 : 0.6, z: portrait ? 1 : 1.04, flood: 1, duration: 1.1 }, 7.65)
        .fromTo('.sew-end > *', { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, stagger: 0.12, duration: 0.5, ease: 'power2.out' }, 8.35)
        .to({}, { duration: 0.8 })
      // The cloth comes up out of the dark as the scene arrives.
      gsap.fromTo(s, { lit: 0 }, { lit: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 85%', end: 'top top', scrub: true } })
      if (!still) gsap.fromTo('.sew-title span', { yPercent: 110 }, { yPercent: 0, stagger: 0.07, duration: 1.1, scrollTrigger: { trigger: el, start: 'top 45%', toggleActions: 'play none none reverse' } })

      const tick = (_: number, dt: number) => {
        if (!seen) return
        const total = s.a + s.b + s.c
        const v = Math.min(1, (Math.abs(total - last) / Math.max(8, dt)) * 1500)
        last = total
        speed += (v - speed) * 0.2
        if (!still) machine(speed)
        const at = sew?.needle
        const busy = !!at && speed > 0.015
        phase += busy ? (0.1 + speed * 0.32) * Math.min(3, dt / 16.7) : 0
        if (busy && phase >= 1) {
          phase %= 1
          stitch(0.5 + speed * 0.5)
        }
        // The lamp follows the needle until a hand takes it.
        const aim = at ? { x: at.x / innerWidth, y: at.y / innerHeight } : { x: 0.5, y: 0.42 }
        hand.on *= 0.985
        torch.x += (aim.x + (hand.x - aim.x) * hand.on - torch.x) * 0.12
        torch.y += (aim.y + (hand.y - aim.y) * hand.on - torch.y) * 0.12
        if (sew) {
          sew.time += Math.min(50, dt) / 1000
          Object.assign(sew.s, s, { tx: torch.x, ty: torch.y })
          if (still) Object.assign(sew.s, { a: 1, b: 1, c: 1 })
          sew.draw()
        } else if (cam) {
          const w = pin.clientWidth
          const h = pin.clientHeight
          const size = Math.max(w, h * 0.72) * s.z
          cam.style.width = size + 'px'
          cam.style.transform = `translate3d(${gsap.utils.clamp(w - size, 0, w / 2 - s.x * size)}px,${gsap.utils.clamp(h - size * 1.5, 0, h / 2 - s.y * size * 1.5)}px,0)`
        }
        // Needle and thread
        pose.show += ((at && !still ? 1 : 0) - pose.show) * 0.12
        if (at) {
          pose.x += (at.x - pose.x) * 0.55
          pose.y += (at.y - pose.y) * 0.55
        }
        const lift = busy ? Math.abs(Math.sin(phase * Math.PI)) * 30 : 24
        const y = pose.y - lift - (1 - pose.show) * innerHeight * 0.8
        arm.style.transform = `translate(${pose.x}px,${y}px)`
        const [ex, ey] = [pose.x + 14, y - 172]
        const slack = 60 - speed * 50
        thread.setAttribute('d', `M${pose.x} ${pose.y}L${pose.x + 1.5} ${y}M${ex} ${ey}C${ex + 30 + slack} ${ey - 40 + slack * 1.6} ${ex + 120} ${ey - 160} ${ex + 210} -40`)
        thread.style.opacity = glow.style.opacity = String(pose.show)
        glow.style.transform = `translate(${pose.x}px,${pose.y}px) scale(${0.7 + speed * 0.7})`
      }
      gsap.ticker.add(tick)

      const io = new IntersectionObserver(([e]) => {
        seen = e.isIntersecting
        if (!seen) machine(0)
      })
      io.observe(el)
      // Start loading well before the scene arrives.
      const near = new IntersectionObserver(
        ([e]) => {
          if (!e.isIntersecting) return
          near.disconnect()
          Sew.create(cv.current!, innerWidth < 900 ? 1300 : 2000, () => live)
            .then((x) => {
              if (x && live) sew = x
              else x?.destroy()
            })
            .catch((e) => {
              if (!live) return
              console.warn('bolapsd: the stitching scene fell back to the photograph.', e)
              setFlat(true)
            })
        },
        { rootMargin: '1600px' },
      )
      near.observe(el)

      const move = (e: PointerEvent) => {
        if (!seen) return
        const r = pin.getBoundingClientRect()
        Object.assign(hand, { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, on: 1 })
      }
      if (finePointer()) addEventListener('pointermove', move, { passive: true })
      return () => {
        live = false
        machine(0)
        sew?.destroy()
        io.disconnect()
        near.disconnect()
        gsap.ticker.remove(tick)
        removeEventListener('pointermove', move)
      }
    },
    { scope: root, dependencies: [still, flat], revertOnUpdate: true },
  )

  return (
    <section className="sew" data-chapter="Close up" ref={root} data-light="0.7 0.03 0.06" data-power="0.5" aria-labelledby="sew-h">
      <div className="sew-pin">
        <canvas key={String(still)} ref={cv} className="sew-cloth" role="img" aria-label="Red League Polo, embroidered rider, crest and line" hidden={flat} />
        {flat && (
          <div className="sew-flat">
            <Cutout id="redD" width={innerWidth < 900 ? 1100 : 1700} />
          </div>
        )}
        <div className="sew-shade" />
        <div className="sew-glow" aria-hidden="true" />
        <svg className="sew-kit" aria-hidden="true">
          <defs>
            <linearGradient id="steel">
              <stop offset="0" stopColor="#5c5c60" />
              <stop offset=".35" stopColor="#fff" />
              <stop offset=".6" stopColor="#b9b9bf" />
              <stop offset="1" stopColor="#3c3c40" />
            </linearGradient>
          </defs>
          <path className="sew-thread" />
          <g className="sew-needle">
            <path d="M0 0 9.6-186q.5-11 5-20l9-420h17l-9 420q-1 11-3.500 21L4 0Q2 5 0 0Z" fill="url(#steel)" />
            <path d="m13.200-181 3.200-15q3-3 5 0l-1.600 16q-3.500 4-6.600-1Z" fill="#0b0000" />
          </g>
        </svg>
        <h2 id="sew-h" className="sew-title" aria-label="It started with a polo.">
          {['It started', 'with a polo.'].map((l) => (
            <b key={l} aria-hidden="true">
              <span>{l}</span>
            </b>
          ))}
        </h2>
        <p key={line} className="sew-sub" aria-live="polite">
          {lines[line].split(' ').map((w, i) => (
            <span key={i} style={{ '--i': i } as React.CSSProperties}>
              {w}{' '}
            </span>
          ))}
        </p>
        <div className="sew-end">
          <A to="/shop/red-league-polo" className="btn btn-full">
            See the Red League Polo
          </A>
        </div>
      </div>
    </section>
  )
}
