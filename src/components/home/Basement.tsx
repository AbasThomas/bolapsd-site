import { useRef } from 'react'
import { gsap, useGSAP } from '../../lib/gsap'
import { finePointer, usePrefs } from '../../lib/prefs'
import { dropFile, type AssetId } from '../../data/assets'
import { films } from '../../data/story'
import { beat, party } from '../../lib/sound'
import { Film } from '../Film'
import { Img } from '../Media'
import { Poster } from '../Poster'
import { A } from '../Transition'

const line = 'One night a year in Lagos, and never twice.'
const tickets: { id: AssetId; when: string; where: string }[] = [
  { id: 'poster2026', when: '18 July 2026', where: 'Landmark Club House, 8pm' },
  { id: 'poster2025', when: 'July 2025', where: 'Landmark, Lagos' },
]

/** Lift doors with the name across them. They part, the bass stops being muffled, and you are in the room. */
export function Basement() {
  const root = useRef<HTMLElement>(null)
  const loop = dropFile('basement')
  const { still } = usePrefs()
  useGSAP(
    () => {
      const el = root.current!
      const s = { open: 0, loud: 0 }
      let seen = false
      const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.base-lift', start: 'top top', end: 'bottom bottom', scrub: still ? true : 0.4 } })
      tl.to(s, { open: 1, duration: 1.3, ease: 'power2.inOut' }, 0.2)
        .to('.base-door.is-left', { xPercent: -52, duration: 1.3, ease: 'power2.inOut' }, 0.2)
        .to('.base-door.is-right', { xPercent: 52, duration: 1.3, ease: 'power2.inOut' }, 0.2)
        .fromTo('.base-room', { scale: 1.32 }, { scale: 1, duration: 2 }, 0.2)
        .fromTo('.base-crowd', { autoAlpha: 0, scale: 1.4 }, { autoAlpha: 1, scale: 1.12, duration: 0.7 }, 1.95)
        .to('.base-crowd', { scale: 1, duration: 1.4 }, 2.65)
        .fromTo('.base-line span:not(.sr)', { autoAlpha: 0, yPercent: 60 }, { autoAlpha: 1, yPercent: 0, stagger: 0.07, duration: 0.3, ease: 'power2.out' }, 2.35)
        .to({}, { duration: 0.5 })
      // Quiet before you arrive and again once you leave, so the film has the room to itself.
      gsap.fromTo(s, { loud: 0 }, { loud: 1, ease: 'none', immediateRender: false, scrollTrigger: { trigger: '.base-lift', start: 'top 60%', end: 'top top', scrub: true } })
      gsap.fromTo(s, { loud: 1 }, { loud: 0, ease: 'none', immediateRender: false, scrollTrigger: { trigger: '.base-after', start: 'top 95%', end: 'top 35%', scrub: true } })

      const tick = () => {
        if (!seen) return
        party(s.loud, s.open)
        if (still) return
        const b = beat()
        el.style.setProperty('--b', ((1 - b) ** 2.4 * s.open).toFixed(3))
      }
      gsap.ticker.add(tick)
      const io = new IntersectionObserver(([e]) => {
        seen = e.isIntersecting
        if (!seen) party(0, 0)
      })
      io.observe(el)
      const tilt = (e: PointerEvent) => {
        const t = (e.target as Element).closest?.<HTMLElement>('.ticket')
        if (!t) return
        const r = t.getBoundingClientRect()
        t.style.setProperty('--rx', String(((e.clientY - r.top) / r.height - 0.5) * -14))
        t.style.setProperty('--ry', String(((e.clientX - r.left) / r.width - 0.5) * 18))
        t.style.setProperty('--gx', ((e.clientX - r.left) / r.width) * 100 + '%')
      }
      if (finePointer() && !still) el.addEventListener('pointermove', tilt)
      if (!still)
        gsap.from('.base-after > *', { y: 90, autoAlpha: 0, stagger: 0.12, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.base-after', start: 'top 72%' } })
      return () => {
        gsap.ticker.remove(tick)
        io.disconnect()
        party(0, 0)
        el.removeEventListener('pointermove', tilt)
      }
    },
    { scope: root, dependencies: [still], revertOnUpdate: true },
  )
  return (
    <section className="base" data-chapter="Basement" ref={root} data-light="0.7 0.03 0.06" aria-labelledby="base-h">
      <h2 id="base-h" className="sr">
        Basement
      </h2>
      <div className="base-lift">
        <div className="base-pin">
          <div className="base-room">
            {loop ? <video src={loop} muted loop playsInline autoPlay aria-hidden="true" /> : <Img id="basementStage" />}
            <Img id="crowd" className="base-crowd" />
            <div className="base-beams" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </div>
          </div>
          <p className="base-line">
            <span className="sr">{line}</span>
            {line.split(' ').map((w, i) => (
              <span key={i} aria-hidden="true">
                {w}{' '}
              </span>
            ))}
          </p>
          <div className="base-door is-left" aria-hidden="true">
            <Poster text="Basement" />
          </div>
          <div className="base-door is-right" aria-hidden="true">
            <Poster text="Basement" />
          </div>
        </div>
      </div>
      <div className="base-after">
        <Film film={films[0]} />
        <div className="tickets">
          {tickets.map((t) => (
            <figure key={t.id} className="ticket">
              <span>
                <Img id={t.id} sizes="(min-width: 900px) 20vw, 44vw" max={1000} />
              </span>
              <figcaption>
                <b>{t.when}</b>
                {t.where}
              </figcaption>
            </figure>
          ))}
        </div>
        <A to="/forever" className="btn btn-full">
          The story so far
        </A>
      </div>
    </section>
  )
}
