/**
 * The beat machine's band, all synthesised: drums, a log drum that follows the chords, and keys.
 * Sixteen steps repeat while the chords walk through four bars, so one small pattern keeps moving.
 */
export const STEPS = 16
export const tracks = ['Kick', 'Clap', 'Shaker', 'Conga', 'Log drum', 'Keys'] as const
export type Grid = boolean[][]
export type Groove = { name: string; bpm: number; grid: Grid; roots: number[]; chords: number[][]; bass: number[] }

const row = (s: string) => [...s].map((c) => c === 'x')
const grid = (...r: string[]) => r.map(row)
/* Starting points. The patterns are ours, not samples and not Bola's music. */
export const grooves: Groove[] = [
  {
    name: 'Afrobeats',
    bpm: 104,
    grid: grid('x.....x.x.....x.', '...x..x....x..x.', 'x.xxx.xxx.xxx.xx', '..x....x..x..x..', 'x..x..x...x.x...', '..x...x....x....'),
    roots: [41, 37, 44, 39],
    chords: [[56, 60, 63, 67], [53, 56, 60, 63], [55, 60, 63, 67], [55, 58, 63, 65]],
    bass: [0, 0, 0, 12, 0, 0, 7, 0, 0, 0, 12, 0, 7, 0, 10, 0],
  },
  {
    name: 'Amapiano',
    bpm: 112,
    grid: grid('x...x...x...x...', '....x.......x..x', 'x.xxx.xxx.xxx.xx', '...x...x..x....x', '..x..xx..x..x.xx', 'x......x..x.....'),
    roots: [38, 43, 36, 41],
    chords: [[53, 57, 60, 64], [53, 58, 62, 65], [52, 55, 59, 62], [52, 57, 60, 67]],
    bass: [0, 0, 0, 0, 0, 12, 0, 0, 0, 7, 0, 0, 0, 0, 12, 10],
  },
  {
    name: 'Drill',
    bpm: 140,
    grid: grid('x......x..x.....', '......x.....x...', 'x.xx.xx.x.xx.xx.', '.........x.....x', 'x......x..x...x.', 'x.......x.......'),
    roots: [37, 37, 33, 32],
    chords: [[56, 61, 64], [56, 59, 64], [57, 61, 64], [56, 60, 63]],
    bass: [0, 0, 0, 0, 0, 0, 0, 12, 0, 0, 3, 0, 0, 0, -2, 0],
  },
  {
    name: 'Slow burn',
    bpm: 88,
    grid: grid('x.....x...x.....', '....x.......x...', 'x.x.x.x.x.x.x.xx', '...x.....x....x.', 'x..x......x..x..', 'x.....x....x....'),
    roots: [36, 44, 41, 43],
    chords: [[58, 60, 63, 67], [55, 60, 63, 67], [56, 60, 63, 67], [53, 59, 62, 68]],
    bass: [0, 0, 0, 7, 0, 0, 0, 0, 0, 0, 12, 0, 0, 10, 0, 0],
  },
]
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12)

export class Drums {
  grid: Grid
  groove: Groove
  muted = new Set<number>()
  bpm: number
  playing = false
  private c: AudioContext | null = null
  private dry!: GainNode
  private duck!: GainNode
  private wet!: GainNode
  private filter!: BiquadFilterNode
  private meter!: AnalyserNode
  private noise!: AudioBuffer
  private open = 1
  private step = 0
  private bar = 0
  private next = 0
  private timer = 0
  private queue: { at: number; step: number; bar: number; hits: number[]; len: number }[] = []
  private last = { at: 0, step: 0, len: 0.14 }

  constructor(groove: Groove) {
    this.groove = groove
    this.grid = groove.grid
    this.bpm = groove.bpm
  }

  private rig() {
    if (this.c) {
      if (this.c.state === 'suspended') void this.c.resume()
      return this.c
    }
    const c = (this.c = new AudioContext())
    const out = c.createGain()
    out.gain.value = 0.72
    const comp = c.createDynamicsCompressor()
    comp.threshold.value = -14
    comp.knee.value = 10
    comp.ratio.value = 4
    comp.attack.value = 0.006
    comp.release.value = 0.14
    // Warmth: gentle tape-like saturation before the compressor.
    const warm = c.createWaveShaper()
    const curve = new Float32Array(1024)
    for (let i = 0; i < 1024; i++) curve[i] = Math.tanh(((i / 511.5) - 1) * 1.7) / Math.tanh(1.7)
    warm.curve = curve
    warm.oversample = '2x'
    this.filter = c.createBiquadFilter()
    this.filter.type = 'lowpass'
    this.filter.Q.value = 0.9
    this.meter = c.createAnalyser()
    this.meter.fftSize = 512
    this.dry = c.createGain()
    // Most people will hear this on a phone: less sub, more hands and wood.
    const floor = c.createBiquadFilter()
    floor.type = 'lowshelf'
    floor.frequency.value = 95
    floor.gain.value = -5
    const airy = c.createBiquadFilter()
    airy.type = 'highshelf'
    airy.frequency.value = 3600
    airy.gain.value = 5
    this.dry.connect(floor).connect(airy).connect(this.filter).connect(warm).connect(comp).connect(out).connect(this.meter).connect(c.destination)
    this.duck = c.createGain()
    this.duck.connect(this.dry)
    this.wet = c.createGain()
    this.wet.gain.value = 0.9
    const verb = c.createConvolver()
    const n = Math.floor(c.sampleRate * 1.9)
    const ir = c.createBuffer(2, n, c.sampleRate)
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch)
      let low = 0
      for (let i = 0; i < n; i++) {
        low += (Math.random() * 2 - 1 - low) * 0.5
        d[i] = low * (1 - i / n) ** 3
      }
    }
    verb.buffer = ir
    this.wet.connect(verb).connect(this.dry)
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate)
    const d = this.noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    this.tone(this.open)
    return c
  }

  /** 0 is a wall between you and the party, 1 is the middle of the floor. */
  tone(v: number) {
    this.open = v
    if (this.c) this.filter.frequency.setTargetAtTime(170 * 105 ** v, this.c.currentTime, 0.04)
  }
  level() {
    if (!this.c) return 0
    const b = new Float32Array(256)
    this.meter.getFloatTimeDomainData(b)
    let s = 0
    for (const v of b) s += v * v
    return Math.min(1, Math.sqrt(s / b.length) * 3.2)
  }
  start() {
    if (this.playing) return
    const c = this.rig()
    this.playing = true
    this.step = 0
    this.bar = 0
    this.next = c.currentTime + 0.08
    this.timer = window.setInterval(() => this.fill(), 25)
  }
  stop() {
    this.playing = false
    clearInterval(this.timer)
    this.queue = []
  }
  /** Steps that have sounded since the last call. */
  heard() {
    const now = this.c?.currentTime ?? 0
    const due = this.queue.filter((q) => q.at <= now)
    this.queue = this.queue.filter((q) => q.at > now)
    if (due.length) this.last = due[due.length - 1]
    return due
  }
  /** Place in the bar, with fractions, for a smooth hand. */
  place() {
    const now = this.c?.currentTime ?? 0
    return this.last.step + Math.min(1, Math.max(0, (now - this.last.at) / this.last.len))
  }
  /** Play one instrument by hand. */
  tap(i: number) {
    const c = this.rig()
    this.hit(i, c.currentTime + 0.005, 0, this.bar % 4, 1)
  }
  close() {
    this.stop()
    void this.c?.close()
    this.c = null
  }

  private fill() {
    const c = this.c!
    while (this.next < c.currentTime + 0.14) {
      const s = 60 / this.bpm / 4
      // A little swing, and hands that are never exactly on the grid.
      const len = s * (this.step % 2 ? 0.9 : 1.1)
      const hits: number[] = []
      this.grid.forEach((r, i) => {
        if (!r[this.step] || this.muted.has(i)) return
        hits.push(i)
        const late = i === 0 || i === 4 ? 0 : Math.random() * 0.007
        this.hit(i, this.next + late, this.step, this.bar % 4, 0.86 + Math.random() * 0.14)
      })
      // Every fourth bar leans into the next one.
      if (this.bar % 4 === 3 && this.step >= 12 && hits.length) {
        if (!this.muted.has(3)) this.hit(3, this.next + s * 0.5, this.step, 3, 0.45)
        if (this.step === 15 && !this.muted.has(1)) this.hit(1, this.next + s * 0.5, 15, 3, 0.4)
      }
      this.queue.push({ at: this.next, step: this.step, bar: this.bar % 4, hits, len })
      this.next += len
      this.step = (this.step + 1) % STEPS
      if (!this.step) this.bar++
    }
  }

  private amp(t: number, peak: number, attack: number, len: number, to: AudioNode, send = 0, pan = 0) {
    const c = this.c!
    const g = c.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(peak, t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    let end: AudioNode = g
    if (pan) {
      const p = c.createStereoPanner()
      p.pan.value = pan
      g.connect(p)
      end = p
    }
    end.connect(to)
    if (send) {
      const s = c.createGain()
      s.gain.value = send
      end.connect(s).connect(this.wet)
    }
    return g
  }
  private osc(t: number, len: number, to: AudioNode, f: (p: AudioParam) => void, type: OscillatorType = 'sine') {
    const o = this.c!.createOscillator()
    o.type = type
    f(o.frequency)
    o.connect(to)
    o.start(t)
    o.stop(t + len + 0.03)
    return o
  }
  private hiss(t: number, type: BiquadFilterType, f: number, q: number, len: number, to: AudioNode) {
    const n = this.c!.createBufferSource()
    n.buffer = this.noise
    const b = this.c!.createBiquadFilter()
    b.type = type
    b.frequency.value = f
    b.Q.value = q
    n.connect(b).connect(to)
    n.start(t, Math.random() * 0.4)
    n.stop(t + len + 0.02)
  }

  private hit(i: number, t: number, step: number, bar: number, v: number) {
    const c = this.c!
    if (i === 0) {
      const g = this.amp(t, 0.82 * v, 0.002, 0.36, this.dry)
      this.osc(t, 0.42, g, (p) => {
        p.setValueAtTime(190, t)
        p.exponentialRampToValueAtTime(62, t + 0.045)
        p.exponentialRampToValueAtTime(43, t + 0.3)
      })
      this.hiss(t, 'highpass', 2400, 0.7, 0.012, this.amp(t, 0.4 * v, 0.001, 0.016, this.dry))
      this.osc(t, 0.07, this.amp(t, 0.34 * v, 0.001, 0.06, this.dry), (p) => {
        p.setValueAtTime(520, t)
        p.exponentialRampToValueAtTime(170, t + 0.05)
      }, 'triangle')
      // Everything held steps back for the kick.
      this.duck.gain.cancelScheduledValues(t)
      this.duck.gain.setValueAtTime(0.35, t)
      this.duck.gain.linearRampToValueAtTime(1, t + 0.2)
    }
    if (i === 1) {
      ;[0, 0.011, 0.023].forEach((d) => this.hiss(t + d, 'bandpass', 1350, 1.1, 0.02, this.amp(t + d, 0.7 * v, 0.001, 0.022, this.dry, 0.2)))
      this.hiss(t + 0.03, 'bandpass', 1500, 0.8, 0.2, this.amp(t + 0.03, 0.85 * v, 0.001, 0.19, this.dry, 0.45))
    }
    if (i === 2) {
      const accent = step % 4 === 2 ? 1 : step % 4 === 0 ? 0.7 : 0.4
      this.hiss(t, 'bandpass', 8200, 0.8, 0.07, this.amp(t, 0.85 * accent * v, 0.014, 0.075, this.dry, 0.06, 0.32))
    }
    if (i === 3) {
      const high = step % 3 === 0
      const f = high ? 318 : 212
      const g = this.amp(t, 0.42 * v, 0.002, high ? 0.17 : 0.26, this.dry, 0.25, high ? -0.35 : -0.15)
      this.osc(t, 0.26, g, (p) => {
        p.setValueAtTime(f * 1.28, t)
        p.exponentialRampToValueAtTime(f, t + 0.03)
      })
      this.hiss(t, 'bandpass', f * 5, 2, 0.016, this.amp(t, 0.16 * v, 0.001, 0.018, this.dry, 0.1, -0.25))
    }
    if (i === 4) {
      const f = hz(this.groove.roots[bar] + this.groove.bass[step])
      const len = 0.52
      // The log drum: a wooden knock that falls into a round, slightly dirty note.
      const drive = c.createWaveShaper()
      const k = new Float32Array(256)
      for (let j = 0; j < 256; j++) k[j] = Math.tanh((j / 127.5 - 1) * 2.6)
      drive.curve = k
      drive.connect(this.amp(t, 0.42 * v, 0.003, len, this.duck, 0.06))
      const body = c.createGain()
      body.gain.setValueAtTime(1, t)
      body.gain.exponentialRampToValueAtTime(0.3, t + len)
      body.connect(drive)
      const fall = (m: number) => (p: AudioParam) => {
        p.setValueAtTime(f * m * 2.1, t)
        p.exponentialRampToValueAtTime(f * m, t + 0.045)
        p.setValueAtTime(f * m, t + 0.2)
        p.exponentialRampToValueAtTime(f * m * 0.94, t + len)
      }
      this.osc(t, len, body, fall(1))
      this.osc(t, 0.16, this.amp(t, 0.42 * v, 0.002, 0.2, this.duck, 0.12), fall(2), 'triangle')
      this.osc(t, 0.06, this.amp(t, 0.2 * v, 0.001, 0.045, this.duck, 0.15), (p) => p.setValueAtTime(f * 5.4, t), 'triangle')
    }
    if (i === 5) {
      const len = 1.25
      this.groove.chords[bar].forEach((n, j) => {
        const f = hz(n)
        const at = t + j * 0.008
        // Electric piano: a sine bent by another that dies away faster.
        const g = this.amp(at, 0.15 * v, 0.005, len, this.duck, 0.5, (j - 1.5) * 0.28)
        const depth = c.createGain()
        depth.gain.setValueAtTime(f * 1.5, at)
        depth.gain.exponentialRampToValueAtTime(f * 0.05, at + 0.5)
        const car = this.osc(at, len, g, (p) => p.setValueAtTime(f, at))
        depth.connect(car.frequency)
        this.osc(at, len, depth, (p) => p.setValueAtTime(f * 2, at))
        const tine = this.amp(at, 0.034 * v, 0.001, 0.22, this.duck, 0.4)
        this.osc(at, 0.22, tine, (p) => p.setValueAtTime(f * 7, at))
      })
    }
  }
}
