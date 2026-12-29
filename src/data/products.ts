/**
 * The catalogue. Rules:
 * - A product is here only if BOLAPSD published it and we have its official photograph.
 * - Anything we could not verify is left undefined, and the interface says so.
 * - Prices and stock are the last values indexed from bolapsd.xyz and the brand's Shop storefront
 *   before the store was locked. See research/product-research.md.
 */
import type { AssetId } from './assets'

export type Stock = 'available' | 'sold-out' | 'unconfirmed'
export type Category = 'polos' | 'jerseys' | 'tracksuits' | 'tees' | 'emberline' | 'sweat' | 'accessories'

export type Product = {
  slug: string
  name: string
  category: Category
  colour: string
  /** Colour sampled from the cloth, used for grounds and type. */
  cloth: string
  images: AssetId[]
  usd?: number
  ngn?: number
  stock: Stock
  /** undefined = the brand's sizes were not published where we could read them. [] = one size. */
  sizes?: string[]
  details?: string[]
  fit?: string
  chart?: { cols: string[]; rows: string[][] }
  isNew?: boolean
  source: string
}

const page = (h: string) => `https://www.bolapsd.xyz/products/${h}`
const NEW = 'https://www.bolapsd.xyz/collections/new'
const SWEAT = 'https://www.bolapsd.xyz/collections/sweat'
const XS_XXL = ['XS', 'S', 'M', 'L', 'XL', 'XXL']
const XS_3XL = [...XS_XXL, 'XXXL']
const S_XXL = ['S', 'M', 'L', 'XL', 'XXL']
const POLO = ['Embroidered', 'BPSD crest logo', '100% cotton']

export const categories: { id: Category; label: string }[] = [
  { id: 'polos', label: 'Polos' },
  { id: 'jerseys', label: 'Jerseys & shirts' },
  { id: 'tracksuits', label: 'Tracksuits' },
  { id: 'tees', label: 'Tees & tanks' },
  { id: 'emberline', label: 'Emberline' },
  { id: 'sweat', label: 'Sweat' },
  { id: 'accessories', label: 'Accessories' },
]

export const products: Product[] = [
  { slug: 'division-jersey', name: 'Division Jersey', category: 'jerseys', colour: 'Black / metallic grey', cloth: '#4c4f55', images: ['divisionF', 'divisionB', 'summer1'], usd: 92, ngn: 125000, stock: 'available', sizes: XS_3XL, isNew: true, source: page('bolapsd-metallic-jersey') },
  { slug: 'red-league-polo', name: 'Red League Polo', category: 'polos', colour: 'Red', cloth: '#bb001b', images: ['redF', 'redB', 'redD'], usd: 89, ngn: 120000, stock: 'sold-out', sizes: XS_XXL, details: POLO, source: page('bolapsd-polo-red') },
  { slug: 'cuff-bracelet-silver', name: 'Cuff Bracelet Silver', category: 'accessories', colour: 'Silver', cloth: '#a9a9a7', images: ['cuffSilver'], usd: 67, stock: 'available', sizes: [], isNew: true, source: NEW },
  { slug: 'league-mesh-tracksuit-set', name: 'League Mesh Tracksuit Set', category: 'tracksuits', colour: 'Black / burgundy', cloth: '#5a1622', images: ['meshF', 'meshL'], stock: 'sold-out', isNew: true, source: page('bolapsd-black-tracksuit-set') },
  { slug: 'after-image-tee', name: 'After Image Tee', category: 'tees', colour: 'Washed black', cloth: '#1c1b20', images: ['afterF'], usd: 65, stock: 'available', source: page('bolapsd-graphic-tee-1') },
  { slug: 'green-league-polo', name: 'Green League Polo', category: 'polos', colour: 'Green', cloth: '#073d2d', images: ['greenF', 'greenB', 'greenM', 'greenN', 'greenO'], usd: 92, stock: 'sold-out', sizes: XS_3XL, details: POLO, fit: 'Candice is 5’11 and wears a small.', source: page('bolapsd-streetsouk-polo') },
  { slug: 'black-emberline-romper', name: 'Black Emberline Off Shoulder Romper', category: 'emberline', colour: 'Black', cloth: '#101010', images: ['emBlackF', 'emBlackB'], usd: 89, ngn: 120000, stock: 'available', source: page('bolapsd-emberline-off-shoulder-romper') },
  { slug: 'league-tracksuit', name: 'League Tracksuit', category: 'tracksuits', colour: 'Navy / ice', cloth: '#1c2c4c', images: ['trackF', 'trackB'], usd: 179, stock: 'unconfirmed', sizes: S_XXL, source: page('bolapsd-league-tracksuit') },
  { slug: 'eagle-stripe-jersey', name: 'Eagle Stripe Jersey', category: 'jerseys', colour: 'Green / black', cloth: '#127a2e', images: ['eagleF', 'eagleB', 'eagleM'], usd: 89, stock: 'available', details: ['Mesh side panels for breathability', '3D silicone print Street Souk logo', 'Embroidered badge detailing', 'All-over sublimation print', 'Lightweight and breathable fit'], fit: 'Timi is 5’6 and wears an XS.', source: page('bolapsd-streetsouk-jersey') },
  { slug: 'chopper-belt', name: 'Airbrush Reversible Chopper Belt', category: 'accessories', colour: 'One of one', cloth: '#8d1f2d', images: ['belt1', 'belt2', 'belt3'], usd: 200, ngn: 250000, stock: 'sold-out', details: ['Reversible', 'Each belt airbrushed by the artist ThatBoyPNG, so no two match'], source: page('bolapsd-chopper-belt') },
  { slug: 'blue-league-polo', name: 'Blue League Polo', category: 'polos', colour: 'Navy', cloth: '#0f2c4a', images: ['blueF', 'blueN', 'blueM'], usd: 89, ngn: 120000, stock: 'sold-out', sizes: XS_XXL, details: POLO, fit: 'Fikayo is 6’0 and wears a medium.', source: page('bolapsd-polo-blue') },
  { slug: 'core-logo-tee', name: 'Core Logo Tee', category: 'tees', colour: 'Washed black', cloth: '#1a1a1c', images: ['coreF'], usd: 65, ngn: 90000, stock: 'available', sizes: S_XXL, chart: { cols: ['Size', 'Chest', 'Length', 'Shoulder'], rows: [['S', '52', '68', '50'], ['M', '55', '71', '53'], ['L', '58', '73', '56'], ['XL', '61', '75', '59'], ['XXL', '64', '77', '62']] }, source: page('bolapsd-graphic-tee-2') },
  { slug: 'ribbed-logo-beanie-black', name: 'Khaki Ribbed Logo Beanie Black', category: 'accessories', colour: 'Black', cloth: '#111111', images: ['beanieBlack'], stock: 'available', sizes: [], isNew: true, source: NEW },
  { slug: 'pink-league-polo-dress', name: 'Pink League Polo Dress', category: 'polos', colour: 'Pink', cloth: '#ef7fae', images: ['pinkF'], usd: 89, ngn: 120000, stock: 'unconfirmed', source: page('bolapsd-pink-league-polo-dress') },
  { slug: 'league-tracksuit-jacket', name: 'League Tracksuit Jacket', category: 'tracksuits', colour: 'Navy / ice', cloth: '#1c2c4c', images: ['jacketH', 'jacketF'], usd: 108, stock: 'unconfirmed', sizes: S_XXL, source: page('bolapsd-league-tracksuit-jacket') },
  { slug: 'white-league-polo', name: 'White League Polo', category: 'polos', colour: 'White', cloth: '#d9d9d9', images: ['whiteF', 'whiteB', 'whiteM', 'whiteN'], usd: 89, stock: 'sold-out', sizes: XS_XXL, source: page('bolapsd-polo-white') },
  { slug: 'cuff-bracelet-gold', name: 'Cuff Bracelet Gold', category: 'accessories', colour: 'Gold', cloth: '#c08d2c', images: ['cuffGold'], usd: 67, stock: 'available', sizes: [], isNew: true, source: NEW },
  { slug: 'black-league-polo', name: 'Black League Polo', category: 'polos', colour: 'Black / gold', cloth: '#0c0c0e', images: ['blackF', 'blackB', 'blackD'], usd: 89, ngn: 120000, stock: 'sold-out', sizes: XS_XXL, details: POLO, source: page('bolapsd-polo') },
  { slug: 'emberline-mini-dress', name: 'Emberline Off Shoulder Mini Dress', category: 'emberline', colour: 'Black', cloth: '#101010', images: ['emDress'], usd: 89, stock: 'available', source: page('bolapsd-dress') },
  { slug: 'mature-polo', name: 'Mature Polo', category: 'polos', colour: 'Washed charcoal', cloth: '#3a393b', images: ['matureF'], usd: 56, ngn: 75000, stock: 'sold-out', sizes: XS_XXL, isNew: true, source: page('bolapsd-mature-polo') },
  { slug: 'red-emberline-romper', name: 'Red Emberline Off Shoulder Romper', category: 'emberline', colour: 'Red', cloth: '#c4000f', images: ['emRedF', 'emRedB'], usd: 89, ngn: 120000, stock: 'unconfirmed', details: ['Off shoulder mini silhouette', 'Rhinestone detailing', 'Soft stretch fabric', 'Cotton spandex', 'BOLAPSD label'], source: page('bolapsd-red-emberline-off-shoulder-romper') },
  { slug: 'triple-black-league-polo', name: 'Triple Black League Polo', category: 'polos', colour: 'Black', cloth: '#111113', images: ['tripleF', 'tripleB'], usd: 89, ngn: 120000, stock: 'unconfirmed', source: page('bolapsd-polo-triple-black') },
  { slug: 'league-tracksuit-pants', name: 'League Tracksuit Pants', category: 'tracksuits', colour: 'Two colourways shown', cloth: '#1f4a43', images: ['lockerPants', 'blueN'], usd: 111, ngn: 150000, stock: 'sold-out', sizes: S_XXL, source: page('bolapsd-track-pants') },
  { slug: 'velocity-red-line-tee', name: 'Sweat Velocity Red Line Tee', category: 'sweat', colour: 'Black / red line', cloth: '#14161c', images: ['velocityF'], usd: 40, stock: 'sold-out', sizes: XS_3XL, details: ['100% cotton', 'Screen print on the back', 'Silicone logo on the front', 'Soft, structured fit'], source: page('bolapsd-sweat-velocity-red-line-tee') },
  { slug: 'red-skull-cap', name: 'Red Skull Cap', category: 'accessories', colour: 'Red', cloth: '#c9102c', images: ['capRed', 'capRedD'], usd: 25, stock: 'sold-out', sizes: [], source: page('bolapsd-red-skull-cap') },
  { slug: 'league-mesh-tracksuit-jacket', name: 'League Mesh Tracksuit Jacket', category: 'tracksuits', colour: 'Black / burgundy', cloth: '#5a1622', images: ['meshJ'], usd: 108, stock: 'sold-out', isNew: true, source: page('bolapsd-black-tracksuit-jacket') },
  { slug: 'emberline-top', name: 'Emberline Off Shoulder Top', category: 'emberline', colour: 'Black', cloth: '#101010', images: ['emTopF', 'emTopB'], usd: 59, stock: 'unconfirmed', source: page('bolapsd-emberline-off-shoulder-top') },
  { slug: 'glacier-longsleeve', name: 'Glacier Performance Longsleeve', category: 'sweat', colour: 'Ice blue fade', cloth: '#5f86a3', images: ['glacier'], stock: 'sold-out', source: SWEAT },
  { slug: 'coffee-skull-cap', name: 'Coffee Skull Cap', category: 'accessories', colour: 'Coffee', cloth: '#a5865f', images: ['capCoffee'], usd: 25, ngn: 36000, stock: 'sold-out', sizes: [], source: page('bolapsd-coffee-skull-cap') },
  { slug: 'tank-top-black', name: 'Tank Top Black', category: 'tees', colour: 'Black / white', cloth: '#141414', images: ['tankF'], usd: 30, ngn: 40000, stock: 'unconfirmed', source: page('bolapsd-essential-black-tank-top') },
  { slug: 'ribbed-logo-beanie-pink', name: 'Khaki Ribbed Logo Beanie Pink', category: 'accessories', colour: 'Pink', cloth: '#f0a3b8', images: ['beaniePink'], stock: 'available', sizes: [], isNew: true, source: NEW },
  { slug: 'blue-sculpt-set', name: 'Blue Sculpt Two Piece Set', category: 'sweat', colour: 'Light blue', cloth: '#7eb2da', images: ['blueSet'], stock: 'sold-out', source: SWEAT },
  { slug: 'emberline-shorts', name: 'Emberline 2 Piece Shorts', category: 'emberline', colour: 'Black', cloth: '#101010', images: ['emShorts'], usd: 15, ngn: 20000, stock: 'unconfirmed', source: page('bolapsd-female-shorts') },
  { slug: 'burgundy-skull-cap', name: 'Burgundy Skull Cap', category: 'accessories', colour: 'Burgundy', cloth: '#651437', images: ['capBurgundy'], usd: 25, stock: 'sold-out', sizes: [], source: page('bolapsd-burgundy-skull-cap') },
  { slug: 'sweat-reflective-top', name: 'Sweat Reflective Top', category: 'sweat', colour: 'Black / grey', cloth: '#15171d', images: ['reflective'], stock: 'sold-out', source: page('bolapsd-sweat-reflective-top') },
  { slug: 'black-skull-cap', name: 'Black Skull Cap', category: 'accessories', colour: 'Black', cloth: '#111111', images: ['capBlack', 'capBlackM'], usd: 25, ngn: 35000, stock: 'sold-out', sizes: [], details: ['100% cotton jersey fabric', 'Lightweight', 'Embroidered logo on front', 'Snug fit for layering or wearing solo', 'Suitable for all seasons'], source: page('bolapsd-skully') },
  { slug: 'pink-sculpt-jacket', name: 'Pink Sculpt Definition Jacket', category: 'sweat', colour: 'Pink', cloth: '#d14d7d', images: ['pinkJacket'], stock: 'sold-out', source: page('bolapsd-pink-sculpt-definition-jacket') },
  { slug: 'grey-skull-cap', name: 'Grey Skull Cap', category: 'accessories', colour: 'Grey', cloth: '#7b7b7b', images: ['capGrey'], usd: 25, ngn: 35000, stock: 'sold-out', sizes: [], source: page('bolapsd-skully-grey') },
  { slug: 'ribbed-logo-beanie-yellow', name: 'Khaki Ribbed Logo Beanie Yellow', category: 'accessories', colour: 'Yellow', cloth: '#8a7440', images: ['beanieYellow'], stock: 'available', sizes: [], isNew: true, source: NEW },
  { slug: 'hybrid-laser-tank', name: 'Hybrid Laser Performance Tank', category: 'sweat', colour: 'Black / grey', cloth: '#15171d', images: ['hybrid'], stock: 'sold-out', source: page('bolapsd-hybrid-laser-performance-tank') },
  { slug: 'sweat-briefs-pack', name: 'Sweat 2-in-1 Briefs Pack', category: 'sweat', colour: 'Black', cloth: '#111318', images: ['briefs'], usd: 40, stock: 'unconfirmed', source: page('bolapsd-sweat-briefs') },
  { slug: 'couture-combat-flannel', name: 'Couture Combat Flannel', category: 'jerseys', colour: 'Brown check', cloth: '#5d5147', images: ['tape'], stock: 'sold-out', isNew: true, source: NEW },
]

export const bySlug = (slug?: string) => products.find((p) => p.slug === slug)
/** Only something with a published price that was in stock can go in the bag. */
export const canBuy = (p: Product) => p.stock === 'available' && p.usd !== undefined
export const stockLabel: Record<Stock, string> = {
  available: 'In stock when last listed',
  'sold-out': 'Sold out',
  unconfirmed: 'Stock not confirmed',
}
export const related = (p: Product) =>
  [...products]
    .filter((q) => q.slug !== p.slug)
    .sort((a, b) => score(b, p) - score(a, p))
    .slice(0, 4)
const score = (q: Product, p: Product) =>
  (q.category === p.category ? 2 : 0) + (canBuy(q) ? 1.5 : 0) + (q.isNew && p.isNew ? 0.5 : 0)
