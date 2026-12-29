import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { gsap } from '../lib/gsap'
import { getPrefs, usePrefs } from '../lib/prefs'
import { canBuy, products, stockLabel, type Product } from '../data/products'
import { attr, lightFor } from '../lib/light'
import { cart, money, price, totals } from '../lib/cart'
import { piece } from '../lib/cutout'
import { pluck, rip, swish } from '../lib/sound'
import { A } from './Transition'
import { Ring } from './Ring'
import { useUi } from './ui'

const from = (slugs: string[]) => slugs.map((s) => products.find((p) => p.slug === s)!)
const rails: { id: 'head' | 'body' | 'extra'; label: string; items: Product[] }[] = [
  { id: 'head', label: 'Head', items: from(['ribbed-logo-beanie-black', 'coffee-skull-cap', 'ribbed-logo-beanie-pink', 'burgundy-skull-cap', 'ribbed-logo-beanie-yellow', 'red-skull-cap']) },
  {
    id: 'body',
    label: 'Body',
    items: from(['division-jersey', 'red-league-polo', 'green-league-polo', 'league-tracksuit-jacket', 'eagle-stripe-jersey', 'black-league-polo', 'core-logo-tee', 'blue-league-polo', 'white-league-polo', 'after-image-tee', 'tank-top-black', 'velocity-red-line-tee']),
  },
  { id: 'extra', label: 'Extra', items: from(['cuff-bracelet-silver', 'chopper-belt', 'cuff-bracelet-gold']) },
]
const front = (p: Product) => (p.slug === 'chopper-belt' ? 'belt3' : p.images[0])
const mod = (v: number, n: number) => ((v % n) + n) % n
/** How far apart neighbours hang, as a part of the room's width. */
const gaps = [0.17, 0.34, 0.17]

/** Three rails, one look. Swipe the clothes themselves; the rest of each rail waits in the dark. */
export function Fitting({ start, heading = 'h2' }: { start?: string; heading?: 'h1' | 'h2' }) {
  const H = heading
  const root = useRef<HTMLElement>(null)
  const first = [0, Math.max(0, rails[1].items.findIndex((p) => p.slug === start)), 0]
  const pos = useRef(first.map((v) => ({ v, was: v })))
  const paint = useRef<(r: number) => void>(() => {})
  const [at, setAt] = useState(first)
  const [busy, setBusy] = useState(false)
  const [said, setSaid] = useState('')
  const [size, setSize] = useState('')
  const [ask, setAsk] = useState(false)
  const { currency } = usePrefs()
  const { openBag } = useUi()

  const slide = useCallback((r: number, to: number, dur = 0.8, ease = 'power3.out') => {
    const p = pos.current[r]
    gsap.killTweensOf(p)
    if (getPrefs().still) {
      p.v = to
      paint.current(r)
      return
    }
    return gsap.to(p, { v: to, duration: dur, ease, onUpdate: () => paint.current(r) })
  }, [])
  const step = (r: number, d: number) => {
    setSaid('')
    pluck(0.35)
    swish(0.8, d)
    slide(r, Math.round(pos.current[r].v) + d)
  }

  useEffect(() => {
    const el = root.current!
    const rows = Array.from(el.querySelectorAll<HTMLElement>('.fit-rail'))
    const pieces = rows.map((row) => Array.from(row.querySelectorAll<HTMLElement>('.fit-item')))
    const shown = pos.current.map((p, r) => mod(Math.round(p.v), rails[r].items.length))
    let live = true
    paint.current = (r) => {
      const p = pos.current[r]
      const n = pieces[r].length
      const w = rows[r].clientWidth
      const gap = Math.max(w * gaps[r], r === 1 ? 250 : 118)
      const lean = gsap.utils.clamp(-16, 16, (p.v - p.was) * 60)
      p.was = p.v
      pieces[r].forEach((it, i) => {
        const d = mod(i - p.v + n / 2, n) - n / 2
        const a = Math.abs(d)
        const hide = a > (n > 3 ? 2.4 : 1.45)
        it.style.visibility = hide ? 'hidden' : 'visible'
        if (hide) return
        const k = Math.min(1, a)
        it.style.transform = `translate(-50%,-50%) translate3d(${d * gap}px,0,${-k * 240 - Math.max(0, a - 1) * 120}px) rotateY(${gsap.utils.clamp(-1, 1, d) * -38}deg) skewX(${lean}deg)`
        it.style.opacity = String(gsap.utils.clamp(0, 1, a < 1 ? 1 - k * 0.74 : 0.26 * (2.4 - a)))
        it.style.zIndex = String(20 - Math.round(a * 4))
      })
      const now = mod(Math.round(p.v), n)
      if (now !== shown[r]) {
        shown[r] = now
        setAt([...shown])
        setAsk(false)
      }
    }
    const all = () => rows.forEach((_, r) => paint.current(r))
    all()
    const ro = new ResizeObserver(all)
    ro.observe(el)

    // Cut every piece once, the ones on show first.
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        const w = innerWidth < 900 ? 560 : 820
        rails.forEach((rail, r) => {
          const n = shown[r]
          const order = rail.items.map((_, i) => i).sort((a, b) => Math.abs(mod(a - n + 6, rail.items.length) - 6) - Math.abs(mod(b - n + 6, rail.items.length) - 6))
          order.forEach((i) => {
            void piece(front(rail.items[i]), r === 1 ? w : 460)
              .then((c) => {
                if (!live) return
                const cv = pieces[r][i].querySelector('canvas')!
                cv.width = c.width
                cv.height = c.height
                cv.getContext('2d')!.drawImage(c, 0, 0)
                cv.dataset.ready = 'true'
              })
              .catch(() => undefined)
          })
        })
      },
      { rootMargin: '900px' },
    )
    io.observe(el)

    let hold: { r: number; x: number; v: number; moved: boolean; id: number } | null = null
    let vel = 0
    let last = 0
    const down = (e: PointerEvent) => {
      const row = (e.target as Element).closest<HTMLElement>('.fit-rail')
      if (!row || e.button || (e.target as Element).closest('button')) return
      const r = rows.indexOf(row)
      hold = { r, x: e.clientX, v: pos.current[r].v, moved: false, id: e.pointerId }
      last = e.clientX
      vel = 0
    }
    const move = (e: PointerEvent) => {
      if (!hold || e.pointerId !== hold.id) return
      const dx = e.clientX - hold.x
      if (!hold.moved && Math.abs(dx) > 6) {
        hold.moved = true
        gsap.killTweensOf(pos.current[hold.r])
        swish(0.6, Math.sign(dx))
        setSaid('')
      }
      if (!hold.moved) return
      vel = vel * 0.6 + (e.clientX - last) * 0.4
      last = e.clientX
      const w = rows[hold.r].clientWidth
      pos.current[hold.r].v = hold.v - dx / Math.max(w * gaps[hold.r], hold.r === 1 ? 250 : 118)
      paint.current(hold.r)
    }
    const up = (e: PointerEvent) => {
      if (!hold || e.pointerId !== hold.id) return
      const { r, moved } = hold
      hold = null
      if (moved) {
        pluck(0.4)
        slide(r, Math.round(pos.current[r].v - vel * 0.05))
        return
      }
      // A press on a neighbour brings it in.
      const box = rows[r].getBoundingClientRect()
      const side = (e.clientX - box.left - box.width / 2) / Math.max(box.width * gaps[r], r === 1 ? 250 : 118)
      if (e.type === 'pointerup' && Math.abs(side) > 0.55 && Math.abs(side) < 1.6) {
        pluck(0.35)
        slide(r, Math.round(pos.current[r].v) + Math.sign(side))
      }
    }
    el.addEventListener('pointerdown', down)
    addEventListener('pointermove', move)
    addEventListener('pointerup', up)
    addEventListener('pointercancel', up)
    // He is dressed as you arrive: the three rails run in and stop one after another.
    const state = pos.current
    const enter = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        enter.disconnect()
        if (getPrefs().still) return
        state.forEach((p, r) => {
          const to = p.v
          p.v = p.was = to - (r === 1 ? 3 : 2)
          slide(r, to, 1.3 + r * 0.25)
        })
      },
      { threshold: 0.35 },
    )
    enter.observe(el)
    return () => {
      live = false
      ro.disconnect()
      io.disconnect()
      enter.disconnect()
      state.forEach((p) => gsap.killTweensOf(p))
      el.removeEventListener('pointerdown', down)
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', up)
    }
  }, [slide])

  const shuffle = () => {
    if (busy) return
    setSaid('')
    setBusy(true)
    swish(1.2, 1)
    let left = rails.length
    rails.forEach((rail, r) => {
      const n = rail.items.length
      const jump = 1 + Math.floor(Math.random() * (n - 1))
      const turns = n > 6 ? 2 : n > 3 ? 3 : 5
      const to = Math.round(pos.current[r].v) + n * turns + jump
      const done = () => {
        pluck(0.7)
        if (!--left) setBusy(false)
      }
      // Three reels, stopping top to bottom.
      const tw = slide(r, to, 1.5 + r * 0.55, 'power4.out')
      if (tw) tw.eventCallback('onComplete', done)
      else done()
    })
  }

  const look = rails.map((rail, r) => rail.items[at[r]])
  const buy = look.filter(canBuy)
  const sum = totals(
    buy.map((p) => ({ slug: p.slug, size: '', qty: 1 })),
    currency,
  )
  // Tops come in sizes. If the one he is wearing is in stock, its size has to be picked first.
  const sized = buy.find((p) => p.sizes?.length)
  const picked = sized?.sizes?.includes(size) ? size : ''
  const add = () => {
    if (sized && !picked) return setAsk(true)
    rip()
    buy.forEach((p) => cart.add(p.slug, p === sized ? picked : p.sizes?.length === 0 ? 'One size' : 'Size to confirm'))
    setSaid(`${buy.length === 1 ? buy[0].name + ' is' : buy.length + ' pieces are'} in your bag.`)
  }

  return (
    <section className="fit" ref={root} data-light={attr(lightFor(look[1]))} data-power="1.35" data-chapter="Fitting room" aria-labelledby="fit-h" id="fitting">
      <H id="fit-h" className="fit-title" data-lit>
        Fitting room
      </H>
      <div className="fit-room" data-tag="Swipe">
        {rails.map((rail, r) => (
          <div key={rail.id} className={`fit-rail fit-${rail.id}`} role="group" aria-label={rail.label}>
            {rail.items.map((p) => (
              <div key={p.slug} className="fit-item" aria-hidden="true">
                <canvas />
              </div>
            ))}
            <Ring way="prev" disabled={busy} onClick={() => step(r, -1)} aria-label={`Previous, ${rail.label.toLowerCase()}`} data-tag="" />
            <Ring way="next" disabled={busy} onClick={() => step(r, 1)} aria-label={`Next, ${rail.label.toLowerCase()}`} data-tag="" />
          </div>
        ))}
      </div>
      <div className="fit-dock">
        <ul aria-live={busy ? 'off' : 'polite'}>
          {look.map((p, r) => (
            <li key={rails[r].id}>
              <A to={`/shop/${p.slug}`}>{p.name}</A>
              <span>
                {price(p, currency)}
                {p.stock !== 'available' && `, ${stockLabel[p.stock].toLowerCase()}`}
              </span>
            </li>
          ))}
        </ul>
        <div className="fit-buy">
          <div className="fit-size" role="group" aria-label={sized ? `Size, ${sized.name}` : 'Size'} data-ask={ask && !picked} hidden={!sized}>
            {sized?.sizes!.map((z, i) => (
              <button
                key={z}
                type="button"
                style={{ '--i': i } as CSSProperties}
                aria-pressed={z === picked}
                disabled={busy}
                onClick={() => {
                  pluck(0.3)
                  setSize(z)
                  setAsk(false)
                }}
              >
                {z}
              </button>
            ))}
          </div>
          <div className="fit-do">
            <button type="button" className="btn" onClick={shuffle} aria-disabled={busy}>
              Shuffle
            </button>
            {buy.length > 0 && (
              <button type="button" className="btn btn-full" onClick={add} disabled={busy}>
                Add {buy.length === look.length ? 'the look' : buy.length === 1 ? 'the one in stock' : 'the two in stock'}, {money(sum.sum, sum.currency)}
              </button>
            )}
          </div>
          <p role="status" className="fit-said">
            {ask && sized && !picked && 'Pick a size for the top first.'}
            {said && (
              <>
                {said}{' '}
                <button type="button" className="link" onClick={openBag}>
                  Open bag
                </button>
              </>
            )}
          </p>
        </div>
      </div>
    </section>
  )
}
