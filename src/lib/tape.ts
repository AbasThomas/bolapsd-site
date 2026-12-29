/**
 * The tape. One physical object used across the site.
 *
 * A strip between two fixed ends, simulated as a damped string: grab it, pull it, let go and it
 * rings. Drawn on canvas by laying a printed strip along the curve in thin slices.
 */
import { gsap } from './gsap'
import { getPrefs } from './prefs'
import { mediaUrl } from '../data/assets'
import { loadImage } from './cutout'
import { pluck } from './sound'

export const RED = '#d3121f'
const N = 48
const STEPS = 7

let mark: HTMLImageElement | null = null
const markReady = loadImage(mediaUrl('wordmark', 800))
  .then((i) => (mark = i))
  .catch(() => null)

export type TapeOptions = { thick: number; color?: string; ink?: string; endColor?: string; speed?: number; text?: string }

export class Tape {
  a = { x: 0, y: 0 }
  b = { x: 0, y: 0 }
  /** 0 to 1: how much of the strip has been pulled out, from a. */
  reveal = 1
  speed: number
  onFrame?: (t: Tape) => void
  /** Resting shape, px below the straight line. */
  sag?: (t: number, length: number) => number
  private u = new Float32Array(N + 1)
  private v = new Float32Array(N + 1)
  private g: CanvasRenderingContext2D
  private strip: HTMLCanvasElement | null = null
  private stripW = 1
  private offset = 0
  private held: { i: number; d: number } | null = null
  private running = false
  private visible = false
  private io: IntersectionObserver
  private dpr = 1
  private dead = false
  private cv: HTMLCanvasElement
  opts: TapeOptions

  constructor(cv: HTMLCanvasElement, opts: TapeOptions) {
    this.cv = cv
    this.opts = opts
    this.speed = opts.speed ?? 0
    this.g = cv.getContext('2d')!
    this.print()
    void markReady.then(() => {
      if (this.dead) return
      this.print()
      this.draw()
    })
    void document.fonts?.ready.then(() => !this.dead && !mark && (this.print(), this.draw()))
    this.io = new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting
      if (this.visible) this.wake()
    })
    this.io.observe(cv)
  }

  size(w: number, h: number) {
    this.dpr = Math.min(window.devicePixelRatio || 1, w < 800 ? 2 : 1.75)
    this.cv.width = Math.round(w * this.dpr)
    this.cv.height = Math.round(h * this.dpr)
    this.print()
    this.draw()
  }

  set(o: Partial<TapeOptions>) {
    Object.assign(this.opts, o)
    this.print()
    this.draw()
  }

  /** Prints the repeating strip: brand red with the official wordmark knocked out in white. */
  private print() {
    const h = Math.max(4, Math.round(this.opts.thick * this.dpr))
    const c = document.createElement('canvas')
    const gx = c.getContext('2d')!
    const ink = this.opts.ink ?? '#fff'
    let w: number
    if (this.opts.text || !mark) {
      const label = this.opts.text ?? 'bolapsd'
      const font = `800 ${h * 0.62}px "Anybody Variable", sans-serif`
      gx.font = font
      w = Math.ceil(gx.measureText(label).width + h * 0.9)
      c.width = w * 2
      c.height = h
      gx.fillStyle = this.opts.color ?? RED
      gx.fillRect(0, 0, c.width, h)
      gx.fillStyle = ink
      gx.font = font
      gx.textBaseline = 'middle'
      gx.fillText(label, h * 0.45, h * 0.54)
      gx.fillText(label, h * 0.45 + w, h * 0.54)
    } else {
      const mh = h * 0.84
      const mw = (mh * mark.naturalWidth) / mark.naturalHeight
      w = Math.ceil(mw + h * 0.55)
      const m = document.createElement('canvas')
      m.width = Math.ceil(mw)
      m.height = Math.ceil(mh)
      const mg = m.getContext('2d')!
      mg.drawImage(mark, 0, 0, mw, mh)
      mg.globalCompositeOperation = 'source-in'
      mg.fillStyle = ink
      mg.fillRect(0, 0, mw, mh)
      c.width = w * 2
      c.height = h
      gx.fillStyle = this.opts.color ?? RED
      gx.fillRect(0, 0, c.width, h)
      gx.drawImage(m, h * 0.27, h * 0.11)
      gx.drawImage(m, h * 0.27 + w, h * 0.11)
    }
    this.strip = c
    this.stripW = w
  }

  get length() {
    return Math.hypot(this.b.x - this.a.x, this.b.y - this.a.y) || 1
  }
  /** Displacement (px, along the normal) at t 0..1 */
  at(t: number) {
    const f = Math.max(0, Math.min(1, t)) * N
    const i = Math.min(N - 1, Math.floor(f))
    return this.u[i] + (this.u[i + 1] - this.u[i]) * (f - i)
  }
  /** Canvas point to tape space. */
  local(x: number, y: number) {
    const L = this.length
    const cx = (this.b.x - this.a.x) / L
    const cy = (this.b.y - this.a.y) / L
    const dx = x - this.a.x
    const dy = y - this.a.y
    return { t: (dx * cx + dy * cy) / L, d: -dx * cy + dy * cx }
  }

  grab(t: number, d: number) {
    if (getPrefs().still) return
    const max = this.length * 0.3
    this.held = { i: Math.max(2, Math.min(N - 2, Math.round(t * N))), d: Math.max(-max, Math.min(max, d)) }
    this.wake()
  }
  release() {
    if (!this.held) return 0
    const d = Math.abs(this.held.d)
    this.held = null
    pluck(Math.min(1, d / 120))
    this.wake()
    return d
  }
  strike(t: number, force: number) {
    if (getPrefs().still || this.held) return
    const c = t * N
    for (let i = 1; i < N; i++) this.v[i] += force * Math.exp(-((i - c) ** 2) / 10)
    this.wake()
  }

  wake() {
    if (this.running || !this.visible || this.dead) return
    this.running = true
    gsap.ticker.add(this.tick)
  }
  private sleep() {
    this.running = false
    gsap.ticker.remove(this.tick)
  }

  private tick = (_: number, dt: number) => {
    if (!this.visible || this.dead) return this.sleep()
    const { u, v, held } = this
    if (held) {
      const { i, d } = held
      for (let j = 1; j < N; j++) {
        const target = d * (j <= i ? j / i : (N - j) / (N - i))
        u[j] += (target - u[j]) * 0.45
        v[j] = 0
      }
    } else {
      for (let s = 0; s < STEPS; s++) {
        for (let j = 1; j < N; j++) v[j] = (v[j] + 0.55 * (u[j - 1] - 2 * u[j] + u[j + 1])) * 0.9945
        for (let j = 1; j < N; j++) u[j] += v[j]
      }
    }
    let e = 0
    for (let j = 1; j < N; j++) e = Math.max(e, Math.abs(u[j]), Math.abs(v[j]))
    if (!held && e < 0.06) {
      u.fill(0)
      v.fill(0)
      e = 0
    }
    const drift = getPrefs().still ? 0 : this.speed
    this.offset += (drift * Math.min(dt, 50)) / 1000
    this.draw()
    this.onFrame?.(this)
    if (!held && e === 0 && !drift) this.sleep()
  }

  draw() {
    const { g, strip, a, b, dpr } = this
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, this.cv.width, this.cv.height)
    if (!strip || this.reveal <= 0) return
    const L = this.length
    const base = Math.atan2(b.y - a.y, b.x - a.x)
    const nx = -Math.sin(base)
    const ny = Math.cos(base)
    const step = 4
    const end = L * this.reveal
    let peak = 0
    for (let j = 1; j < N; j++) peak = Math.max(peak, Math.abs(this.u[j]))
    // Vinyl thins as it stretches.
    const thick = this.opts.thick * (1 - Math.min(0.28, peak / (L * 0.9)))
    const off = ((this.offset * dpr) % this.stripW) + (this.offset < 0 ? this.stripW : 0)
    const endFrom = L - 260
    for (let s = 0; s < end; s += step) {
      const t = s / L
      const t1 = Math.min(1, (s + step) / L)
      const d0 = this.at(t) + (this.sag?.(t, L) ?? 0)
      const d1 = this.at(t1) + (this.sag?.(t1, L) ?? 0)
      const slope = Math.atan2(d1 - d0, step)
      const x = a.x + Math.cos(base) * s + nx * d0
      const y = a.y + Math.sin(base) * s + ny * d0
      const w = Math.min(step, end - s)
      const run = Math.hypot(w, d1 - d0)
      const ang = base + slope
      g.setTransform(Math.cos(ang) * dpr, Math.sin(ang) * dpr, -Math.sin(ang) * dpr, Math.cos(ang) * dpr, x * dpr, y * dpr)
      const sx = (s * dpr + off) % this.stripW
      g.drawImage(strip, sx, 0, w * dpr, strip.height, 0, -thick / 2, run + 0.7, thick)
      const shade = Math.min(0.3, Math.abs(slope) * 0.5)
      if (shade > 0.012) {
        g.fillStyle = slope > 0 ? `rgba(0,0,0,${shade})` : `rgba(255,255,255,${shade * 0.4})`
        g.fillRect(0, -thick / 2, run + 0.7, thick)
      }
      if (this.opts.endColor && s > endFrom) {
        g.globalAlpha = ((s - endFrom) / 260) * 0.5
        g.fillStyle = this.opts.endColor
        g.fillRect(0, -thick / 2, run + 0.7, thick)
        g.globalAlpha = 1
      }
    }
  }

  destroy() {
    this.dead = true
    this.io.disconnect()
    this.sleep()
  }
}
