import { useEffect, useRef, type RefObject } from 'react'
import { Tape, type TapeOptions } from '../lib/tape'
import { finePointer } from '../lib/prefs'

type Props = TapeOptions & {
  className?: string
  /** Ends in canvas pixels, from the canvas size. */
  ends: (w: number, h: number) => [number, number, number, number]
  tapeRef?: RefObject<Tape | null>
  /** Called when the tape is pulled past the point of no return, then released. */
  onPull?: () => void
  pullLabel?: string
  startHidden?: boolean
  onFrame?: (t: Tape) => void
  sag?: (t: number, length: number) => number
}

/** Live tape. Brush it with the pointer and it rings; drag it and it stretches. */
export function TapeLine({ className, ends, tapeRef, onPull, pullLabel, startHidden, onFrame, sag, ...opts }: Props) {
  const cv = useRef<HTMLCanvasElement>(null)
  const hit = useRef<HTMLButtonElement>(null)
  const latest = useRef({ ends, onPull, onFrame, opts, sag })
  useEffect(() => {
    latest.current = { ends, onPull, onFrame, opts, sag }
  })

  useEffect(() => {
    const el = cv.current!
    const tape = new Tape(el, { ...latest.current.opts })
    tape.sag = latest.current.sag
    if (startHidden) tape.reveal = 0
    if (tapeRef) tapeRef.current = tape
    tape.onFrame = (t) => latest.current.onFrame?.(t)

    const place = () => {
      const w = el.clientWidth
      const h = el.clientHeight
      if (!w || !h) return
      const [ax, ay, bx, by] = latest.current.ends(w, h)
      tape.a = { x: ax, y: ay }
      tape.b = { x: bx, y: by }
      tape.size(w, h)
      if (hit.current) {
        const th = Math.max(44, tape.opts.thick)
        hit.current.style.cssText = `width:${tape.length}px;height:${th}px;transform:translate(${ax}px,${ay - th / 2}px) rotate(${Math.atan2(by - ay, bx - ax)}rad);transform-origin:0 50%`
      }
      latest.current.onFrame?.(tape)
    }
    place()
    const ro = new ResizeObserver(place)
    ro.observe(el)

    // Brushing past it
    let last: { d: number; time: number } | null = null
    const at = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      return tape.local(e.clientX - r.left, e.clientY - r.top)
    }
    const brush = (e: PointerEvent) => {
      const p = at(e)
      const now = performance.now()
      if (last && p.t > 0.02 && p.t < 0.98 && Math.sign(last.d) !== Math.sign(p.d) && now - last.time < 120) {
        const speed = (p.d - last.d) / Math.max(8, now - last.time)
        tape.strike(p.t, Math.max(-5, Math.min(5, speed * 1.6)))
      }
      last = { d: p.d, time: now }
    }
    if (finePointer()) window.addEventListener('pointermove', brush, { passive: true })

    // Pulling it
    const b = hit.current
    let start: { d: number; t: number } | null = null
    let moved = false
    const down = (e: PointerEvent) => {
      if (e.button) return
      const p = at(e)
      start = { d: p.d, t: p.t }
      moved = false
      b!.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      if (!start) return
      const p = at(e)
      if (Math.abs(p.d - start.d) > 5) moved = true
      if (moved) tape.grab(p.t, p.d - start.d)
    }
    const up = () => {
      if (!start) return
      start = null
      const d = tape.release()
      if (moved && d > 90) latest.current.onPull?.()
    }
    const click = (e: MouseEvent) => {
      if (moved) {
        e.preventDefault()
        moved = false
        return
      }
      tape.strike(0.5, 4)
      latest.current.onPull?.()
    }
    b?.addEventListener('pointerdown', down)
    b?.addEventListener('pointermove', move)
    b?.addEventListener('pointerup', up)
    b?.addEventListener('pointercancel', up)
    b?.addEventListener('click', click)
    return () => {
      ro.disconnect()
      window.removeEventListener('pointermove', brush)
      b?.removeEventListener('pointerdown', down)
      b?.removeEventListener('pointermove', move)
      b?.removeEventListener('pointerup', up)
      b?.removeEventListener('pointercancel', up)
      b?.removeEventListener('click', click)
      tape.destroy()
      if (tapeRef) tapeRef.current = null
    }
  }, [startHidden, tapeRef])

  return (
    <div className={`tapeline ${className ?? ''}`}>
      <canvas ref={cv} aria-hidden="true" />
      {onPull && <button ref={hit} type="button" className="tapeline-hit" aria-label={pullLabel ?? 'Open menu'} data-tag="Pull" />}
    </div>
  )
}

/** Flat printed strip for small, still uses: sold-out seals, tags, buttons. */
export function Strip({ className, children }: { className?: string; children?: React.ReactNode }) {
  return <span className={`strip ${className ?? ''}`}>{children ?? <i className="strip-marks" aria-hidden="true" />}</span>
}
