import { useCallback, useEffect, useRef, useState } from 'react'
import { Sheet } from './Sheet'
import { Img } from './Media'
import { Ring } from './Ring'
import { Wear } from './Wear'
import { mediaUrl } from '../data/assets'
import type { Lookbook } from '../data/lookbooks'
import { Tear } from '../lib/tear'
import { gsap } from '../lib/gsap'
import { getPrefs } from '../lib/prefs'
import { rip } from '../lib/sound'

export function Viewer({ book, start, onClose }: { book: Lookbook | null; start: number; onClose: () => void }) {
  const [last, setLast] = useState(book)
  if (book && book !== last) setLast(book)
  const b = book ?? last
  return (
    <Sheet open={!!book} onClose={onClose} label={b ? `${b.title} full screen` : 'Look'} className="viewer" exit={300}>
      {b && <Stage key={b.id + start} book={b} start={start} onClose={onClose} />}
    </Sheet>
  )
}

function Stage({ book, start, onClose }: { book: Lookbook; start: number; onClose: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null)
  const gl = useRef<Tear | null>(null)
  const [i, setI] = useState(start)
  const [plain, setPlain] = useState(false)
  const busy = useRef(false)
  const at = useRef(start)
  const n = book.looks.length
  const w = innerWidth > 900 ? 1400 : 1000
  const url = useCallback((k: number) => mediaUrl(book.looks[k].image, w), [book, w])

  useEffect(() => {
    const t = Tear.create(cv.current!)
    if (!t) {
      setPlain(true)
      return
    }
    gl.current = t
    let live = true
    t.load(url(at.current))
      .then(() => {
        if (!live) return
        t.show(url(at.current))
        t.draw()
        for (let k = 0; k < n; k++) void t.load(url(k)).catch(() => undefined)
      })
      .catch(() => live && setPlain(true))
    const ro = new ResizeObserver(() => t.draw())
    ro.observe(cv.current!)
    return () => {
      live = false
      ro.disconnect()
      t.destroy()
      gl.current = null
    }
  }, [book, n, url])

  const go = useCallback(
    async (d: 1 | -1, to?: number) => {
      const next = to ?? (at.current + d + n) % n
      if (busy.current || n < 2 || next === at.current) return
      const t = gl.current
      if (!t || plain || getPrefs().still) {
        at.current = next
        setI(next)
        if (t) {
          await t.load(url(next)).catch(() => setPlain(true))
          t.show(url(next))
          t.draw()
        }
        return
      }
      busy.current = true
      try {
        await t.load(url(next))
      } catch {
        busy.current = false
        setPlain(true)
        return
      }
      t.dir = d
      t.show(url(at.current), url(next))
      at.current = next
      setI(next)
      rip(0.4)
      const p = { t: 0, drag: t.drag }
      gsap.to(p, {
        t: 1,
        drag: 0,
        duration: 0.95,
        ease: 'power2.inOut',
        onUpdate: () => {
          t.t = p.t
          t.drag = p.drag
          t.draw()
        },
        onComplete: () => {
          t.t = 0
          t.show(url(next))
          t.draw()
          busy.current = false
        },
      })
    },
    [n, plain, url],
  )

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') void go(1)
      if (e.key === 'ArrowLeft') void go(-1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [go])

  // Dragging bends the photograph before it lets go.
  const from = useRef<number | null>(null)
  const drag = (x: number) => {
    const t = gl.current
    if (from.current === null || !t || busy.current || getPrefs().still) return
    t.drag = Math.max(-0.5, Math.min(0.5, ((from.current - x) / innerWidth) * 1.1))
    t.draw()
  }
  const drop = (x: number) => {
    if (from.current === null) return
    const d = x - from.current
    from.current = null
    if (Math.abs(d) > 70 && n > 1) return void go(d < 0 ? 1 : -1)
    const t = gl.current
    if (t && t.drag) {
      const p = { v: t.drag }
      gsap.to(p, { v: 0, duration: 0.7, ease: 'elastic.out(1,0.4)', onUpdate: () => ((t.drag = p.v), t.draw()) })
    }
  }

  const look = book.looks[i]
  return (
    <div className="viewer-in">
      <Img key={look.image} id={look.image} className="viewer-glow" max={320} alt="" />
      <div
        className="viewer-stage"
        onPointerDown={(e) => {
          from.current = e.clientX
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => drag(e.clientX)}
        onPointerUp={(e) => drop(e.clientX)}
        onPointerCancel={(e) => drop(e.clientX)}
      >
        {plain ? <Img key={look.image} id={look.image} eager /> : <canvas ref={cv} role="img" aria-label={book.title} />}
        {plain && <canvas ref={cv} hidden />}
      </div>
      <button type="button" className="btn viewer-close" onClick={onClose}>
        Close
      </button>
      <div className="viewer-bar">
        <p>
          <b>{book.title}</b> {i + 1} of {n}
        </p>
        <div className="viewer-wear">
          {look.wearing?.map((s) => (
            <Wear key={s} slug={s} onClick={onClose} />
          ))}
        </div>
        {n > 1 && (
          <div className="viewer-nav">
            <Ring way="prev" onClick={() => void go(-1)} aria-label="Previous picture" />
            <div className="viewer-thumbs">
              {book.looks.map((l, k) => (
                <button key={l.image} type="button" aria-label={`Picture ${k + 1}`} aria-pressed={k === i} onClick={() => void go(k > at.current ? 1 : -1, k)}>
                  <Img id={l.image} sizes="80px" max={320} alt="" />
                </button>
              ))}
            </div>
            <Ring way="next" onClick={() => void go(1)} aria-label="Next picture" />
          </div>
        )}
      </div>
    </div>
  )
}
