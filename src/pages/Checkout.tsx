import { useState, type FormEvent } from 'react'
import { useSeo } from '../lib/seo'
import { Title } from '../components/Title'
import { cart, money, totals, useCart } from '../lib/cart'
import { usePrefs } from '../lib/prefs'
import { official, STORE } from '../lib/official'
import { pay, paymentsReady } from '../lib/paystack'
import { INSTAGRAM } from '../data/story'
import { Cutout } from '../components/Media'
import { A } from '../components/Transition'

type Field = { id: string; label: string; type?: string; auto: string; wide?: boolean; optional?: boolean; check?: (v: string) => string | null }
const need = (what: string) => (v: string) => (v.trim() ? null : `Enter ${what}`)

const contact: Field[] = [
  { id: 'name', label: 'Full name', auto: 'name', wide: true, check: need('your name') },
  { id: 'email', label: 'Email', type: 'email', auto: 'email', check: (v) => (/^\S+@\S+\.\S{2,}$/.test(v.trim()) ? null : 'Enter an email like name@example.com') },
  { id: 'phone', label: 'Phone', type: 'tel', auto: 'tel', check: (v) => (v.replace(/\D/g, '').length >= 8 ? null : 'Enter a phone number with its area or country code') },
]
const address: Field[] = [
  { id: 'line', label: 'Street address', auto: 'street-address', wide: true, check: need('your street address') },
  { id: 'city', label: 'City', auto: 'address-level2', check: need('your city') },
  { id: 'state', label: 'State or region', auto: 'address-level1', check: need('your state or region') },
  { id: 'country', label: 'Country', auto: 'country-name', check: need('your country') },
  { id: 'post', label: 'Postcode', auto: 'postal-code', optional: true },
]
const all = [...contact, ...address]

export default function Checkout() {
  useSeo('Checkout | bolapsd', 'Check out your BOLAPSD bag.')
  const lines = useCart()
  const { currency: want } = usePrefs()
  const { items, currency, sum } = totals(lines, want)
  const [v, setV] = useState<Record<string, string>>({ country: 'Nigeria' })
  const [err, setErr] = useState<Record<string, string | null>>({})
  const [state, setState] = useState<{ kind: 'edit' | 'busy' | 'ready' | 'paid' | 'fail'; msg?: string }>({ kind: 'edit' })
  const [copied, setCopied] = useState('')

  const ok = (fs: Field[]) => fs.every((f) => !f.check || !f.check(v[f.id] ?? ''))
  const done = (ok(contact) ? 1 : 0) + (ok(address) ? 1 : 0) + (state.kind === 'ready' || state.kind === 'paid' ? 1 : 0)

  const summary = () =>
    [
      'BOLAPSD order request',
      ...items.map(({ line, product }) => `${line.qty} x ${product.name}, ${line.size}`),
      `Subtotal ${money(sum, currency)}, delivery not included`,
      '',
      `${v.name}, ${v.email}, ${v.phone}`,
      [v.line, v.city, v.state, v.post, v.country].filter(Boolean).join(', '),
    ].join('\n')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const errs = Object.fromEntries(all.map((f) => [f.id, f.check?.(v[f.id] ?? '') ?? null]))
    setErr(errs)
    const bad = all.find((f) => errs[f.id])
    if (bad) {
      document.getElementById(bad.id)?.focus()
      return
    }
    if (!paymentsReady) {
      setState({ kind: 'ready' })
      return
    }
    setState({ kind: 'busy' })
    try {
      const ref = await pay({
        email: v.email.trim(),
        amount: sum,
        currency,
        metadata: { name: v.name, phone: v.phone, address: [v.line, v.city, v.state, v.post, v.country].filter(Boolean).join(', '), lines },
      })
      if (!ref) return setState({ kind: 'edit', msg: 'Payment window closed. You haven’t been charged.' })
      cart.clear()
      setState({ kind: 'paid', msg: ref })
    } catch (x) {
      setState({ kind: 'fail', msg: x instanceof Error ? x.message : 'The payment could not start.' })
    }
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(summary())
      setCopied('Copied. Paste it into a message to BOLAPSD.')
    } catch {
      setCopied('Your browser blocked copying. Select the text above and copy it.')
    }
  }

  if (state.kind === 'paid')
    return (
      <main id="main" className="check-page" data-light="0.7 0.03 0.06" data-power="0.7">
        <Title text="Sealed" />
        <p className="check-lead">
          Paystack accepted your payment. Reference <b>{state.msg}</b>. Keep it: BOLAPSD will confirm the order once the payment is verified.
        </p>
        <A to="/shop" className="btn">
          Back to the shop
        </A>
      </main>
    )
  if (!items.length)
    return (
      <main id="main" className="check-page" data-light="0.7 0.03 0.06" data-power="0.7">
        <Title text="Checkout" />
        <p className="check-lead">Your bag is empty, so there’s nothing to check out yet.</p>
        <A to="/shop?stock=available" className="btn">
          Shop what’s in stock
        </A>
      </main>
    )

  // A concept has no business asking for anyone's name and address.
  if (!official)
    return (
      <main id="main" className="check-page" data-light="0.7 0.03 0.06" data-power="0.7">
        <Title text="Checkout" />
        <p className="check-lead">This site is a concept made for BOLAPSD, so it can’t take orders. To buy a piece, go to the real store.</p>
        <div className="check-out">
          <a className="btn btn-full" href={STORE} target="_blank" rel="noreferrer">
            Go to bolapsd.xyz
          </a>
          <A to="/bag" className="btn">
            Back to the bag
          </A>
        </div>
      </main>
    )

  const field = (f: Field) => (
    <div key={f.id} className={`field ${f.wide ? 'wide' : ''}`}>
      <label htmlFor={f.id}>
        {f.label}
        {f.optional && <span> (optional)</span>}
      </label>
      <input
        id={f.id}
        name={f.id}
        type={f.type ?? 'text'}
        autoComplete={f.auto}
        value={v[f.id] ?? ''}
        aria-invalid={!!err[f.id]}
        aria-describedby={err[f.id] ? f.id + '-e' : undefined}
        onChange={(e) => {
          setV({ ...v, [f.id]: e.target.value })
          if (err[f.id]) setErr({ ...err, [f.id]: f.check?.(e.target.value) ?? null })
          if (state.kind !== 'edit') setState({ kind: 'edit' })
        }}
        onBlur={(e) => e.target.value && setErr({ ...err, [f.id]: f.check?.(e.target.value) ?? null })}
      />
      {err[f.id] && (
        <p className="field-err" id={f.id + '-e'}>
          {err[f.id]}
        </p>
      )}
    </div>
  )

  return (
    <main id="main" className="check-page" data-light="0.7 0.03 0.06" data-power="0.7">
      <Title text="Checkout" />
      <div className="check-seal" aria-hidden="true">
        <span className="strip" style={{ clipPath: `inset(0 ${100 - (done / 3) * 100}% 0 0)` }}>
          <i className="strip-marks" />
        </span>
      </div>
      <form className="check" onSubmit={(e) => void submit(e)} noValidate>
        <div className="check-form">
          <fieldset>
            <legend>Contact</legend>
            <div className="fields">{contact.map(field)}</div>
          </fieldset>
          <fieldset>
            <legend>Delivery</legend>
            <div className="fields">{address.map(field)}</div>
          </fieldset>
        </div>
        <aside className="check-sum" aria-label="Order">
          <ul>
            {items.map(({ line, product: p }) => (
              <li key={line.slug + line.size}>
                <Cutout id={p.images[0]} width={320} alt="" />
                <span>
                  {p.name}
                  <small>
                    {line.size}, {line.qty}
                  </small>
                </span>
                <b>{money((currency === 'NGN' ? p.ngn! : p.usd!) * line.qty, currency)}</b>
              </li>
            ))}
          </ul>
          <p className="check-total">
            <span>Subtotal</span>
            <b>{money(sum, currency)}</b>
          </p>
          <small>Delivery is not included. BOLAPSD has not published its delivery rates.</small>
          {state.kind !== 'ready' && (
            <button type="submit" className="btn btn-full" disabled={state.kind === 'busy'}>
              {state.kind === 'busy' ? 'Opening Paystack' : paymentsReady ? `Pay ${money(sum, currency)}` : 'Prepare order'}
            </button>
          )}
          <div role="status">
            {state.msg && state.kind !== 'ready' && <p className="field-err">{state.msg}</p>}
            {state.kind === 'ready' && (
              <div className="check-ready">
                <h2>Nothing has been charged</h2>
                <p>Online payment isn’t connected on this site yet, so no order has been placed. Send this summary to BOLAPSD to arrange it.</p>
                <pre>{summary()}</pre>
                <button type="button" className="btn btn-full" onClick={() => void copy()}>
                  Copy summary
                </button>
                <a className="btn" href={INSTAGRAM} target="_blank" rel="noreferrer">
                  Message on Instagram
                </a>
                {copied && <p>{copied}</p>}
              </div>
            )}
          </div>
        </aside>
      </form>
    </main>
  )
}
