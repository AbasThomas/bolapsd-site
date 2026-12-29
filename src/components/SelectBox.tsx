import { useEffect, useRef } from 'react'
import { finePointer, getPrefs, usePrefs } from '../lib/prefs'
import { gsap } from '../lib/gsap'

/**
 * The second brand device: the Photoshop transform box BOLAPSD left around its emblem in lookbook L11.
 * [data-select] elements get selected on hover; [data-tag] puts a word on the pointer.
 * The system cursor stays, so nothing is lost if this fails.
 */
export function SelectBox() {
  const box = useRef<HTMLDivElement>(null)
  const tag = useRef<HTMLDivElement>(null)
  const { still } = usePrefs()

  useEffect(() => {
    if (!finePointer()) return
    const b = box.current!
    const t = tag.current!
    const cur = { x: 0, y: 0, w: 0, h: 0 }
    const pt = { x: 0, y: 0, tx: 0, ty: 0 }
    let target: Element | null = null
    let label = ''
    let idle = true

    const over = (e: PointerEvent) => {
      const el = e.target as Element
      const sel = el.closest?.('[data-select]') ?? null
      if (sel !== target) {
        if (sel && !target) {
          const r = sel.getBoundingClientRect()
          Object.assign(cur, { x: r.left + r.width * 0.12, y: r.top + r.height * 0.12, w: r.width * 0.76, h: r.height * 0.76 })
        }
        target = sel
        b.classList.toggle('on', !!sel)
      }
      const next = el.closest?.('[data-tag]')?.getAttribute('data-tag') ?? ''
      if (next !== label) {
        label = next
        if (label) t.firstElementChild!.textContent = label
        t.classList.toggle('on', !!label)
      }
      if (idle) {
        idle = false
        gsap.ticker.add(tick)
      }
    }
    const move = (e: PointerEvent) => {
      pt.tx = e.clientX
      pt.ty = e.clientY
    }
    const out = () => {
      target = null
      label = ''
      b.classList.remove('on')
      t.classList.remove('on')
    }
    const tick = () => {
      const k = getPrefs().still ? 1 : 0.26
      pt.x += (pt.tx - pt.x) * (k + 0.1)
      pt.y += (pt.ty - pt.y) * (k + 0.1)
      t.style.transform = `translate(${pt.x + 16}px,${pt.y + 18}px)`
      if (target) {
        if (!target.isConnected) return out()
        const r = target.getBoundingClientRect()
        cur.x += (r.left - cur.x) * k
        cur.y += (r.top - cur.y) * k
        cur.w += (r.width - cur.w) * k
        cur.h += (r.height - cur.h) * k
        b.style.transform = `translate(${cur.x}px,${cur.y}px)`
        b.style.width = cur.w + 'px'
        b.style.height = cur.h + 'px'
      } else if (!label) {
        idle = true
        gsap.ticker.remove(tick)
      }
    }
    window.addEventListener('pointerover', over, { passive: true })
    window.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', out)
    return () => {
      window.removeEventListener('pointerover', over)
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', out)
      gsap.ticker.remove(tick)
    }
  }, [still])

  return (
    <div aria-hidden="true">
      <div ref={box} className="selbox">
        {Array.from({ length: 8 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      <div ref={tag} className="tag">
        <span />
      </div>
    </div>
  )
}
