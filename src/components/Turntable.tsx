import { useEffect, useRef } from 'react'
import { gsap } from '../lib/gsap'
import { getPrefs } from '../lib/prefs'
import type { AssetId } from '../data/assets'
import { pluck, swish } from '../lib/sound'
import { Cutout } from './Media'

/** Turn the garment by hand. Real front, real back. `side` 0 is front, 1 is back. */
export function Turntable({ front, back, side, onSide, name, small }: { front: AssetId; back?: AssetId; side: number; onSide: (s: number) => void; name: string; small?: boolean }) {
  const root = useRef<HTMLDivElement>(null)
  const api = useRef<{ to: (s: number) => void } | null>(null)
  const latest = useRef(onSide)
  const mounted = useRef(false)
  useEffect(() => {
    latest.current = onSide
  })

  useEffect(() => {
    const el = root.current!
    const body = el.querySelector<HTMLElement>('.tt-body')!
    const s = { a: getPrefs().still ? 0 : small ? -24 : -110, tilt: 0, y: getPrefs().still ? 0 : small ? -70 : 0 }
    const put = () => {
      body.style.transform = `translateY(${s.y}%) rotateX(${s.tilt}deg) rotateY(${s.a}deg)`
      // Edge-on cloth goes dark, face-on cloth is lit.
      body.style.setProperty('--face', String(0.25 + 0.75 * Math.abs(Math.cos((s.a * Math.PI) / 180))))
    }
    const settle = (a: number, d = 0.9) => gsap.to(s, { a, duration: getPrefs().still ? 0 : d, ease: 'power3.out', onUpdate: put, overwrite: 'auto' })
    put()
    settle(0, 1.7)
    if (s.y) gsap.to(s, { y: 0, duration: 1.3, ease: 'bounce.out', onUpdate: put })
    api.current = {
      to: (n) => {
        const want = n * 180
        const cur = Math.round(s.a / 360) * 360
        settle([cur - 360, cur, cur + 360].map((k) => k + want).sort((x, y) => Math.abs(x - s.a) - Math.abs(y - s.a))[0])
      },
    }
    let from: { x: number; a: number } | null = null
    let vel = 0
    let last = 0
    const down = (e: PointerEvent) => {
      if (e.button) return
      swish(0.5)
      from = { x: e.clientX, a: s.a }
      last = e.clientX
      vel = 0
      gsap.killTweensOf(s)
    }
    const move = (e: PointerEvent) => {
      if (from) {
        vel = vel * 0.6 + (e.clientX - last) * 0.4
        last = e.clientX
        const d = (e.clientX - from.x) * 0.42
        s.a = back ? from.a + d : from.a + 48 * Math.tanh(d / 60)
        put()
      } else if (e.pointerType === 'mouse' && !getPrefs().still) {
        const r = el.getBoundingClientRect()
        gsap.to(s, { tilt: ((e.clientY - r.top) / r.height - 0.5) * -8, duration: 0.8, overwrite: 'auto', onUpdate: put })
      }
    }
    const up = () => {
      if (!from) return
      from = null
      const k = back ? Math.round((s.a + vel * 5) / 180) : 0
      settle(k * 180)
      pluck(0.4)
      latest.current(Math.abs(k % 2))
    }
    el.addEventListener('pointerdown', down)
    addEventListener('pointermove', move)
    addEventListener('pointerup', up)
    addEventListener('pointercancel', up)
    return () => {
      gsap.killTweensOf(s)
      el.removeEventListener('pointerdown', down)
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', up)
    }
  }, [back, small])

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    api.current?.to(side)
  }, [side])

  return (
    <div className="tt" data-small={small} ref={root} role="img" aria-label={`${name}, ${side ? 'back' : 'front'}`}>
      <div className="tt-body">
        <Cutout id={front} width={1100} className="is-front" alt="" />
        {back && <Cutout id={back} width={1100} className="is-back" alt="" />}
      </div>
    </div>
  )
}
