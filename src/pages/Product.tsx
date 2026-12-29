import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { useParams } from 'react-router'
import { bySlug, canBuy, products, related, stockLabel, type Product as P } from '../data/products'
import { dropSeries, getAsset, mediaUrl, type AssetId } from '../data/assets'
import { price } from '../lib/cart'
import { usePrefs } from '../lib/prefs'
import { lenis } from '../lib/scroll'
import { INSTAGRAM } from '../data/story'
import { useSeo } from '../lib/seo'
import { attr, backOf, lightFor } from '../lib/light'
import { Cutout, Img } from '../components/Media'
import { Turntable } from '../components/Turntable'
import { BuyBox, Tile } from '../components/ProductBits'
import { A } from '../components/Transition'
import { Poster } from '../components/Poster'
import { Tour } from '../components/Tour'
import Lost from './Lost'

export default function Product() {
  const { slug } = useParams()
  const p = bySlug(slug)
  return p ? <Page key={p.slug} p={p} /> : <Lost />
}

/* Tops the fitting room can dress him in. */
const fits = new Set(['division-jersey', 'red-league-polo', 'green-league-polo', 'league-tracksuit-jacket', 'eagle-stripe-jersey', 'black-league-polo', 'core-logo-tee', 'blue-league-polo', 'white-league-polo', 'after-image-tee', 'tank-top-black', 'velocity-red-line-tee'])
const isWorn = (i: AssetId) => /[MNO]$/.test(i) || /^(summer|locker|tape)/.test(i)

function Page({ p }: { p: P }) {
  const { currency } = usePrefs()
  const extra = dropSeries(p.slug)
  const shots: { key: string; id?: AssetId; url?: string }[] = [...p.images.map((id) => ({ key: id, id })), ...extra.map((url) => ({ key: url, url }))]
  const [i, setI] = useState(0)
  const [zoom, setZoom] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  const swipe = useRef<number | null>(null)
  const worn = p.images.filter((id) => isWorn(id) && id !== p.images[0])
  const back = backOf(p)
  const turns = !isWorn(p.images[0]) && !/^(mature|cap)/.test(p.images[0])
  const [side, setSide] = useState(0)
  const shot = shots[i]
  const onTable = turns && !zoom && (i === 0 || (!!back && shot.id === back))
  const step = (d: number) => {
    setZoom(false)
    setI((v) => (v + d + shots.length) % shots.length)
  }
  const pick = (k: number) => {
    setZoom(false)
    setI(k)
    if (k === 0) setSide(0)
    else if (shots[k].id === back) setSide(1)
  }

  useSeo(
    `${p.name} | bolapsd`,
    `${p.name} in ${p.colour.toLowerCase()} by BOLAPSD. ${p.details?.slice(0, 3).join(', ') ?? stockLabel[p.stock]}.`,
    mediaUrl(p.images[0], 1200),
    {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: `BOLAPSD ${p.name}`,
      brand: { '@type': 'Brand', name: 'BOLAPSD' },
      color: p.colour,
      image: p.images.map((id) => mediaUrl(id, 1400)),
      ...(p.usd && p.stock !== 'unconfirmed'
        ? { offers: { '@type': 'Offer', price: p.usd, priceCurrency: 'USD', availability: `https://schema.org/${canBuy(p) ? 'InStock' : 'OutOfStock'}` } }
        : {}),
    },
  )

  const pan = (e: PointerEvent) => {
    if (!zoom) return
    const r = stage.current!.getBoundingClientRect()
    stage.current!.style.setProperty('--ox', ((e.clientX - r.left) / r.width) * 100 + '%')
    stage.current!.style.setProperty('--oy', ((e.clientY - r.top) / r.height) * 100 + '%')
  }

  // Once the buying controls have scrolled away, a small bar keeps them within reach.
  const [far, setFar] = useState(false)
  useEffect(() => {
    const dock = document.querySelector('.prod-dock')!
    const end = document.querySelector('.onward')!
    const seen = new Set<Element>([dock])
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)))
      setFar(!seen.size && scrollY > innerHeight * 0.5)
    })
    io.observe(dock)
    io.observe(end)
    return () => io.disconnect()
  }, [])
  const up = () => {
    const l = lenis()
    if (l) l.scrollTo(0, { duration: 1.2 })
    else scrollTo({ top: 0 })
  }
  const after = products[(products.indexOf(p) + 1) % products.length]

  return (
    <main id="main" className="prod" data-kind={p.category}>
      <section className="prod-top" data-light={attr(lightFor(p))} data-power="1.45" aria-label={p.name}>
        <Poster text={p.name} className="prod-word" tall={0.6} />
        <div
          className="prod-stage"
          ref={stage}
          data-zoom={zoom}
          data-table={onTable}
          data-tag={onTable ? (back ? 'Turn' : 'Zoom') : zoom ? '' : 'Zoom'}
          onPointerMove={pan}
          onPointerDown={(e) => (swipe.current = e.clientX)}
          onPointerUp={(e) => {
            const d = e.clientX - (swipe.current ?? e.clientX)
            swipe.current = null
            if (Math.abs(d) > 45 && shots.length > 1 && !zoom && !onTable) step(d < 0 ? 1 : -1)
            else if (Math.abs(d) < 6) {
              pan(e)
              setZoom((z) => !z)
            }
          }}
        >
          {onTable ? (
            <Turntable
              front={p.images[0]}
              back={back}
              side={side}
              name={p.name}
              small={p.category === 'accessories'}
              onSide={(n) => {
                setSide(n)
                setI(n ? shots.findIndex((x) => x.id === back) : 0)
              }}
            />
          ) : shot.id ? (
            <Cutout key={shot.key} id={shot.id} width={1500} className="prod-shot" />
          ) : (
            <img key={shot.key} src={shot.url} alt={p.name} draggable={false} className="prod-shot" />
          )}
        </div>
        {shots.length > 1 && (
          <div className="prod-angles" role="group" aria-label="Angles">
            {shots.map((s, k) => (
              <button key={s.key} type="button" aria-pressed={k === i} aria-label={s.id ? getAsset(s.id).alt : `Photograph ${k + 1}`} onClick={() => pick(k)}>
                {s.id ? <Cutout id={s.id} width={200} alt="" /> : <img src={s.url} alt="" />}
              </button>
            ))}
          </div>
        )}
        <div className="prod-dock">
          <div className="prod-id">
            <h1>{p.name}</h1>
            <p>
              <b>{price(p, currency)}</b>
              <span>{stockLabel[p.stock]}</span>
            </p>
          </div>
          <BuyBox p={p} stage={() => stage.current} />
        </div>
      </section>

      <Tour p={p} />

      {worn.length > 0 && (
        <section className={`worn worn-${Math.min(3, worn.length)}`} aria-label="Worn">
          {worn.slice(0, 3).map((id) => (
            <Img key={id} id={id} sizes={worn.length > 1 ? '(min-width: 900px) 50vw, 100vw' : '100vw'} />
          ))}
        </section>
      )}

      <section className="know" data-chart={!!p.chart} data-light={attr(lightFor(p))} data-power="0.9" aria-label="Before you buy">
        {fits.has(p.slug) && (
          <A to={`/fitting?body=${p.slug}`} className="know-fit" data-tag="Open">
            <span className="know-pic">
              <Cutout id={p.images[0]} width={640} alt="" />
            </span>
            <strong>Try it in the fitting room</strong>
          </A>
        )}
        <div className="know-list">
          {p.chart && (
            <div className="chart">
              <h2>Size chart</h2>
              <table>
                <thead>
                  <tr>
                    {p.chart.cols.map((c) => (
                      <th key={c} scope="col">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {p.chart.rows.map((r) => (
                    <tr key={r[0]}>
                      {r.map((c, k) => (k ? <td key={k}>{c}</td> : <th key={k} scope="row">{c}</th>))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <small>BOLAPSD’s chart doesn’t state its unit.</small>
            </div>
          )}
          <a className="link" href={p.source} target="_blank" rel="noreferrer">
            Original listing on bolapsd.xyz
          </a>
        </div>
      </section>

      <section className="next" aria-labelledby="next-h">
        <h2 id="next-h" data-lit>
          Goes with it
        </h2>
        <div className="grid">
          {related(p).map((r) => (
            <Tile key={r.slug} p={r} />
          ))}
        </div>
      </section>

      <A to={`/shop/${after.slug}`} className="onward" data-light={attr(lightFor(after))} data-power="1.5" data-tag="Next">
        <span className="sr">Next piece: {after.name}</span>
        <Poster text={after.name} tall={0.6} />
        <Cutout id={after.images[0]} width={820} alt="" />
      </A>

      <div className="minibar" data-on={far} inert={!far}>
        <span>
          <b>{p.name}</b>
          {price(p, currency)}
        </span>
        {canBuy(p) ? (
          <button type="button" className="btn btn-full" onClick={up}>
            {p.sizes?.length ? 'Pick a size' : 'Get it'}
          </button>
        ) : (
          <a className="btn" href={INSTAGRAM} target="_blank" rel="noreferrer">
            {p.stock === 'sold-out' ? 'Ask about a restock' : 'Ask about it'}
          </a>
        )}
      </div>
    </main>
  )
}
