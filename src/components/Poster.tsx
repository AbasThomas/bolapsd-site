import { useLayoutEffect, useRef } from 'react'

/** Breaks a name into one to three lines of similar length. */
function lines(text: string, tall: boolean) {
  const words = text.split(' ')
  // A phone gets a column of words, a wide screen gets a couple of long lines.
  const want = tall ? (words.length > 4 ? 4 : words.length) : text.length <= 8 ? 1 : text.length <= 24 ? 2 : 3
  const n = Math.min(want, words.length)
  let best: string[] = [text]
  let score = Infinity
  const walk = (from: number, left: number, acc: string[]) => {
    if (left === 1) {
      const all = [...acc, words.slice(from).join(' ')]
      const s = Math.max(...all.map((l) => l.length))
      if (s < score) [score, best] = [s, all]
      return
    }
    for (let i = from + 1; i <= words.length - left + 1; i++) walk(i, left - 1, [...acc, words.slice(from, i).join(' ')])
  }
  walk(0, n, [])
  return best
}

/**
 * A name set like a poster: every line is pulled to the full width by the width of the letters.
 * Decorative. The real heading sits beside it.
 */
export function Poster({ text, className = '', tall = 0.62 }: { text: string; className?: string; tall?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    const spans = Array.from(el.querySelectorAll<HTMLElement>('div > span'))
    let live = true
    // Measured on a hidden copy, because the visible letters are usually still moving.
    const probe = document.createElement('span')
    probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;animation:none;font-size:100px;letter-spacing:-0.025em;left:0;top:0'
    const at = (text: string, stretch: number) => {
      probe.textContent = text
      probe.style.fontStretch = stretch + '%'
      return probe.offsetWidth
    }
    let done = ''
    const fit = (force = false) => {
      const w = el.clientWidth
      const key = `${w} ${innerHeight}`
      if (!w || !live || (key === done && !force)) return
      done = key
      el.append(probe)
      const m = spans.map((s) => [at(s.textContent, 60), at(s.textContent, 150)])
      // As big as the longest line allows, without making the block too tall.
      const size = Math.min((w / Math.max(...m.map((x) => x[0] * 0.55 + x[1] * 0.45))) * 100, (innerHeight * (parseFloat(getComputedStyle(el).getPropertyValue('--tall')) || tall)) / (spans.length * 0.86))
      el.style.fontSize = size + 'px'
      spans.forEach((s) => {
        // Widest setting of the letters that still fits the line.
        let [lo, hi] = [50, 150]
        for (let n = 0; n < 8; n++) {
          const mid = (lo + hi) / 2
          if ((at(s.textContent, mid) * size) / 100 <= w * 0.995) lo = mid
          else hi = mid
        }
        s.style.setProperty('--w', lo + '%')
      })
      probe.remove()
      el.dataset.set = 'true'
    }
    fit()
    void document.fonts.load('560 100px "Anybody Variable"', text).then(() => fit(true))
    const ro = new ResizeObserver(() => fit())
    ro.observe(el)
    return () => {
      live = false
      ro.disconnect()
    }
  }, [text, tall])
  return (
    <div ref={ref} className={`poster ${className}`} aria-hidden="true">
      {lines(text, innerWidth < innerHeight).map((l, i) => (
        <div key={i}>
          <span style={{ '--i': i } as React.CSSProperties}>{l}</span>
        </div>
      ))}
    </div>
  )
}
