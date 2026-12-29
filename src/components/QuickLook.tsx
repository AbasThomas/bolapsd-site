import { useRef, useState } from 'react'
import { Sheet } from './Sheet'
import { BuyBox } from './ProductBits'
import { Cutout, Img } from './Media'
import { A } from './Transition'
import { bySlug, stockLabel, type Product } from '../data/products'
import { price } from '../lib/cart'
import { usePrefs } from '../lib/prefs'

export function QuickLook({ slug, onClose }: { slug: string | null; onClose: () => void }) {
  // Keep the last product on screen while the sheet slides away.
  const [last, setLast] = useState<string | null>(slug)
  if (slug && slug !== last) setLast(slug)
  const p = bySlug(last ?? undefined)
  return (
    <Sheet open={!!slug} onClose={onClose} label={p ? `Quick look: ${p.name}` : 'Quick look'} className="drawer quick">
      {p && <Inner key={p.slug} p={p} onClose={onClose} />}
    </Sheet>
  )
}

function Inner({ p, onClose }: { p: Product; onClose: () => void }) {
  const stage = useRef<HTMLDivElement>(null)
  const [i, setI] = useState(0)
  const { currency } = usePrefs()
  return (
    <>
      <div className="drawer-head">
        <h2>{p.name}</h2>
        <button type="button" onClick={onClose}>
          Close
        </button>
      </div>
      <div className="quick-stage" ref={stage}>
        <Cutout key={p.images[i]} id={p.images[i]} width={820} />
      </div>
      {p.images.length > 1 && (
        <div className="quick-angles" role="group" aria-label="Angles">
          {p.images.map((id, k) => (
            <button key={id} type="button" aria-pressed={k === i} onClick={() => setI(k)} aria-label={`Angle ${k + 1}`}>
              <Img id={id} sizes="80px" max={320} alt="" />
            </button>
          ))}
        </div>
      )}
      <p className="quick-price">
        <b>{price(p, currency)}</b> <span>{stockLabel[p.stock]}</span>
      </p>
      <BuyBox p={p} stage={() => stage.current} />
      <A to={`/shop/${p.slug}`} className="link" onClick={onClose}>
        See full details
      </A>
    </>
  )
}
