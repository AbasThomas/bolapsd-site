import { bounds, cut, type Rule } from './cutout-core'

type Job = { id: number; url: string; width: number; rule: Rule }
const post = self as unknown as { postMessage(m: unknown, t?: Transferable[]): void }

self.onmessage = async ({ data }: MessageEvent<Job>) => {
  try {
    const r = await fetch(data.url)
    if (!r.ok) throw new Error('HTTP ' + r.status)
    const bmp = await createImageBitmap(await r.blob())
    const w = Math.min(data.width, bmp.width)
    const h = Math.round((w * bmp.height) / bmp.width)
    const c = new OffscreenCanvas(w, h)
    const g = c.getContext('2d', { willReadFrequently: true })!
    g.drawImage(bmp, 0, 0, w, h)
    bmp.close()
    const d = g.getImageData(0, 0, w, h)
    const photo = cut(d.data, w, h, data.rule)
    if (!photo) g.putImageData(d, 0, 0)
    const box = bounds(d.data, w, h)
    const out = c.transferToImageBitmap()
    post.postMessage({ id: data.id, out, photo, box }, [out])
  } catch (e) {
    post.postMessage({ id: data.id, error: String(e) })
  }
}
