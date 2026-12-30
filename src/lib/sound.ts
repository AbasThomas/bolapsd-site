/**
 * Every sound on the site, made on the spot: no files. Off until the visitor turns it on.
 * One small room (a short reverb) holds them all, so they belong to the same place.
 */
import { getPrefs } from './prefs'

type Rig = { c: AudioContext; out: GainNode; wet: GainNode; noise: AudioBuffer }
let rig: Rig | null = null

function room(c: AudioContext, seconds: number, dull: number) {
  const n = Math.floor(c.sampleRate * seconds)
  const b = c.createBuffer(2, n, c.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch)
    let low = 0
    for (let i = 0; i < n; i++) {
      low += (Math.random() * 2 - 1 - low) * dull
      d[i] = low * Math.pow(1 - i / n, 2.6)
    }
  }
  return b
}

function get(): Rig {
  if (!rig) {
    const c = new AudioContext()
    const comp = c.createDynamicsCompressor()
    comp.threshold.value = -16
    comp.ratio.value = 5
    const out = c.createGain()
    out.gain.value = 0.9
    out.connect(comp).connect(c.destination)
    const wet = c.createGain()
    wet.gain.value = 1
    const verb = c.createConvolver()
    verb.buffer = room(c, 2.4, 0.35)
    wet.connect(verb).connect(out)
    const noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)
    const d = noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    rig = { c, out, wet, noise }
  }
  if (rig.c.state === 'suspended') void rig.c.resume()
  return rig
}
const on = () => getPrefs().sound && !document.hidden

/** A gain with a shaped life, sent to the room by `send`. */
function voice(r: Rig, t: number, peak: number, attack: number, len: number, send = 0.2) {
  const g = r.c.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  g.connect(r.out)
  if (send) {
    const s = r.c.createGain()
    s.gain.value = send
    g.connect(s).connect(r.wet)
  }
  return g
}
function tone(r: Rig, t: number, f0: number, f1: number, drop: number, to: AudioNode, len: number, type: OscillatorType = 'sine') {
  const o = r.c.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(f0, t)
  o.frequency.exponentialRampToValueAtTime(f1, t + drop)
  o.connect(to)
  o.start(t)
  o.stop(t + len + 0.05)
}
function air(r: Rig, t: number, type: BiquadFilterType, f0: number, f1: number, sweep: number, q: number, to: AudioNode, len: number) {
  const n = r.c.createBufferSource()
  n.buffer = r.noise
  n.loop = true
  const b = r.c.createBiquadFilter()
  b.type = type
  b.Q.value = q
  b.frequency.setValueAtTime(f0, t)
  b.frequency.exponentialRampToValueAtTime(f1, t + sweep)
  n.connect(b).connect(to)
  n.start(t, Math.random())
  n.stop(t + len + 0.05)
}

/** A control moving into place: a small wooden knock. */
export function pluck(force = 1) {
  if (!on()) return
  const r = get()
  const t = r.c.currentTime
  tone(r, t, 420 + 160 * force, 170, 0.05, voice(r, t, 0.12 + 0.16 * force, 0.003, 0.16, 0.35), 0.16, 'triangle')
  air(r, t, 'bandpass', 3200, 2200, 0.03, 1.5, voice(r, t, 0.16 * force, 0.002, 0.045, 0.3), 0.05)
}

/** Tape coming off the roll. */
export function rip(length = 0.32) {
  if (!on()) return
  const r = get()
  const t = r.c.currentTime
  const n = Math.floor(r.c.sampleRate * length)
  const buf = r.c.createBuffer(1, n, r.c.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() > 0.45 ? 1 : 0.12) * (i / n) ** 0.6
  const src = r.c.createBufferSource()
  src.buffer = buf
  const f = r.c.createBiquadFilter()
  f.type = 'bandpass'
  f.frequency.setValueAtTime(1500, t)
  f.frequency.linearRampToValueAtTime(4400, t + length)
  const g = r.c.createGain()
  g.gain.value = 0.16
  src.connect(f).connect(g).connect(r.out)
  g.connect(r.wet)
  src.start(t)
  tone(r, t + length, 130, 46, 0.09, voice(r, t + length, 0.4, 0.004, 0.24, 0.3), 0.24)
}

/** Cloth passing close by. `way` is the side it goes to. */
export function swish(force = 1, way = 0) {
  if (!on()) return
  const r = get()
  const t = r.c.currentTime
  const g = voice(r, t, 0.3 * force, 0.09, 0.34, 0.4)
  const p = r.c.createStereoPanner()
  p.pan.setValueAtTime(-way * 0.7, t)
  p.pan.linearRampToValueAtTime(way * 0.7, t + 0.3)
  p.connect(g)
  air(r, t, 'bandpass', 800, 3400, 0.16, 0.9, p, 0.36)
}

/** The cut between pages: air drawn in, then the room lands. */
export function cut() {
  if (!on()) return
  const r = get()
  const t = r.c.currentTime
  air(r, t, 'bandpass', 180, 3800, 0.58, 1.1, voice(r, t, 0.42, 0.52, 0.72, 0.5), 0.74)
  tone(r, t, 58, 176, 0.56, voice(r, t, 0.1, 0.5, 0.64, 0.2), 0.66, 'sawtooth')
  const hit = t + 0.6
  tone(r, hit, 112, 31, 0.22, voice(r, hit, 0.6, 0.005, 1.1, 0.35), 1.1)
  air(r, hit, 'lowpass', 1400, 120, 0.5, 0.5, voice(r, hit, 0.2, 0.004, 0.55, 0.7), 0.56)
}

let lastLamp = 0
/** A studio lamp switched on: the relay, then the hum. Pitch follows the colour. */
export function lamp(c: readonly number[]) {
  if (!on() || performance.now() - lastLamp < 700) return
  lastLamp = performance.now()
  const r = get()
  const t = r.c.currentTime
  air(r, t, 'bandpass', 2600, 1500, 0.02, 3, voice(r, t, 0.4, 0.001, 0.04, 0.5), 0.04)
  air(r, t + 0.055, 'bandpass', 1500, 900, 0.02, 3, voice(r, t + 0.055, 0.45, 0.001, 0.06, 0.6), 0.06)
  tone(r, t + 0.05, 92, 50, 0.08, voice(r, t + 0.05, 0.42, 0.003, 0.3, 0.3), 0.3)
  const f = c[1] > c[0] ? 110 : c[1] > 0.25 ? 98 : c[2] > 0.15 ? 87.3 : 73.4
  const g = voice(r, t + 0.07, 0.035, 0.5, 2.2, 0.7)
  tone(r, t + 0.07, f, f, 0.1, g, 2.2, 'triangle')
  tone(r, t + 0.07, f * 1.5, f * 1.5, 0.1, g, 2.2)
  tone(r, t + 0.07, f * 2.01, f * 2, 0.4, g, 2.2)
}

/** The metal emblem, struck. */
export function metal(force = 1) {
  if (!on()) return
  const r = get()
  const t = r.c.currentTime
  ;[1, 2.32, 3.86, 5.4, 7.12].forEach((k, i) => {
    const len = 2.6 / (1 + i * 0.7)
    tone(r, t, 164 * k, 163.4 * k, 1, voice(r, t, (0.11 * force) / (1 + i * 0.8), 0.003, len, 0.6), len)
  })
}
/** Going through the ring: a long low pass overhead. */
export function through() {
  if (!on()) return
  const r = get()
  const t = r.c.currentTime
  air(r, t, 'bandpass', 160, 1500, 0.8, 0.8, voice(r, t, 0.3, 0.7, 1.9, 0.8), 1.9)
  tone(r, t, 66, 33, 1.3, voice(r, t, 0.6, 0.6, 1.9, 0.4), 1.9)
}

/** One stroke of the sewing machine: needle down through the cloth, then up. */
export function stitch(force = 1) {
  if (!on()) return
  const r = get()
  const t = r.c.currentTime
  const v = 0.75 + Math.random() * 0.4
  tone(r, t, 210, 78, 0.03, voice(r, t, 0.2 * force * v, 0.002, 0.07, 0.12), 0.07)
  air(r, t, 'bandpass', 2300, 1700, 0.02, 2.4, voice(r, t, 0.5 * force * v, 0.001, 0.035, 0.18), 0.04)
  air(r, t + 0.032, 'highpass', 5200, 4200, 0.02, 0.7, voice(r, t + 0.032, 0.2 * force * v, 0.001, 0.03, 0.15), 0.03)
}

/* Two held sounds: the motor of the machine and the tone of the room. */
type Held = { g: GainNode; set: (v: number) => void }
let motor: Held | null = null
export function machine(speed: number) {
  if (!on()) {
    motor?.g.gain.setTargetAtTime(0, motor.g.context.currentTime, 0.05)
    return
  }
  if (!motor && speed < 0.02) return
  const r = get()
  if (!motor) {
    const g = r.c.createGain()
    g.gain.value = 0
    const f = r.c.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.value = 420
    const os = [1, 2.01].map((k) => {
      const o = r.c.createOscillator()
      o.type = 'sawtooth'
      o.frequency.value = 40 * k
      o.connect(f)
      o.start()
      return { o, k }
    })
    f.connect(g).connect(r.out)
    motor = { g, set: (v) => os.forEach(({ o, k }) => o.frequency.setTargetAtTime((38 + v * 62) * k, r.c.currentTime, 0.08)) }
  }
  motor.g.gain.setTargetAtTime(speed * 0.055, r.c.currentTime, 0.07)
  motor.set(speed)
}

let hum: { g: GainNode; f: BiquadFilterNode } | null = null
let hushed = false
const level = () => (on() && !hushed ? 0.03 : 0)
/** Air in the studio. Runs while sound is on, steps back while a film plays. */
export function tide() {
  if (!hum) {
    if (!on()) return
    const r = get()
    const g = r.c.createGain()
    g.gain.value = 0
    const f = r.c.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.value = 420
    ;[110, 110.6, 165, 220.5].forEach((hz, i) => {
      const o = r.c.createOscillator()
      o.type = i === 3 ? 'triangle' : 'sawtooth'
      o.frequency.value = hz
      const v = r.c.createGain()
      v.gain.value = [0.5, 0.5, 0.28, 0.3][i]
      o.connect(v).connect(f)
      o.start()
    })
    const slow = r.c.createOscillator()
    const depth = r.c.createGain()
    slow.frequency.value = 0.07
    depth.gain.value = 200
    slow.connect(depth).connect(f.frequency)
    slow.start()
    f.connect(g).connect(r.out)
    hum = { g, f }
  }
  hum.g.gain.setTargetAtTime(level(), hum.g.context.currentTime, 0.6)
}
export function hush(v: boolean) {
  hushed = v
  tide()
}
document.addEventListener('visibilitychange', tide)

/* The party behind the lift doors: a held loop whose filter opens with them. */
const BPM = 112
const BEAT = 60 / BPM
let club: { g: GainNode; f: BiquadFilterNode; next: number; n: number; start: number } | null = null
export function party(loud: number, open: number) {
  if (!on() || loud < 0.01) {
    if (club) club.g.gain.setTargetAtTime(0, club.g.context.currentTime, 0.12)
    if (club && club.g.context.currentTime > club.next + 1) club.next = 0
    return
  }
  const r = get()
  const now = r.c.currentTime
  if (!club) {
    const g = r.c.createGain()
    g.gain.value = 0
    const f = r.c.createBiquadFilter()
    f.type = 'lowpass'
    f.Q.value = 1.1
    f.connect(g).connect(r.out)
    const s = r.c.createGain()
    s.gain.value = 0.35
    g.connect(s).connect(r.wet)
    club = { g, f, next: 0, n: 0, start: 0 }
  }
  const k = club
  if (k.next < now - 0.2) {
    k.next = k.start = now + 0.05
    k.n = 0
  }
  k.g.gain.setTargetAtTime(loud * (0.5 + open * 0.35), now, 0.12)
  k.f.frequency.setTargetAtTime(260 * 36 ** open, now, 0.08)
  const env = (t: number, peak: number, len: number) => {
    const g = r.c.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(peak, t + 0.004)
    g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    g.connect(k.f)
    return g
  }
  // Half beats: kick on, hat off, a log drum answering.
  while (k.next < now + 0.2) {
    const t = k.next
    const i = k.n % 16
    if (i % 2 === 0) tone(r, t, 170, 46, 0.07, env(t, 0.75, 0.3), 0.3)
    else air(r, t, 'highpass', 7000, 6000, 0.05, 0.7, env(t, 0.24, 0.09), 0.1)
    if (i % 4 === 2) air(r, t, 'bandpass', 1500, 1300, 0.05, 0.9, env(t, 0.4, 0.17), 0.18)
    const log = [0, 73.4, 0, 73.4, 98, 0, 87.3, 0, 0, 73.4, 0, 110, 98, 0, 65.4, 73.4][i]
    if (log) {
      tone(r, t + BEAT / 4, log * 2, log, 0.045, env(t + BEAT / 4, 0.42, 0.3), 0.3, 'triangle')
    }
    k.next += BEAT / 2
    k.n++
  }
}
/** Place inside the current beat, 0 to 1. Follows the music when it plays and keeps time when it doesn't. */
export const beat = () => {
  const t = club && club.next && on() ? club.g.context.currentTime - club.start : performance.now() / 1000
  return (((t / BEAT) % 1) + 1) % 1
}

/* The can: a held hiss, and the ball inside when it is shaken. */
let nozzle: { g: GainNode; f: BiquadFilterNode } | null = null
export function hiss(force: number) {
  if (!on() || force <= 0) {
    nozzle?.g.gain.setTargetAtTime(0, nozzle.g.context.currentTime, 0.03)
    return
  }
  const r = get()
  if (!nozzle) {
    const g = r.c.createGain()
    g.gain.value = 0
    const f = r.c.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.value = 5200
    f.Q.value = 0.7
    const n = r.c.createBufferSource()
    n.buffer = r.noise
    n.loop = true
    n.connect(f).connect(g).connect(r.out)
    n.start()
    nozzle = { g, f }
  }
  nozzle.g.gain.setTargetAtTime(0.13 * force, r.c.currentTime, 0.02)
  nozzle.f.frequency.setTargetAtTime(4700 + Math.random() * 1100, r.c.currentTime, 0.05)
}
export function rattle() {
  if (!on()) return
  const r = get()
  ;[0, 0.07, 0.15, 0.21, 0.3].forEach((d, i) => {
    const t = r.c.currentTime + d
    const f = 2300 + (i % 2) * 700
    tone(r, t, f, f * 0.97, 0.05, voice(r, t, 0.09, 0.001, 0.06, 0.25), 0.06, 'triangle')
    air(r, t, 'bandpass', 4200, 3600, 0.02, 3, voice(r, t, 0.14, 0.001, 0.025, 0.2), 0.03)
  })
}
