import type { Product } from '../data/products'

export type RGB = [number, number, number]
/* The studio's lamps. All five come from the brand's own pictures. */
export const LAMP = {
  green: [0.07, 0.47, 0.05] as RGB, // the supplied campaign shot
  orange: [0.85, 0.42, 0.03] as RGB, // L005 lockers
  rose: [0.75, 0.1, 0.2] as RGB, // pink polo and flyer script
  red: [0.7, 0.03, 0.06] as RGB, // the tape
  white: [0.42, 0.42, 0.4] as RGB, // studio cabinet pictures
}
export const attr = (c: RGB) => c.join(' ')

const byCloth: Record<string, RGB> = {
  '#bb001b': LAMP.green, '#c9102c': LAMP.green, '#c4000f': LAMP.green, '#651437': LAMP.rose,
  '#073d2d': LAMP.rose, '#127a2e': LAMP.orange, '#0f2c4a': LAMP.orange, '#1c2c4c': LAMP.orange, '#1f4a43': LAMP.orange,
  '#ef7fae': LAMP.rose, '#f0a3b8': LAMP.rose, '#d14d7d': LAMP.rose, '#d9d9d9': LAMP.green, '#5a1622': LAMP.red,
  '#4c4f55': LAMP.red, '#7eb2da': LAMP.rose, '#5f86a3': LAMP.rose, '#c08d2c': LAMP.orange, '#a5865f': LAMP.orange, '#8a7440': LAMP.orange,
}
const dark = [LAMP.red, LAMP.green, LAMP.orange, LAMP.rose]
/** Dark cloth needs a lamp behind it to be seen at all, so it gets the strongest ones in turn. */
export const lightFor = (p: Product): RGB => byCloth[p.cloth] ?? dark[p.slug.length % dark.length]

/** The other side of a garment, when BOLAPSD photographed one. */
export const backOf = (p: Product) => p.images.find((i) => /^(red|white|black|triple|green|division|eagle|track|emTop|emBlack|emRed)B$/.test(i))

type Listener = (c: RGB) => void
let set: Listener = () => {}
export const onLight = (f: Listener) => void (set = f)
/** For scenes that choose their own light while running. */
export const setLight = (c: RGB) => set(c)

let hit: (v: number) => void = () => {}
export const onPulse = (f: (v: number) => void) => void (hit = f)
/** A knock on the light, 0 to 1. For anything that hits the room. */
export const pulse = (v: number) => hit(v)
