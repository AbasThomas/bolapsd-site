import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { gsap, ScrollTrigger, useGSAP } from '../lib/gsap'
import { finePointer, usePrefs } from '../lib/prefs'
import { lenis } from '../lib/scroll'
import { useSeo } from '../lib/seo'
import { lookbooks, type Lookbook as Book } from '../data/lookbooks'
import { dropSeries, mediaUrl, type AssetId } from '../data/assets'
import { bySlug } from '../data/products'
import { Cutout, Img } from '../components/Media'
import { Poster } from '../components/Poster'
import { Wear } from '../components/Wear'
import { A } from '../components/Transition'
import { LAMP, setLight, type RGB } from '../lib/light'
import { lamp, pluck } from '../lib/sound'
import { Viewer } from '../components/Viewer'

const lamps: Record<string, RGB> = { 'summer-2026': LAMP.red, l005: LAMP.orange, studio: LAMP.green, l002: LAMP.rose, l11: LAMP.white }
/* How each set hangs on the wall: height and drop in svh, distance from the one before in vw. */
const hang: Record<string, [number, number, number][]> = {
  'summer-2026': [[100, 0, 0], [54, 17, -6], [58, -17, 2], [84, 2, 5]],
  l005: [[100, 0, 0], [54, -18, -7], [60, 15, -9]],
  studio: [[100, 0, 0], [58, 16, -5], [56, -17, 2], [82, 0, 5]],
  l002: [[82, -9, 0], [48, 22, -14], [48, -23, -7], [84, 7, -6]],
  l11: [[92, 0, 0], [70, 8, -5]],
}
const worn = [...new Set(lookbooks.flatMap((b) => b.looks.flatMap((l) => l.wearing ?? [])))].map((s) => bySlug(s)!)

/** L11 is nearly black. The pointer is a torch; without one, the light wanders by itself. */
function Dark({ id }: { id: AssetId }) {
  const ref = useRef<HTMLSpanElement>(null)
  return (
    <span
      ref={ref}
      className="dark"
      onPointerMove={(e) => {
        const r = ref.current!.getBoundingClientRect()
        ref.current!.style.setProperty('--tx', ((e.clientX - r.left) / r.width) * 100 + '%')
        ref.current!.style.setProperty('--ty', ((e.clientY - r.top) / r.height) * 100 + '%')
        ref.current!.dataset.held = 'true'
      }}
      onPointerLeave={() => delete ref.current!.dataset.held}
    >
      <Img id={id} sizes="(min-width: 900px) 60vw, 100vw" />
      <Img id={id} sizes="(min-width: 900px) 60vw, 100vw" alt="" className="dark-lit" />
    </span>
  )
}

/**
 * Desktop: you walk along a wall of prints under one lamp. Each print is lit and faces you as it
 * passes the middle. Phones: a full picture opens each set and the rest of it swipes.
 */
export default function Lookbook() {
  const root = useRef<HTMLElement>(null)
  const st = useRef<ScrollTrigger | null>(null)
  const { still } = usePrefs()
  const [open, setOpen] = useState<{ book: Book; at: number } | null>(null)
  const [now, setNow] = useState(0)
  const { key, hash } = useLocation()
  const [walks] = useState(() => matchMedia('(min-width: 900px)').matches)
  useSeo('Lookbooks | bolapsd', 'Summer 2026, L005, L002, L11 and the League studio pictures by BOLAPSD, with every verified piece linked.', mediaUrl('locker6', 1200))

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(min-width: 900px)', () => {
        if (still) return
        const el = root.current!
        const track = el.querySelector<HTMLElement>('.walk')!
        const books = gsap.utils.toArray<HTMLElement>('.book', el)
        const prints = gsap.utils.toArray<HTMLElement>('.print', el)
        const strip = el.querySelector<HTMLElement>('.strip')!
        const dist = () => track.scrollWidth - innerWidth
        el.classList.add('is-walk')
        let spots: number[] = []
        const measure = () => {
          spots = prints.map((p) => p.offsetLeft + p.offsetWidth / 2)
        }
        measure()
        let cur = -1
        let vel = 0
        const paint = () => {
          const x = Number(gsap.getProperty(track, 'x'))
          prints.forEach((p, i) => {
            const d = (spots[i] + x - innerWidth / 2) / innerWidth
            const off = Math.abs(d) > 1.5
            p.style.visibility = off ? 'hidden' : 'visible'
            if (off) return
            p.style.setProperty('--d', d.toFixed(4))
            p.style.setProperty('--far', Math.min(1, Math.abs(d) * 1.5).toFixed(3))
          })
          track.style.setProperty('--pull', vel.toFixed(3))
        }
        const tween = gsap.to(track, {
          x: () => -dist(),
          ease: 'none',
          onUpdate: paint,
          scrollTrigger: {
            trigger: el.querySelector('.walk-pin'),
            pin: true,
            start: 'top top',
            end: () => '+=' + dist() * 0.9,
            scrub: finePointer() ? 0.25 : true,
            invalidateOnRefresh: true,
            onRefresh: () => {
              measure()
              paint()
            },
            onUpdate: (s) => {
              vel = gsap.utils.clamp(-1, 1, s.getVelocity() / 5200)
              const mid = s.progress * dist() + innerWidth * 0.5
              let k = 0
              books.forEach((b, i) => b.offsetLeft <= mid && (k = i))
              strip.style.setProperty('--walk', String(s.progress))
              if (k !== cur) {
                if (cur >= 0) lamp(lamps[lookbooks[k].id])
                cur = k
                setNow(k)
                setLight(lamps[lookbooks[k].id])
              }
            },
          },
        })
        const settle = () => {
          if (Math.abs(vel) < 0.002) return
          vel *= 0.9
          paint()
        }
        gsap.ticker.add(settle)
        paint()
        st.current = tween.scrollTrigger!
        return () => {
          gsap.ticker.remove(settle)
          el.classList.remove('is-walk')
          st.current = null
        }
      })
    },
    { scope: root, dependencies: [still, key], revertOnUpdate: true },
  )

  const jump = (i: number, look = 0, now = false) => {
    const book = root.current!.querySelectorAll<HTMLElement>('.book')[i]
    const s = st.current
    if (s) {
      const total = root.current!.querySelector<HTMLElement>('.walk')!.scrollWidth - innerWidth
      const p = book.querySelectorAll<HTMLElement>('.print')[look]
      // A set starts at its title; a single picture is brought to the middle.
      const x = look ? p.offsetLeft + p.offsetWidth / 2 - innerWidth / 2 : book.offsetLeft
      const y = s.start + (Math.max(0, Math.min(x, total)) / total) * (s.end - s.start) + 2
      const l = lenis()
      if (l) l.scrollTo(y, now ? { immediate: true, force: true } : { duration: 1.3 })
      else scrollTo({ top: y })
    } else book.scrollIntoView({ behavior: still || now ? 'auto' : 'smooth' })
  }
  // Coming from one of the doors on the home page.
  useEffect(() => {
    const i = lookbooks.findIndex((b) => '#' + b.id === hash)
    if (i < 1) return
    const t = setTimeout(() => {
      ScrollTrigger.refresh()
      jump(i, 0, true)
    }, 40)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hash, key])

  return (
    <main id="main" className="look" ref={root}>
      <h1 className="sr">Lookbooks</h1>
      <div className="walk-pin">
        <nav className="look-sets seg" aria-label="Lookbooks">
          {lookbooks.map((b, i) => (
            <button key={b.id} type="button" onClick={() => jump(i)}>
              {b.title}
            </button>
          ))}
        </nav>
        <div className="walk">
          {lookbooks.map((b, bi) => (
            <section
              key={b.id}
              id={walks ? undefined : b.id}
              className={`book book-${b.id}`}
              aria-label={b.title}
              {...(still || !walks ? { 'data-light': lamps[b.id].join(' '), 'data-power': '1.3' } : {})}
            >
              <header>
                <h2 className="sr">{b.title}</h2>
                <Poster text={b.title} tall={walks ? 0.52 : 0.3} />
                <p>{b.note}</p>
                <button type="button" className="btn" onClick={() => setOpen({ book: b, at: 0 })}>
                  Full screen
                </button>
              </header>
              <div className="prints">
                {b.looks.map((l, i) => {
                  const [h, y, gap] = hang[b.id][i] ?? [70, 0, 4]
                  return (
                    <figure key={l.image} className="print" style={{ '--h': h, '--y': y, '--gap': gap } as React.CSSProperties}>
                      <button type="button" onClick={() => setOpen({ book: b, at: i })} data-tag={b.id === 'l11' ? 'Search' : 'View'} aria-label={`Open look ${i + 1} of ${b.title} full screen`}>
                        {b.id === 'l11' ? <Dark id={l.image} /> : <Img id={l.image} sizes="(min-width: 900px) 80vw, 100vw" eager={!bi && !i} />}
                      </button>
                      {l.wearing && (
                        <figcaption>
                          {l.wearing.map((s) => (
                            <Wear key={s} slug={s} />
                          ))}
                        </figcaption>
                      )}
                    </figure>
                  )
                })}
                {dropSeries(b.id).map((src) => (
                  <figure key={src} className="print" style={{ '--h': 70, '--y': 0, '--gap': 4 } as React.CSSProperties}>
                    <img src={src} alt={`${b.title} look`} loading="lazy" />
                  </figure>
                ))}
              </div>
            </section>
          ))}
          <section className="worn-all" aria-labelledby="worn-h" {...(still || !walks ? { 'data-light': LAMP.red.join(' ') } : {})}>
            <h2 id="worn-h">What they’re wearing</h2>
            <ul>
              {worn.map((p) => (
                <li key={p.slug}>
                  <A to={`/shop/${p.slug}`} data-tag="Shop">
                    <Cutout id={p.images[0]} width={520} alt="" />
                    <span>{p.name}</span>
                  </A>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <nav className="strip" aria-label="Pictures">
          {lookbooks.map((b, i) => (
            <div key={b.id} data-on={i === now}>
              <button
                type="button"
                className="strip-name"
                aria-current={i === now}
                onClick={() => {
                  pluck(0.3)
                  jump(i)
                }}
              >
                {b.title}
              </button>
              {b.looks.map((l, j) => (
                <button
                  key={l.image}
                  type="button"
                  className="strip-pic"
                  aria-label={`${b.title}, picture ${j + 1}`}
                  onClick={() => {
                    pluck(0.3)
                    jump(i, j)
                  }}
                >
                  <Img id={l.image} sizes="80px" max={320} alt="" />
                </button>
              ))}
            </div>
          ))}
        </nav>
      </div>
      <Viewer book={open?.book ?? null} start={open?.at ?? 0} onClose={() => setOpen(null)} />
    </main>
  )
}
