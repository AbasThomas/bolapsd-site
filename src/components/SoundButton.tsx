import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { lamp, tide } from '../lib/sound'
import { setPrefs, usePrefs } from '../lib/prefs'

/** Always in the corner. Says what it does until the visitor starts to scroll. */
export function SoundButton() {
  const { sound } = usePrefs()
  const [open, setOpen] = useState(true)
  const home = useLocation().pathname === '/'
  useEffect(() => {
    tide()
    if (!sound) return
    // A browser only lets sound start after a press, so a returning visitor's first one wakes it.
    const wake = () => tide()
    addEventListener('pointerdown', wake, { once: true })
    return () => removeEventListener('pointerdown', wake)
  }, [sound])
  useEffect(() => {
    const on = () => {
      if (scrollY > innerHeight * 0.6) setOpen(false)
    }
    addEventListener('scroll', on, { passive: true })
    return () => removeEventListener('scroll', on)
  }, [])
  return (
    <button
      type="button"
      className="sound"
      data-on={sound}
      data-open={open && !sound && home}
      aria-label={sound ? 'Mute' : 'Unmute'}
      onClick={() => {
        setPrefs({ sound: !sound })
        setOpen(false)
        if (!sound) lamp([0.7, 0.03, 0.06])
      }}
    >
      <span aria-hidden="true">Unmute</span>
      <i aria-hidden="true">
        {sound ? (
          <>
            <b />
            <b />
            <b />
            <b />
          </>
        ) : (
          <svg viewBox="0 0 24 24">
            <path d="M4 9.5v5h3.500L12 18.500v-13L7.500 9.500Z" />
            <path d="m16 9.500 5 5m0-5-5 5" />
          </svg>
        )}
      </i>
    </button>
  )
}
