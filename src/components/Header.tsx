import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { A } from './Transition'
import { official, STORE } from '../lib/official'
import { useUi } from './ui'
import { count, useCart } from '../lib/cart'

/** Steps out of the picture while you scroll down, returns as soon as you scroll up. */
export function Header() {
  const { openMenu, openBag } = useUi()
  const n = count(useCart())
  const { pathname } = useLocation()
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    let last = scrollY
    const on = () => {
      const y = scrollY
      if (Math.abs(y - last) < 6) return
      ref.current?.classList.toggle('away', y > last && y > 160)
      last = y
    }
    addEventListener('scroll', on, { passive: true })
    return () => removeEventListener('scroll', on)
  }, [])
  useEffect(() => ref.current?.classList.remove('away'), [pathname, n])
  return (
    <header className="head" ref={ref}>
      <div className="head-home">
        <A to="/" className="head-logo" aria-label="bolapsd, home">
          <i className="mark" />
        </A>
        {!official && (
          <a href={STORE} target="_blank" rel="noreferrer" className="head-concept" title="This is a concept. The real store is at bolapsd.xyz">
            Concept
          </a>
        )}
      </div>
      <nav className="head-nav" aria-label="Quick links">
        <A to="/shop" aria-current={pathname.startsWith('/shop') ? 'page' : undefined}>
          Shop
        </A>
        <button type="button" onClick={openMenu}>
          Menu
        </button>
        <button type="button" onClick={openBag} id="bag-button" className="head-bag" aria-label={`Bag, ${n} ${n === 1 ? 'item' : 'items'}`}>
          Bag <b>{n}</b>
        </button>
      </nav>
    </header>
  )
}
