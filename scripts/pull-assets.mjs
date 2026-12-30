/**
 * npm run assets:pull
 * Downloads every registered photograph into public/media (480, 960 and 1600px) and points the site
 * at the local copies. Safe to re-run: files already there are skipped. --force fetches again.
 */
import { mkdir, writeFile, readFile, access } from 'node:fs/promises'
import { createServer } from 'vite'

const force = process.argv.includes('--force')
const MAP = 'src/data/local-media.json'
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const { assets } = await vite.ssrLoadModule('/src/data/assets.ts')
await vite.close()

const SHOP = 'https://cdn.shopify.com/s/files/1/0727/3303/2735/files/'
const url = (a, w) => {
  if (a.file.includes('substack-post-media')) return `https://substackcdn.com/image/fetch/w_${w},c_limit,f_auto,q_auto:good/${encodeURIComponent(a.file)}`
  if (a.file.startsWith('http')) return a.file
  return `${SHOP}${a.file}?${a.v ? `v=${a.v}&` : ''}width=${w}`
}
const EXT = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/avif': 'avif' }

await mkdir('public/media', { recursive: true })
const map = JSON.parse(await readFile(MAP, 'utf8'))
const failed = []
let bytes = 0
let got = 0
const jobs = Object.entries(assets)
const worker = async () => {
  for (let j = jobs.shift(); j; j = jobs.shift()) {
    const [id, a] = j
    // The stitching scene goes close enough to need a bigger one.
    const sizes = id === 'redD' ? [480, 960, 1600, 2200] : [480, 960, 1600]
    try {
      if (map[id] && !force) {
        await Promise.all(sizes.map((w) => access(`public/media/${id}-${w}.${map[id][w]}`)))
        continue
      }
    } catch {
      /* listed but missing: fetch it again */
    }
    try {
      const have = {}
      for (const w of sizes) {
        const r = await fetch(url(a, w), { headers: { Accept: 'image/webp,image/*' } })
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        // The server picks the smaller format for each size, so one photograph can come in two.
        const ext = EXT[r.headers.get('content-type')?.split(';')[0]]
        if (!ext) throw new Error('not an image')
        const data = Buffer.from(await r.arrayBuffer())
        bytes += data.length
        await writeFile(`public/media/${id}-${w}.${ext}`, data)
        have[w] = ext
      }
      map[id] = have
      got++
      console.log('saved', id)
    } catch (e) {
      failed.push(`${id}: ${e.message}`)
    }
  }
}
await Promise.all(Array.from({ length: 6 }, worker))
await writeFile(MAP, JSON.stringify(map, null, 2) + '\n')
console.log(`\n${got} downloaded (${(bytes / 1e6).toFixed(1)} MB), ${Object.keys(map).length} of ${Object.keys(assets).length} now local.`)
if (failed.length) console.log('Not downloaded (the site keeps using the remote file):\n  ' + failed.join('\n  '))
