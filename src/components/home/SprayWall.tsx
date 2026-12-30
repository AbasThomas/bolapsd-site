import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { gsap } from '../../lib/gsap'
import { getPrefs, usePrefs } from '../../lib/prefs'
import { LAMP, type RGB } from '../../lib/light'
import { hiss, pluck, rattle, rip } from '../../lib/sound'
import { Wall, type Shape } from '../../lib/wall'

/* Paint in the colours of the League polos. */
const cans: { name: string; paint: string; lamp: RGB }[] = [
  { name: 'Red', paint: '#d8121f', lamp: LAMP.red },
  { name: 'White', paint: '#f3efe6', lamp: LAMP.white },
  { name: 'Green', paint: '#0b8a4b', lamp: LAMP.green },
  { name: 'Orange', paint: '#f27a0a', lamp: LAMP.orange },
  { name: 'Pink', paint: '#f284b3', lamp: LAMP.rose },
  { name: 'Blue', paint: '#2556c9', lamp: LAMP.rose },
]
const shapes: { id: Shape; name: string }[] = [
  { id: 'bird', name: 'Emblem' },
  { id: 'wordmark', name: 'Name' },
]

/** The last wall. Spray through the stencil, peel it, keep what is left. */
export function SprayWall() {
  const root = useRef<HTMLElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const wall = useRef<Wall | null>(null)
  const can = useRef(0)
  const robot = useRef<gsap.core.Animation | null>(null)
  const [paint, setPaint] = useState(0)
  const [shape, setShape] = useState<Shape>('bird')
  const [marked, setMarked] = useState(false)
  const [peeled, setPeeled] = useState(false)
  const [busy, setBusy] = useState(false)
  const [off, setOff] = useState(false)
  const [said, setSaid] = useState('')
  const { still } = usePrefs()

  const size = () => (innerWidth < 900 ? 34 : 50)
  const choose = (i: number) => {
    can.current = i
    setPaint(i)
    rattle()
    if (wall.current) {
      const l = wall.current.lamp
      const to = cans[i].lamp
      const c = { r: l[0], g: l[1], b: l[2] }
      gsap.to(c, { r: to[0], g: to[1], b: to[2], duration: 0.6, onUpdate: () => void (wall.current && (wall.current.lamp = [c.r, c.g, c.b])) })
    }
  }
  const halt = useCallback(() => {
    robot.current?.kill()
    robot.current = null
    hiss(0)
  }, [])

  /** Passes the can over the stencil by itself, in a couple of colours. */
  const auto = useCallback(
    (passes = 9, colours = [0, 1, 3]) => {
      const w = wall.current
      if (!w) return
      halt()
      const { x, y, w: cw, h: ch } = w.card
      const s = size()
      const at = (t: number) => {
        // Rows across the sheet, a little uneven, like a hand.
        const row = Math.min(passes - 1, Math.floor(t * passes))
        const k = t * passes - row
        const go = row % 2 ? 1 - k : k
        const f = (row + 0.5) / passes
        return [x + cw * (0.06 + 0.88 * go), y + ch * (0.1 + 0.8 * f) + Math.sin(k * 5 + row * 1.7) * ch * 0.035]
      }
      const hue = (t: number) => cans[colours[Math.min(colours.length - 1, Math.floor((t + Math.sin(t * 40) * 0.05) * colours.length))] ?? colours[0]].paint
      let last = at(0)
      const p = { t: 0 }
      let from = 0
      const step = () => {
        // Small steps whatever the frame rate, so a slow phone leaves no gaps.
        for (let t = Math.min(p.t, from + 0.004); ; t = Math.min(p.t, t + 0.004)) {
          const n = at(t)
          w.spray(last[0], last[1], n[0], n[1], hue(t), s * 1.25)
          last = n
          if (t >= p.t) break
        }
        from = p.t
        Object.assign(w.s, { lx: last[0], ly: last[1] })
      }
      setMarked(true)
      if (getPrefs().still) {
        for (p.t = 0; p.t < 1; p.t += 0.002) step()
        w.draw()
        return
      }
      robot.current = gsap.to(p, {
        t: 0.999,
        duration: passes * 0.5,
        ease: 'none',
        onUpdate: () => {
          step()
          hiss(0.6)
        },
        onComplete: () => {
          halt()
          gsap.to(w.s, { lx: x + cw * 0.45, ly: y + ch * 0.4, duration: 0.9, overwrite: 'auto' })
        },
      })
    },
    [halt],
  )

  useEffect(() => {
    const el = root.current!
    const canvas = cv.current!
    const tin = el.querySelector<HTMLElement>('.can')!
    let live = true
    let seen = false
    let shown = false
    let hand: { x: number; y: number; id: number } | null = null
    const pos = { x: 0, y: 0 }

    const local = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect()
      return [e.clientX - r.left, e.clientY - r.top]
    }
    const arrive = () => {
      const w = wall.current
      if (!w || shown || !seen) return
      shown = true
      if (getPrefs().still) {
        w.s.lit = 1
        w.draw()
        return
      }
      gsap.to(w.s, { lit: 1, duration: 1.4, ease: 'power2.inOut' })
      // One pass to show how it works. The rest is yours.
      gsap.delayedCall(1.5, () => {
        if (live && seen && !w.marked) auto(3, [0])
      })
    }
    const tick = (_: number, dt: number) => {
      const w = wall.current
      if (!w || !seen) return
      if (hand) {
        // A still hand keeps spraying.
        w.spray(pos.x, pos.y, hand.x, hand.y, cans[can.current].paint, size())
        Object.assign(pos, { x: hand.x, y: hand.y })
        hiss(1)
      }
      w.run(Math.min(0.05, dt / 1000))
      w.draw()
    }
    gsap.ticker.add(tick)
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        near.disconnect()
        Wall.create(canvas, cans[0].lamp, () => live)
          .then((w) => {
            if (!w) return
            if (!live) return w.destroy()
            wall.current = w
            arrive()
          })
          .catch((e) => {
            if (!live) return
            console.warn('bolapsd: the spray wall could not start.', e)
            setOff(true)
          })
      },
      { rootMargin: '900px' },
    )
    near.observe(el)
    const io = new IntersectionObserver(
      ([e]) => {
        seen = e.isIntersecting
        if (seen) arrive()
        else {
          hand = null
          halt()
        }
      },
      { threshold: 0.25 },
    )
    io.observe(el)
    const ro = new ResizeObserver(() => {
      wall.current?.resize()
      wall.current?.draw()
    })
    ro.observe(canvas)

    const down = (e: PointerEvent) => {
      const w = wall.current
      if (!w || e.button || (e.target as Element).closest('button,a,.wall-dock') || (w.s.peel > 0 && w.s.peel < 1)) return
      // A finger paints on the sheet and scrolls everywhere else.
      if (e.pointerType !== 'mouse' && !(e.target as Element).closest('.wall-hit')) return
      halt()
      e.preventDefault()
      const [x, y] = local(e)
      hand = { x, y, id: e.pointerId }
      Object.assign(pos, { x, y })
      setMarked(true)
      setSaid('')
      el.dataset.spraying = 'true'
    }
    const move = (e: PointerEvent) => {
      const w = wall.current
      if (!w || !seen) return
      const [x, y] = local(e)
      if (hand && hand.id === e.pointerId) Object.assign(hand, { x, y })
      if (e.pointerType === 'mouse' || hand) {
        tin.style.transform = `translate(${x}px,${y}px)`
        tin.dataset.on = String(y > 0 && y < canvas.clientHeight && !(e.target as Element).closest?.('button,a,.wall-dock'))
        if (!robot.current) gsap.to(w.s, { lx: x, ly: y, duration: 0.25, overwrite: 'auto' })
      }
    }
    const up = (e: PointerEvent) => {
      if (!hand || hand.id !== e.pointerId) return
      hand = null
      hiss(0)
      delete el.dataset.spraying
      if (e.pointerType !== 'mouse') tin.dataset.on = 'false'
    }
    el.addEventListener('pointerdown', down)
    addEventListener('pointermove', move, { passive: true })
    addEventListener('pointerup', up)
    addEventListener('pointercancel', up)
    return () => {
      live = false
      halt()
      gsap.ticker.remove(tick)
      near.disconnect()
      io.disconnect()
      ro.disconnect()
      el.removeEventListener('pointerdown', down)
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', up)
      wall.current?.destroy()
      wall.current = null
    }
  }, [auto, halt, still])

  const peel = () => {
    const w = wall.current
    if (!w || busy) return
    halt()
    setBusy(true)
    const done = () => {
      setBusy(false)
      setPeeled(true)
      setSaid('There’s only one like it.')
    }
    if (getPrefs().still) {
      w.s.peel = 1
      w.draw()
      return done()
    }
    rip(1.1)
    gsap.to(w.s, { lx: w.card.x + w.card.w * 0.5, ly: w.card.y + w.card.h * 0.4, duration: 1.2, overwrite: 'auto' })
    gsap.to(w.s, { peel: 1, duration: 1.9, ease: 'power2.inOut', overwrite: false, onComplete: done })
    gsap.fromTo(w.s, { glow: 0 }, { glow: 2.2, duration: 0.5, delay: 1.25, yoyo: true, repeat: 1, ease: 'power2.out', overwrite: false })
  }
  const fresh = (next: Shape = shape) => {
    const w = wall.current
    if (!w || busy) return
    halt()
    pluck(0.6)
    setSaid('')
    setPeeled(false)
    setMarked(false)
    setShape(next)
    w.use(next)
    if (getPrefs().still) return w.draw()
    gsap.fromTo(w.s, { lit: 0.15 }, { lit: 1, duration: 0.8 })
  }
  const save = async () => {
    const blob = await wall.current?.picture()
    if (!blob) return setSaid('The picture couldn’t be made. Take a screenshot instead.')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'my-bolapsd-wall.png'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
    setSaid('Saved to your downloads.')
  }

  if (off) return null
  return (
    <section
      className="wall"
      ref={root}
      data-chapter="Spray wall"
      data-light={cans[paint].lamp.join(' ')}
      data-shape={shape}
      aria-labelledby="wall-h"
      style={{ '--paint': cans[paint].paint } as CSSProperties}
    >
      <canvas ref={cv} role="img" aria-label="A dark wall with a BOLAPSD stencil taped to it, and the paint you have sprayed" />
      <div className="wall-hit" aria-hidden="true" />
      <div className="can" aria-hidden="true" data-on="false">
        <i />
        <b />
      </div>
      <div className="wall-text">
        <h2 id="wall-h">Make one of one</h2>
        <p>ThatBoyPNG airbrushes every Chopper Belt by hand, so no two match. Hold and drag to spray, then peel the stencil.</p>
      </div>
      <div className="wall-dock">
        <div className="caps" role="group" aria-label="Paint">
          {cans.map((c, i) => (
            <button key={c.name} type="button" aria-pressed={i === paint} aria-label={c.name} style={{ '--c': c.paint } as CSSProperties} onClick={() => choose(i)} />
          ))}
        </div>
        <div className="seg" role="group" aria-label="Stencil">
          {shapes.map((s) => (
            <button key={s.id} type="button" aria-pressed={s.id === shape} disabled={busy} onClick={() => s.id !== shape && fresh(s.id)}>
              {s.name}
            </button>
          ))}
        </div>
        <div className="wall-do">
          {peeled ? (
            <>
              <button type="button" className="btn" onClick={() => fresh()}>
                New wall
              </button>
              <button type="button" className="btn btn-full" onClick={() => void save()}>
                Save picture
              </button>
            </>
          ) : (
            <>
              <button type="button" className="btn" disabled={busy} onClick={() => auto()}>
                Spray it for me
              </button>
              <button type="button" className="btn btn-full" disabled={!marked || busy} onClick={peel}>
                Peel the stencil
              </button>
            </>
          )}
        </div>
        <p role="status" className="wall-said">
          {said}
        </p>
      </div>
    </section>
  )
}
