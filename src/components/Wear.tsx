import { bySlug } from '../data/products'
import { price } from '../lib/cart'
import { usePrefs } from '../lib/prefs'
import { Cutout } from './Media'
import { A } from './Transition'

/** A piece someone is wearing, as a small tag you can shop from. */
export function Wear({ slug, onClick }: { slug: string; onClick?: () => void }) {
  const p = bySlug(slug)
  const { currency } = usePrefs()
  if (!p) return null
  return (
    <A to={`/shop/${slug}`} className="wear" onClick={onClick} data-tag="">
      <Cutout id={p.images[0]} width={200} alt="" />
      <span>
        <b>{p.name}</b>
        {price(p, currency)}
      </span>
    </A>
  )
}
