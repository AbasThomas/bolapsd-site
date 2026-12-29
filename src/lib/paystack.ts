/**
 * Paystack Inline. Active only when VITE_PAYSTACK_PUBLIC_KEY is set.
 * A successful popup is NOT proof of payment: a server must verify the reference with the secret
 * key and check the amount before anything ships. See README, "Taking payments".
 */
import { official } from './official'
import type { Currency } from './prefs'

const KEY = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY as string | undefined
export const paymentsReady = official && Boolean(KEY)

type Popup = { newTransaction(o: Record<string, unknown>): void }
declare global {
  interface Window {
    PaystackPop?: new () => Popup
  }
}

const load = () =>
  new Promise<void>((res, rej) => {
    if (window.PaystackPop) return res()
    const s = document.createElement('script')
    s.src = 'https://js.paystack.co/v2/inline.js'
    s.onload = () => res()
    s.onerror = () => rej(new Error('Paystack did not load. Check your connection and try again.'))
    document.head.appendChild(s)
  })

export async function pay(o: { email: string; amount: number; currency: Currency; metadata: object }): Promise<string | null> {
  if (!KEY) throw new Error('Payments are not connected.')
  await load()
  return new Promise((resolve, reject) => {
    new window.PaystackPop!().newTransaction({
      key: KEY,
      email: o.email,
      amount: Math.round(o.amount * 100),
      currency: o.currency,
      metadata: o.metadata,
      onSuccess: (t: { reference: string }) => resolve(t.reference),
      onCancel: () => resolve(null),
      onError: (e: { message?: string }) => reject(new Error(e?.message ?? 'The payment could not start.')),
    })
  })
}
