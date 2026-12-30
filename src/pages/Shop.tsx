import { useEffect, useMemo, useRef } from 'react'
import { useSearchParams } from 'react-router'
import { categories, products, type Product } from '../data/products'
import { Tile } from '../components/ProductBits'
import { lightFor } from '../lib/light'
import { useSeo } from '../lib/seo'
import { Title } from '../components/Title'
import { setPrefs, usePrefs } from '../lib/prefs'

const sorts = {
  edit: 'Our order',
  low: 'Price, low to high',
  high: 'Price, high to low',
  name: 'Name',
} as const
type Sort = keyof typeof sorts

const BIG = new Set(['green-league-polo', 'blue-league-polo'])

export default function Shop() {
  const [q, setQ] = useSearchParams()
  const { currency } = usePrefs()
  const cat = q.get('c') ?? 'all'
  const stock = q.get('stock') === 'available'
  const sort = (q.get('sort') as Sort) in sorts ? (q.get('sort') as Sort) : 'edit'
  useSeo('Shop | bolapsd', 'League polos, jerseys, tracksuits, Emberline, Sweat and accessories by BOLAPSD.')

  // On a phone the row of categories scrolls; keep the chosen one in view.
  const cats = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const row = cats.current!
    const b = row.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (b) row.scrollTo({ left: b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' })
  }, [cat])

  const set = (k: string, v: string | null) => {
    const n = new URLSearchParams(q)
    if (v) n.set(k, v)
    else n.delete(k)
    setQ(n, { replace: true, preventScrollReset: true })
  }

  const list = useMemo(() => {
    const l = products.filter((p) => (cat === 'all' || (cat === 'new' ? p.isNew : p.category === cat)) && (!stock || p.stock === 'available'))
    // Pieces with no published price always go last.
    const by = (d: 1 | -1) => (a: Product, b: Product) => (a.usd ?? Infinity * d) === (b.usd ?? Infinity * d) ? 0 : a.usd === undefined ? 1 : b.usd === undefined ? -1 : (a.usd - b.usd) * d
    if (sort === 'low') return [...l].sort(by(1))
    if (sort === 'high') return [...l].sort(by(-1))
    if (sort === 'name') return [...l].sort((a, b) => a.name.localeCompare(b.name))
    return l
  }, [cat, stock, sort])

  const title = cat === 'all' ? 'Shop' : cat === 'new' ? 'New' : (categories.find((c) => c.id === cat)?.label ?? 'Shop')
  const editorial = sort === 'edit' && !stock && (cat === 'all' || cat === 'polos')

  return (
    <main id="main" className="shop" data-light={(cat === 'all' || !list[0] ? [0.7, 0.03, 0.06] : lightFor(list[0])).join(' ')} data-power="0.75">
      <Title text={title} key={title} />
      <div className="shop-bar">
        <div className="shop-cats seg" ref={cats} role="group" aria-label="Category">
          {[{ id: 'all', label: 'All' }, { id: 'new', label: 'New' }, ...categories].map((c) => (
            <button key={c.id} type="button" aria-pressed={cat === c.id} onClick={() => set('c', c.id === 'all' ? null : c.id)}>
              {c.label}
            </button>
          ))}
        </div>
        <div className="shop-tools">
          <label className="tick">
            <input type="checkbox" checked={stock} onChange={(e) => set('stock', e.target.checked ? 'available' : null)} />
            In stock only
          </label>
          <label className="pick">
            <span className="sr">Sort</span>
            <select value={sort} onChange={(e) => set('sort', e.target.value === 'edit' ? null : e.target.value)}>
              {Object.entries(sorts).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="link" onClick={() => setPrefs({ currency: currency === 'NGN' ? 'USD' : 'NGN' })}>
            {currency === 'NGN' ? 'Show dollars' : 'Show naira'}
          </button>
        </div>
      </div>
      <p className="sr" role="status">
        {list.length} pieces
      </p>
      {list.length ? (
        <div className="grid">
          {list.map((p) => (
            <Tile key={p.slug} p={p} big={editorial && BIG.has(p.slug)} />
          ))}
        </div>
      ) : (
        <div className="shop-none">
          <p>Nothing in {title} was in stock when the store was last open.</p>
          <button type="button" className="btn" onClick={() => set('stock', null)}>
            Show sold-out pieces too
          </button>
        </div>
      )}
      {currency === 'NGN' && <p className="shop-foot">Naira prices are shown where BOLAPSD published one. Otherwise you’ll see the published dollar price. Nothing is converted.</p>}
    </main>
  )
}
