import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { gsap } from '../../lib/gsap'
import { finePointer, getPrefs } from '../../lib/prefs'
import { LAMP, pulse, setLight } from '../../lib/light'
import { Drums, grooves, STEPS, tracks, type Grid } from '../../lib/drums'
import { hush } from '../../lib/sound'
import { Img } from '../Media'

const lamps = [LAMP.red, LAMP.orange, LAMP.rose, LAMP.green]
const copy = (g: Grid) => g.map((r) => [...r])
const colours = ['255 40 48', '255 150 30', '244 242 238', '64 205 84', '255 120 172', '120 170 255']

/* The ring, in SVG units from its centre. The chosen instrument gets the wide band. */
const INNER = 66
const WIDE = 46
const SLIM = 17.6
const radii = (sel: number) => {
  let r = INNER
  // Kick sits at the heart, keys at the rim.
  return tracks.map((_, i) => {
    const w = i === sel ? WIDE : SLIM
    const out: [number, number] = [r, r + w]
    r += w
    return out
  })
}
const pad = (step: number, a: number, b: number) => {
  const gap = 1.5
  const t0 = ((step - 0.5) / STEPS) * Math.PI * 2 - Math.PI / 2
  const t1 = ((step + 0.5) / STEPS) * Math.PI * 2 - Math.PI / 2
  const [r0, r1] = [a + 1.1, b - 1.1]
  const at = (r: number, t: number) => `${(Math.cos(t) * r).toFixed(2)} ${(Math.sin(t) * r).toFixed(2)}`
  const [g0, g1] = [gap / r0, gap / r1]
  return `M${at(r0, t0 + g0)}A${r0} ${r0} 0 0 1 ${at(r0, t1 - g0)}L${at(r1, t1 - g1)}A${r1} ${r1} 0 0 0 ${at(r1, t0 + g1)}Z`
}

/** Before the clothes he made beats. The emblem's ring is the machine and the room is the light show. */
export function Beat() {
  const root = useRef<HTMLElement>(null)
  const drums = useRef<Drums | null>(null)
  const [which, setWhich] = useState(0)
  const [grid, setGrid] = useState<Grid>(() => copy(grooves[0].grid))
  const [on, setOn] = useState(false)
  const [bpm, setBpm] = useState(grooves[0].bpm)
  const [open, setOpen] = useState(1)
  const [sel, setSel] = useState(4)
  const [muted, setMuted] = useState<number[]>([])
  const band = useRef(radii(4))
  const paint = useRef<boolean | null>(null)

  const machine = () => (drums.current ??= new Drums(grooves[which]))
  useEffect(() => {
    const d = drums.current
    if (!d) return
    Object.assign(d, { grid, bpm, groove: grooves[which], muted: new Set(muted) })
  }, [grid, bpm, which, muted])

  // The bands trade widths when another instrument is chosen.
  useEffect(() => {
    const el = root.current!
    const paths = Array.from(el.querySelectorAll<SVGPathElement>('.dial-pad'))
    const want = radii(sel).flat()
    const cur = { ...band.current.flat() } as Record<number, number>
    const draw = () => {
      band.current = tracks.map((_, i) => [cur[i * 2], cur[i * 2 + 1]])
      paths.forEach((p) => {
        const [a, b] = band.current[Number(p.dataset.track)]
        p.setAttribute('d', pad(Number(p.dataset.step), a, b))
      })
    }
    const tw = gsap.to(cur, { ...Object.fromEntries(want.map((v, i) => [i, v])), duration: getPrefs().still ? 0 : 0.55, ease: 'power3.out', onUpdate: draw, onComplete: draw })
    return () => void tw.kill()
  }, [sel])

  useEffect(() => {
    if (!on) return
    const d = drums.current!
    const el = root.current!
    const pads = Array.from({ length: STEPS }, (_, i) => Array.from(el.querySelectorAll<SVGElement>(`[data-step="${i}"]`)).sort((a, b) => Number(a.dataset.track) - Number(b.dataset.track)))
    const chips = el.querySelectorAll<HTMLElement>('.beat-inst button:first-child')
    const pic = el.querySelector<HTMLElement>('.beat-pic')!
    const hand = el.querySelector<SVGElement>('.dial-hand')!
    const core = el.querySelector<HTMLElement>('.dial-core')!
    const waves = el.querySelectorAll<SVGElement>('.dial-wave')
    let n = 0
    let soft = 0
    hush(true)
    const tick = () => {
      d.heard().forEach(({ step, bar, hits }) => {
        hits.forEach((t) => {
          const p = pads[step][t]
          p.classList.remove('hit')
          void p.getBoundingClientRect()
          p.classList.add('hit')
          chips[t].animate([{ backgroundColor: `rgb(${colours[t]} / .32)` }, { backgroundColor: 'transparent' }], { duration: 340 })
        })
        if (getPrefs().still) return
        if (step === 0) setLight(lamps[bar])
        if (hits.includes(0)) {
          pulse(1.1)
          gsap.fromTo(pic, { scale: 1.06, opacity: 0.8 }, { scale: 1, opacity: 0.38, duration: 0.5, ease: 'power2.out', overwrite: true })
          gsap.fromTo(waves[n++ % waves.length], { attr: { r: 62 }, opacity: 0.8 }, { attr: { r: 290 }, opacity: 0, duration: 1.3, ease: 'power2.out', overwrite: true })
        }
        if (hits.includes(1)) pulse(0.6)
      })
      hand.style.transform = `rotate(${(d.place() / STEPS) * 360}deg)`
      soft += (d.level() - soft) * 0.35
      core.style.setProperty('--hit', soft.toFixed(3))
    }
    gsap.ticker.add(tick)
    // Leaving the scene stops the music.
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) setOn(false)
    })
    io.observe(el)
    return () => {
      d.stop()
      hush(false)
      io.disconnect()
      gsap.ticker.remove(tick)
      core.style.setProperty('--hit', '0')
      gsap.to(pic, { opacity: 0.38, duration: 0.4 })
      setLight(LAMP.red)
    }
  }, [on])
  useEffect(() => () => drums.current?.close(), [])
  useEffect(() => {
    const up = () => (paint.current = null)
    addEventListener('pointerup', up)
    addEventListener('pointercancel', up)
    return () => {
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', up)
    }
  }, [])

  const play = () => {
    if (on) return setOn(false)
    const d = machine()
    Object.assign(d, { grid, bpm, groove: grooves[which], muted: new Set(muted) })
    d.tone(open)
    d.start()
    setOn(true)
  }
  const put = (t: number, s: number, v: boolean) => setGrid((g) => (g[t][s] === v ? g : g.map((x, k) => (k === t ? x.map((y, j) => (j === s ? v : y)) : x))))
  const press = (t: number, s: number) => {
    // On a phone the thin bands are too small to aim at, so the first tap opens the band.
    if (t !== sel && !finePointer()) return setSel(t)
    setSel(t)
    const v = !grid[t][s]
    paint.current = v
    put(t, s, v)
    if (v && !on) machine().tap(t)
  }
  const load = (i: number) => {
    setWhich(i)
    setGrid(copy(grooves[i].grid))
    setBpm(grooves[i].bpm)
  }

  return (
    <section className="beat" ref={root} data-light="0.7 0.03 0.06" data-power="1.2" data-chapter="Beat" aria-labelledby="beat-h">
      <Img id="crowd" className="beat-pic" alt="" />
      <div className="beat-in">
        <header>
          <h2 id="beat-h" data-lit>
            Before the clothes, he made beats
          </h2>
          <p>Your turn. Pick a groove, then change it.</p>
        </header>
        <div className="beat-side">
          <div className="seg" role="group" aria-label="Groove">
            {grooves.map((g, i) => (
              <button key={g.name} type="button" aria-pressed={i === which} onClick={() => load(i)}>
                {g.name}
              </button>
            ))}
          </div>
          <ul className="beat-inst">
            {tracks.map((t, i) => (
              <li key={t} data-on={i === sel} data-muted={muted.includes(i)} style={{ '--c': colours[i] } as CSSProperties}>
                <button
                  type="button"
                  aria-pressed={i === sel}
                  onClick={() => {
                    setSel(i)
                    if (!on) machine().tap(i)
                  }}
                >
                  {t}
                </button>
                <button type="button" aria-pressed={muted.includes(i)} aria-label={`Mute ${t.toLowerCase()}`} onClick={() => setMuted((m) => (m.includes(i) ? m.filter((x) => x !== i) : [...m, i]))}>
                  {muted.includes(i) ? 'Muted' : 'Mute'}
                </button>
              </li>
            ))}
          </ul>
          <label className="slide">
            <span>From outside to the front row</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={open}
              style={{ '--v': open } as CSSProperties}
              onChange={(e) => {
                const v = Number(e.target.value)
                setOpen(v)
                drums.current?.tone(v)
              }}
            />
          </label>
          <label className="slide">
            <span>Speed, {bpm} beats a minute</span>
            <input type="range" min={76} max={148} value={bpm} style={{ '--v': (bpm - 76) / 72 } as CSSProperties} onChange={(e) => setBpm(Number(e.target.value))} />
          </label>
          <button type="button" className="link beat-clear" onClick={() => setGrid(grooves[0].grid.map((r) => r.map(() => false)))}>
            Clear the pattern
          </button>
        </div>
        <div className="dial" data-playing={on}>
          <svg viewBox="-206 -206 412 412" role="group" aria-label="Pattern">
            <circle className="dial-wave" r="62" />
            <circle className="dial-wave" r="62" />
            <circle className="dial-wave" r="62" />
            {tracks.map((t, r) => (
              <g key={t} role="group" aria-label={t} data-on={r === sel} data-muted={muted.includes(r)} style={{ '--c': colours[r] } as CSSProperties}>
                {grid[r].map((v, i) => (
                  <path
                    key={i}
                    className="dial-pad"
                    data-step={i}
                    data-track={r}
                    data-beat={i % 4 === 0}
                    d={pad(i, ...radii(4)[r])}
                    role="button"
                    tabIndex={r === sel ? 0 : -1}
                    aria-pressed={v}
                    aria-label={`${t}, step ${i + 1}`}
                    onPointerDown={(e) => {
                      if (e.button) return
                      ;(e.target as Element).releasePointerCapture?.(e.pointerId)
                      if (e.pointerType === 'mouse') press(r, i)
                    }}
                    onPointerEnter={(e) => {
                      if (paint.current !== null && e.pointerType === 'mouse' && r === sel) put(r, i, paint.current)
                    }}
                    onClick={(e) => {
                      if ((e.nativeEvent as PointerEvent).pointerType !== 'mouse') press(r, i)
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        put(r, i, !v)
                        if (!v && !on) machine().tap(r)
                      }
                    }}
                  />
                ))}
              </g>
            ))}
            <g className="dial-hand">
              <path d="M0 0-20-201A202 202 0 0 1 20-201Z" fill="url(#beam)" />
              <path d="M0-66V-201" stroke="#fff" strokeWidth="1.4" />
            </g>
            <defs>
              <linearGradient id="beam">
                <stop offset="0" stopColor="#fff" stopOpacity="0" />
                <stop offset=".5" stopColor="#fff" stopOpacity=".34" />
                <stop offset=".52" stopColor="#fff" stopOpacity="0" />
              </linearGradient>
            </defs>
          </svg>
          <button type="button" className="dial-core" onClick={play} aria-label={on ? 'Stop' : 'Play'}>
            <i />
            <span>{on ? 'Stop' : 'Play'}</span>
          </button>
        </div>
      </div>
    </section>
  )
}
