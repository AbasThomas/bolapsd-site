import { useSyncExternalStore } from 'react'
import { bySlug, canBuy, type Product } from '../data/products'
import type { Currency } from './prefs'

export type Line = { slug: string; size: string; qty: number }
const KEY = 'bolapsd.bag'
export const MAX = 5

const load = (): Line[] => {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]') as Line[]
    // Drop anything that has since sold out or left the catalogue.
    return raw.filter((l) => {
      const p = bySlug(l.slug)
      return p && canBuy(p) && l.qty > 0
    })
  } catch {
    return []
  }
}

let lines: Line[] = load()
const subs = new Set<() => void>()
const commit = (next: Line[]) => {
  lines = next
  try {
    localStorage.setItem(KEY, JSON.stringify(lines))
  } catch {
    /* private mode */
  }
  subs.forEach((f) => f())
}

export const cart = {
  add(slug: string, size: string, qty = 1) {
    const hit = lines.find((l) => l.slug === slug && l.size === size)
    commit(
      hit
        ? lines.map((l) => (l === hit ? { ...l, qty: Math.min(MAX, l.qty + qty) } : l))
        : [...lines, { slug, size, qty: Math.min(MAX, qty) }],
    )
  },
  setQty(line: Line, qty: number) {
    commit(
      qty < 1
        ? lines.filter((l) => !(l.slug === line.slug && l.size === line.size))
        : lines.map((l) => (l.slug === line.slug && l.size === line.size ? { ...l, qty: Math.min(MAX, qty) } : l)),
    )
  },
  clear: () => commit([]),
}

export const useCart = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    () => lines,
  )
export const count = (ls: Line[]) => ls.reduce((n, l) => n + l.qty, 0)

const fmt = {
  NGN: new Intl.NumberFormat('en-NG', { maximumFractionDigits: 0 }),
  USD: new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }),
}
export const money = (v: number, c: Currency) => (c === 'NGN' ? '₦' : '$') + fmt[c].format(v)

/** Shows the price in the chosen currency, or in the one BOLAPSD published. Never converts. */
export function price(p: Product, c: Currency): string {
  if (c === 'NGN' && p.ngn) return money(p.ngn, 'NGN')
  if (p.usd) return money(p.usd, 'USD')
  return 'Price not published'
}

/** One currency for the whole bag: naira only if every line has a published naira price. */
export function totals(ls: Line[], want: Currency) {
  const items = ls.map((l) => ({ line: l, product: bySlug(l.slug)! }))
  const currency: Currency = want === 'NGN' && items.every((i) => i.product.ngn) ? 'NGN' : 'USD'
  const sum = items.reduce((n, i) => n + (currency === 'NGN' ? i.product.ngn! : i.product.usd!) * i.line.qty, 0)
  return { items, currency, sum, fellBack: want === 'NGN' && currency === 'USD' && items.length > 0 }
}
