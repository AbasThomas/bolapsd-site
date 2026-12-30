import { gsap } from './gsap'
import { getPrefs } from './prefs'
import { rip } from './sound'

/** Tape wraps the product, tightens into a parcel, and the parcel is pulled into the bag. */
export function sealToBag(from: Element | null) {
  const bag = Array.from(document.querySelectorAll<HTMLElement>('[data-bag]')).find((b) => b.offsetParent || b.getClientRects().length)
  if (!from || !bag || getPrefs().still) return
  const src = from.querySelector<HTMLElement>('.is-front canvas, canvas, img')
  if (!src) return
  const a = src.getBoundingClientRect()
  const b = bag.getBoundingClientRect()
  const host = (from.closest('dialog') as HTMLElement | null) ?? document.body
  const box = document.createElement('div')
  box.className = 'parcel'
  box.innerHTML = `<span class="strip p1"><i class="strip-marks"></i></span><span class="strip p2"><i class="strip-marks"></i></span>`
  const copy = src.cloneNode() as HTMLElement
  copy.removeAttribute('id')
  if (src instanceof HTMLCanvasElement) (copy as HTMLCanvasElement).getContext('2d')?.drawImage(src, 0, 0)
  box.prepend(copy)
  const size = Math.min(a.width, a.height, 420)
  Object.assign(box.style, { left: a.left + (a.width - size) / 2 + 'px', top: a.top + (a.height - size) / 2 + 'px', width: size + 'px', height: size + 'px' })
  host.appendChild(box)
  rip()
  const r = box.getBoundingClientRect()
  gsap
    .timeline({ onComplete: () => box.remove() })
    .from(box, { scale: a.width / size, duration: 0.35 })
    .fromTo(box.querySelector('.p1'), { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.26 }, 0.08)
    .fromTo(box.querySelector('.p2'), { clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0%)', duration: 0.26 }, 0.22)
    .to(box, { x: b.left + b.width / 2 - (r.left + r.width / 2), duration: 0.6, ease: 'power2.in' }, 0.52)
    .to(box, { y: b.top + b.height / 2 - (r.top + r.height / 2), scale: 0.07, rotation: 14, duration: 0.6, ease: 'power3.in' }, 0.52)
    .fromTo(bag, { scale: 1.35 }, { scale: 1, duration: 0.45, clearProps: 'transform' })
}
