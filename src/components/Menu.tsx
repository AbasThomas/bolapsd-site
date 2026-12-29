import { useState } from 'react'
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
  const [on, setOn] = useState(1)
  const prefs = usePrefs()
  return (
    <Sheet open={open} onClose={onClose} label="Menu" className="menu" exit={520}>
      <div className="menu-screen" aria-hidden="true">
        {open && lines.map((l, i) => <Img key={l.image} id={l.image} sizes="100vw" max={1400} className={i === on ? 'on' : ''} alt="" />)}
      </div>
      <button type="button" className="menu-close" onClick={onClose}>
        Close
      </button>
      <nav className="menu-lines" aria-label="Main">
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
              onClose()
              go(l.to)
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
