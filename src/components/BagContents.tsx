import { A } from './Transition'
import { Cutout } from './Media'
import { cart, MAX, money, totals, useCart } from '../lib/cart'
import { usePrefs } from '../lib/prefs'
import { rip } from '../lib/sound'

export function BagContents({ onNavigate }: { onNavigate?: () => void }) {
  const lines = useCart()
  const { currency: want } = usePrefs()
  const { items, currency, sum, fellBack } = totals(lines, want)
  if (!items.length)
    return (
      <div className="bag-empty">
        <p>Nothing taped up yet.</p>
        <A to="/shop?stock=available" className="btn" onClick={onNavigate}>
          Shop what’s in stock
        </A>
      </div>
    )
  return (
    <div className="bag">
      <ul className="bag-lines">
        {items.map(({ line, product: p }) => (
          <li key={line.slug + line.size} className="bag-line">
            <A to={`/shop/${p.slug}`} className="bag-pic" onClick={onNavigate} aria-label={p.name}>
              <Cutout id={p.images[0]} width={320} alt="" />
              <span className="strip bag-band" aria-hidden="true">
                <i className="strip-marks" />
              </span>
            </A>
            <div className="bag-info">
              <A to={`/shop/${p.slug}`} onClick={onNavigate}>
                {p.name}
              </A>
              <span>{line.size}</span>
              <div className="qty" role="group" aria-label={`Quantity of ${p.name}`}>
                <button type="button" onClick={() => cart.setQty(line, line.qty - 1)} aria-label="One less">
                  −
                </button>
                <output>{line.qty}</output>
                <button type="button" onClick={() => cart.setQty(line, line.qty + 1)} disabled={line.qty >= MAX} aria-label="One more">
                  +
                </button>
              </div>
            </div>
            <div className="bag-end">
              <b>{money((currency === 'NGN' ? p.ngn! : p.usd!) * line.qty, currency)}</b>
              <button
                type="button"
                className="link"
                onClick={() => {
                  rip(0.2)
                  cart.setQty(line, 0)
                }}
              >
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
      <div className="bag-sum">
        <p>
          <span>Subtotal</span>
          <b>{money(sum, currency)}</b>
        </p>
        <small>
          {fellBack && 'Shown in dollars because some of these pieces have no published naira price. '}
          Delivery is not included. BOLAPSD has not published its delivery rates.
        </small>
        <A to="/checkout" className="btn btn-full" onClick={onNavigate}>
          Checkout
        </A>
      </div>
    </div>
  )
}
