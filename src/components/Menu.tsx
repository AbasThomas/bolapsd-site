import { useRef, useState, type PointerEvent } from 'react'
import { useLocation } from 'react-router'
import { pluck } from '../lib/sound'
import { Sheet } from './Sheet'
import { useGo } from './Transition'
import { Img } from './Media'
import type { AssetId } from '../data/assets'
import { INSTAGRAM } from '../data/story'
import { setPrefs, usePrefs } from '../lib/prefs'

const lines: { to: string; label: string; image: AssetId }[] = [
  { to: '/', label: 'Home', image: 'tape' },
  { to: '/shop', label: 'Shop', image: 'greenM' },
  { to: '/fitting', label: 'Fitting room', image: 'eagleM' },
  { to: '/lookbook', label: 'Lookbook', image: 'locker6' },
  { to: '/forever', label: 'Forever', image: 'crowd' },
  { to: '/bag', label: 'Bag', image: 'belt1' },
]

/** Five words in the dark. The one you reach for stretches and its picture is projected behind. */
export function Menu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const go = useGo()
  const { pathname } = useLocation()
  const [on, setOn] = useState(1)
  // Opens on the page you are looking at.
  const [was, setWas] = useState(open)
  if (open !== was) {
    setWas(open)
    if (open) setOn(Math.max(0, lines.findIndex((l) => l.to !== '/' && pathname.startsWith(l.to))))
  }
  /** Touch: run a finger down the list, let go on the one you want. */
  const slide = useRef<{ from: number; at: number; moved: boolean } | null>(null)
  const over = (e: PointerEvent) => {
    const a = (document.elementFromPoint(e.clientX, e.clientY) ?? document.body).closest('.menu-lines a') ?? document.elementFromPoint(innerWidth * 0.12, e.clientY)?.closest('.menu-lines a')
    return a ? Array.from(a.parentElement!.children).indexOf(a) : -1
  }
  const leave = (to: string) => {
    onClose()
    go(to)
  }
  const prefs = usePrefs()
  return (
    <Sheet open={open} onClose={onClose} label="Menu" className="menu" exit={520}>
      <div className="menu-screen" aria-hidden="true">
        {open && lines.map((l, i) => <Img key={l.image} id={l.image} sizes="100vw" max={1400} className={i === on ? 'on' : ''} alt="" />)}
      </div>
      <button type="button" className="menu-close" onClick={onClose}>
        Close
      </button>
      <nav
        className="menu-lines"
        aria-label="Main"
        onPointerDown={(e) => {
          if (e.pointerType === 'mouse') return
          const i = over(e)
          slide.current = { from: e.clientY, at: i, moved: false }
          if (i >= 0) setOn(i)
        }}
        onPointerMove={(e) => {
          const s = slide.current
          if (!s) return
          if (Math.abs(e.clientY - s.from) > 12) s.moved = true
          const i = over(e)
          if (i < 0 || i === s.at) return
          s.at = i
          pluck(0.25)
          setOn(i)
        }}
        onPointerUp={(e) => {
          const s = slide.current
          slide.current = null
          // A plain tap is left to the link itself.
          if (s?.moved && over(e) >= 0) leave(lines[s.at].to)
        }}
        onPointerCancel={() => (slide.current = null)}
        onClickCapture={(e) => slide.current?.moved && e.preventDefault()}
      >
        {lines.map((l, i) => (
          <a
            key={l.to}
            href={l.to}
            data-on={i === on}
            style={{ '--i': i } as React.CSSProperties}
            onPointerEnter={(e) => e.pointerType === 'mouse' && setOn(i)}
            onFocus={() => setOn(i)}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey) return
              e.preventDefault()
              leave(l.to)
            }}
          >
            <span>{l.label}</span>
          </a>
        ))}
      </nav>
      <div className="menu-foot">
        <button type="button" onClick={() => setPrefs({ currency: prefs.currency === 'NGN' ? 'USD' : 'NGN' })}>
          Prices in {prefs.currency === 'NGN' ? 'naira' : 'US dollars'}
        </button>
        <button type="button" aria-pressed={prefs.sound} onClick={() => setPrefs({ sound: !prefs.sound })}>
          Sound {prefs.sound ? 'on' : 'off'}
        </button>
        <button type="button" aria-pressed={!prefs.still} onClick={() => setPrefs({ still: !prefs.still })}>
          Motion {prefs.still ? 'off' : 'on'}
        </button>
        <a href={INSTAGRAM} target="_blank" rel="noreferrer">
          Instagram
        </a>
      </div>
    </Sheet>
  )
}
