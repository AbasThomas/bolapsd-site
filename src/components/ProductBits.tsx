import { useId, useRef, useState, type CSSProperties } from 'react'
import { canBuy, stockLabel, type Product } from '../data/products'
import { cart, MAX, price } from '../lib/cart'
import { usePrefs } from '../lib/prefs'
import { INSTAGRAM } from '../data/story'
import { useUi } from './ui'
import { A } from './Transition'
import { Cutout, Img } from './Media'
import { attr, backOf, lightFor } from '../lib/light'

export function Tile({ p, big }: { p: Product; big?: boolean }) {
  const { currency } = usePrefs()
  const { quickLook } = useUi()
  const worn = big ? p.images.find((i) => /[MNO]$/.test(i)) : undefined
  const back = backOf(p)
  return (
    <article className={`tile ${big ? 'tile-big' : ''}`} data-glow={attr(lightFor(p))} style={{ '--glow': lightFor(p).map((v) => Math.round(Math.min(1, v * 1.25) * 255)).join(' ') } as CSSProperties}>
      <A to={`/shop/${p.slug}`} className="tile-pic" data-tag="View" aria-label={`${p.name}, ${price(p, currency)}, ${stockLabel[p.stock]}`}>
        {worn ? (
          <Img id={worn} sizes="(min-width: 900px) 50vw, 100vw" alt="" />
        ) : (
          <span className="tile-turn" data-back={!!back}>
            <Cutout id={p.images[0]} width={520} className="is-front" alt="" />
            {back && <Cutout id={back} width={520} className="is-back" alt="" />}
          </span>
        )}
        {p.stock === 'sold-out' && (
          <span className="strip seal" aria-hidden="true">
            Sold out
          </span>
        )}
      </A>
      <div className="tile-info">
        <A to={`/shop/${p.slug}`} tabIndex={-1} aria-hidden="true">
          {p.name}
        </A>
        <span>{price(p, currency)}</span>
        <button type="button" className="link tile-quick" onClick={() => quickLook(p.slug)} aria-label={`Quick look at ${p.name}`}>
          Quick look
        </button>
      </div>
    </article>
  )
}

/** Size, quantity and add to bag. Used by the product page and the quick look. */
export function BuyBox({ p, stage }: { p: Product; stage: () => Element | null }) {
  const id = useId()
  const { seal, openBag } = useUi()
  const oneSize = p.sizes?.length === 0
  const unknown = p.sizes === undefined
  const [size, setSize] = useState(oneSize ? 'One size' : unknown ? 'Size to confirm' : '')
  const [qty, setQty] = useState(1)
  const [state, setState] = useState<'idle' | 'need' | 'done'>('idle')
  const first = useRef<HTMLInputElement>(null)
  const buyable = canBuy(p)

  return (
    <form
      className="buy"
      onSubmit={(e) => {
        e.preventDefault()
        if (!size) {
          setState('need')
          first.current?.focus()
          return
        }
        seal(stage(), p.slug)
        cart.add(p.slug, size, qty)
        setState('done')
      }}
    >
      {!!p.sizes?.length && (
        <fieldset disabled={!buyable} className={`measure ${!buyable ? 'Sizes it came in' : state === 'need' ? 'measure-need' : ''}`}>
          <legend>{!buyable ? 'Sizes it came in' : state === 'need' ? 'Pick a size to continue' : size ? `Size ${size}` : 'Size'}</legend>
          <div className="measure-tape">
            {p.sizes.map((s, i) => (
              <label key={s}>
                <input
                  ref={i === 0 ? first : undefined}
                  type="radio"
                  name={id}
                  value={s}
                  checked={size === s}
                  onChange={() => {
                    setSize(s)
                    setState('idle')
                  }}
                />
                <span>{s}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {unknown && buyable && <p className="note">Sizes for this piece aren’t published. Add it and agree the size with BOLAPSD before you pay.</p>}
      {buyable ? (
        <div className="buy-row">
          <div className="qty" role="group" aria-label="Quantity">
            <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty === 1} aria-label="One less">
              −
            </button>
            <output>{qty}</output>
            <button type="button" onClick={() => setQty((q) => Math.min(MAX, q + 1))} disabled={qty === MAX} aria-label="One more">
              +
            </button>
          </div>
          <button className="btn btn-red" type="submit">
            {state === 'done' ? 'Add another' : 'Add to bag'}
          </button>
        </div>
      ) : (
        <a className="btn" href={INSTAGRAM} target="_blank" rel="noreferrer">
          {p.stock === 'sold-out' ? 'Ask about a restock on Instagram' : 'Ask about this piece on Instagram'}
        </a>
      )}
      <p className="buy-state" role="status">
        {state === 'done' && (
          <>
            Added to bag.{' '}
            <button type="button" className="link" onClick={openBag}>
              Open bag
            </button>
          </>
        )}
      </p>
    </form>
  )
}
