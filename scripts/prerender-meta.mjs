/**
 * Runs after the build. Writes one HTML file per route with its own title, description, canonical
 * and share image, plus 404.html, sitemap.xml and robots.txt. The live address comes from SITE_URL, or
 * from the host (Vercel, Netlify, Cloudflare Pages). Without VITE_OFFICIAL=true, search engines are asked
 * to stay away.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createServer, loadEnv } from 'vite'

const env = { ...loadEnv('production', process.cwd(), ''), ...process.env }
const official = env.VITE_OFFICIAL === 'true'
const host = env.SITE_URL || env.VERCEL_PROJECT_PRODUCTION_URL || env.URL || env.CF_PAGES_URL || ''
const SITE = host && (host.startsWith('http') ? host : 'https://' + host).replace(/\/$/, '')
const CONCEPT = 'An unofficial concept made for BOLAPSD. '
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const { products } = await vite.ssrLoadModule('/src/data/products.ts')
const { mediaUrl } = await vite.ssrLoadModule('/src/data/assets.ts')
await vite.close()

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const routes = [
  { path: '/bag', title: 'Bag | bolapsd', d: 'Your BOLAPSD bag.', hidden: true },
  { path: '/checkout', title: 'Checkout | bolapsd', d: 'Check out your BOLAPSD bag.', hidden: true },
  { path: '/404', title: 'Page not found | bolapsd', d: 'This page doesn’t exist.', hidden: true },
  { path: '/', title: 'bolapsd | This life I live is forever', d: 'Lagos streetwear by Adebola Olaniyan. League polos, jerseys, tracksuits and Emberline, est. MMXXIII.', img: 'tape' },
  { path: '/shop', title: 'Shop | bolapsd', d: 'League polos, jerseys, tracksuits, Emberline, Sweat and accessories by BOLAPSD.', img: 'redF' },
  { path: '/fitting', title: 'Fitting room | bolapsd', d: 'Mix real BOLAPSD pieces, shuffle a look and add it to your bag.', img: 'eagleM' },
  { path: '/lookbook', title: 'Lookbooks | bolapsd', d: 'Summer 2026, L005, L002, L11 and the League studio pictures by BOLAPSD.', img: 'locker6' },
  { path: '/forever', title: 'Forever | bolapsd', d: 'The story of BOLAPSD: how the label started, the Basement parties, films and press.', img: 'crowd' },
  ...products.map((p) => ({ path: `/shop/${p.slug}`, title: `${p.name} | bolapsd`, d: `${p.name} in ${p.colour.toLowerCase()} by BOLAPSD.`, img: p.images[0] })),
]
const base = await readFile('dist/index.html', 'utf8')
for (const r of routes) {
  const d = (official ? '' : CONCEPT) + r.d
  const share = `${SITE}/share.jpg`
  const pic = r.path.startsWith('/shop/') ? mediaUrl(r.img, 1200) : share
  const tags = [
    (!official || r.hidden) && '<meta name="robots" content="noindex" />',
    SITE && !r.hidden && `<link rel="canonical" href="${SITE}${r.path}" />`,
    SITE && !r.hidden && `<meta property="og:url" content="${SITE}${r.path}" />`,
    `<meta property="og:title" content="${esc(r.title)}" />`,
    `<meta property="og:description" content="${esc(d)}" />`,
    `<meta property="og:image" content="${esc(pic.startsWith('/') ? SITE + pic : pic)}" />`,
  ].filter(Boolean)
  const html = base
    .replace(/<title>.*?<\/title>/, `<title>${esc(r.title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(d)}" />`)
    .replace('</head>', `  ${tags.join('\n    ')}\n  </head>`)
  if (r.path === '/404') {
    await writeFile('dist/404.html', html)
    continue
  }
  const dir = 'dist' + (r.path === '/' ? '' : r.path)
  await mkdir(dir, { recursive: true })
  await writeFile(`${dir}/index.html`, html)
}
const open = routes.filter((r) => !r.hidden)
if (official && SITE) await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${open.map((r) => `  <url><loc>${SITE}${r.path}</loc></url>`).join('\n')}\n</urlset>\n`)
// Crawling stays allowed in concept mode, or nobody would read the noindex.
await writeFile('dist/robots.txt', `User-agent: *\nAllow: /\n${official && SITE ? `Sitemap: ${SITE}/sitemap.xml\n` : ''}`)
console.log(`${routes.length} pages written, ${official ? 'OFFICIAL' : 'concept'} mode${SITE ? ' for ' + SITE : ''}`)
if (!SITE) console.log('SITE_URL is not set, so link previews will miss their picture. Set it to the live address.')
if (official && !env.SITE_URL) console.log('Official mode without SITE_URL: canonical links use the host address.')
