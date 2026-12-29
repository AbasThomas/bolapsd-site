import { useEffect, useRef } from 'react'
import { A } from './Transition'
import { TapeLine } from './TapeLine'
import { INSTAGRAM } from '../data/story'
import { setPrefs, usePrefs } from '../lib/prefs'
import { official, STORE } from '../lib/official'
import { useUi } from './ui'

/** End credits. The name is unlit until your light finds it. */
export function Footer() {
  const prefs = usePrefs()
  const { openMenu } = useUi()
  const mark = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = mark.current!
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      if (r.top > innerHeight || r.bottom < 0) return
      el.style.setProperty('--x', e.clientX - r.left + 'px')
      el.style.setProperty('--y', e.clientY - r.top + 'px')
    }
    addEventListener('pointermove', move, { passive: true })
    return () => removeEventListener('pointermove', move)
  }, [])
  return (
    <footer className="foot" data-light="0.7 0.03 0.06" data-power="1.5">
      <div className="foot-tape">
        <TapeLine thick={52} speed={30} ends={(w, h) => [-40, h * 0.7, w + 40, h * 0.34]} onPull={openMenu} pullLabel="Pull the tape to open the menu" />
      </div>
      <div className="foot-grid">
        <nav aria-label="Footer">
          <A to="/shop">Shop</A>
          <A to="/fitting">Fitting room</A>
          <A to="/lookbook">Lookbook</A>
          <A to="/forever">Forever</A>
          <A to="/bag">Bag</A>
        </nav>
        <nav aria-label="Elsewhere">
          <a href={INSTAGRAM} target="_blank" rel="noreferrer">
            Instagram
          </a>
          <a href="https://www.youtube.com/watch?v=9DQqVaCQGMk" target="_blank" rel="noreferrer">
            BOLAPSD TV
          </a>
          <a href="https://bolapsd.xyz/" target="_blank" rel="noreferrer">
            bolapsd.xyz
          </a>
        </nav>
        <div className="foot-prefs">
          <button type="button" onClick={() => setPrefs({ currency: prefs.currency === 'NGN' ? 'USD' : 'NGN' })}>
            Prices in {prefs.currency === 'NGN' ? 'naira' : 'US dollars'}
          </button>
          <button type="button" onClick={() => setPrefs({ sound: !prefs.sound })} aria-pressed={prefs.sound}>
            Sound {prefs.sound ? 'on' : 'off'}
          </button>
          <button type="button" onClick={() => setPrefs({ still: !prefs.still })} aria-pressed={!prefs.still}>
            Motion {prefs.still ? 'off' : 'on'}
          </button>
        </div>
      </div>
      {!official && (
        <p className="foot-concept">
          This is an unofficial concept made for BOLAPSD. Nothing is sold here. The real store is{' '}
          <a href={STORE} className="link" target="_blank" rel="noreferrer">
            bolapsd.xyz
          </a>
          .
        </p>
      )}
      <div className="foot-mark" ref={mark} role="img" aria-label="bolapsd" />
    </footer>
  )
}
