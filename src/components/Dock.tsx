import { useLocation } from 'react-router'
import { A } from './Transition'
import { useUi } from './ui'
import { count, useCart } from '../lib/cart'

/** Phones: the way round the site, under the thumb and beside the sound button. */
export function Dock() {
  const { openMenu, openBag } = useUi()
  const n = count(useCart())
  const { pathname } = useLocation()
  const here = (to: string) => (pathname.startsWith(to) ? 'page' : undefined)
  return (
    <nav className="dock" aria-label="Quick links">
      <A to="/shop" aria-current={here('/shop')}>
        Shop
      </A>
      <A to="/fitting" aria-current={here('/fitting')} aria-label="Fitting room">
        Fitting
      </A>
      <button type="button" onClick={openMenu}>
        Menu
      </button>
      <button type="button" onClick={openBag} data-bag aria-current={here('/bag')} aria-label={`Bag, ${n} ${n === 1 ? 'item' : 'items'}`}>
        Bag{n > 0 && <b key={n}>{n}</b>}
      </button>
    </nav>
  )
}
