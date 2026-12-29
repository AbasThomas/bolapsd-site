/**
 * Lifts a garment off its white studio background, from the original photograph, off the main
 * thread. White cloth inside the outline is untouched because only white connected to the edge goes.
 */
import { getAsset, mediaUrl, type AssetId } from '../data/assets'
import { bounds, cut, type Rule } from './cutout-core'

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const i = new Image()
    i.crossOrigin = 'anonymous'
    i.decoding = 'async'
    i.onload = () => res(i)
    i.onerror = () => rej(new Error('Image failed: ' + src))
    i.src = src
  })
}

const holed = /^(cuff|glacier|blueSet|capBlackM)/
const rule = (id: AssetId): Rule => ({
  floor: id.startsWith('white') || id === 'blackD' ? 250 : id.startsWith('cuff') ? 240 : 234,
  holes: holed.test(id),
  force: id === 'redD' || id === 'blackD',
})

type Reply = { id: number; out?: ImageBitmap; photo?: boolean; box?: number[]; error?: string }
const waiting = new Map<number, { res: (r: Reply) => void; rej: (e: Error) => void }>()
const threads: Worker[] = []
let serial = 0

function thread(): Worker | null {
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return null
  const max = (navigator.hardwareConcurrency ?? 2) > 4 ? 3 : 1
  if (threads.length < max) {
    try {
      const w = new Worker(new URL('./cutout.worker.ts', import.meta.url), { type: 'module' })
      w.onmessage = ({ data }: MessageEvent<Reply>) => {
        const p = waiting.get(data.id)
        waiting.delete(data.id)
        if (data.error) p?.rej(new Error(data.error))
        else p?.res(data)
      }
      threads.push(w)
      return w
    } catch {
      return null
    }
  }
  return threads[serial % threads.length]
}

const canvas = (w: number, h: number) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}

const cache = new Map<string, Promise<HTMLCanvasElement>>()

export function cutout(id: AssetId, width: number) {
  const key = id + width
  let hit = cache.get(key)
  if (!hit) {
    hit = make(id, width)
    hit.catch(() => cache.delete(key))
    cache.set(key, hit)
  }
  return hit
}

async function make(id: AssetId, width: number) {
  const url = new URL(mediaUrl(id, width), location.href).href
  const w = thread()
  if (w) {
    const n = ++serial
    const r = await new Promise<Reply>((res, rej) => {
      waiting.set(n, { res, rej })
      w.postMessage({ id: n, url, width, rule: rule(id) })
    })
    const c = canvas(r.out!.width, r.out!.height)
    c.getContext('2d')!.drawImage(r.out!, 0, 0)
    r.out!.close()
    if (r.photo) c.dataset.photo = '1'
    c.dataset.box = r.box!.join(' ')
    return c
  }
  const img = await loadImage(url)
  const cw = Math.min(width, img.naturalWidth)
  const c = canvas(cw, Math.round(cw / (img.naturalWidth / img.naturalHeight || getAsset(id).ratio)))
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.drawImage(img, 0, 0, c.width, c.height)
  const d = g.getImageData(0, 0, c.width, c.height)
  if (cut(d.data, c.width, c.height, rule(id))) c.dataset.photo = '1'
  else g.putImageData(d, 0, 0)
  c.dataset.box = bounds(d.data, c.width, c.height).join(' ')
  return c
}

/** The piece alone, cropped to its cloth. */
export async function piece(id: AssetId, width: number) {
  const c = await cutout(id, width)
  const [x, y, w, h] = c.dataset.box!.split(' ').map(Number)
  const out = canvas(w, h)
  out.getContext('2d')!.drawImage(c, x, y, w, h, 0, 0, w, h)
  return out
}
