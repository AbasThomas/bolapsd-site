/**
 * Every photograph and graphic on the site is registered here once and used by id.
 *
 * - Shopify files are BOLAPSD's own uploads, served from the brand's CDN in the width we ask for.
 * - `npm run assets:pull` downloads them into public/media and the site switches to the local copies.
 * - New material needs no entry here: see src/media/drop/README.md.
 */
import local from './local-media.json'

const SHOP = 'https://cdn.shopify.com/s/files/1/0727/3303/2735/files/'
const SITE = 'https://www.bolapsd.xyz/'

export type Asset = {
  /** Remote file: a Shopify file name, or a full URL for press-hosted campaign frames. */
  file: string
  v?: number
  /** width / height, so space is reserved before the image arrives. */
  ratio: number
  alt: string
  /** Page the image was published on. */
  source: string
}

const pack = (file: string, v: number, alt: string, page: string, ratio = 0.8): Asset => ({
  file,
  v,
  ratio,
  alt,
  source: SITE + page,
})

const press = (file: string, ratio: number, alt: string, source: string): Asset => ({ file, ratio, alt, source })

const SUB = 'https://substack-post-media.s3.amazonaws.com/public/images/'
const OS = 'https://originalshift.substack.com/p/bolapsd-took-being-local-global-and'
const SSD = 'https://simonsaysdrip.com/wp-content/uploads/2026/09/instasave.website_'
const SSDP = 'https://simonsaysdrip.com/news/bolapsd-summer-2026-collection/'

export const assets = {
  // Identity
  wordmark: pack('website_bd741c51-9c38-42e2-a272-bc8966a9cfff.png', 1746004712, 'bolapsd', '', 3699 / 1164),
  bird: pack('B_LOGO.png', 1785349541, 'BOLAPSD B emblem', 'pages/l10', 1),

  // Campaign
  tape: pack(
    'IMG_0810_7ee5f9f8-c023-4938-a9bf-3b5f6adfcf6a.jpg',
    1793381745,
    'Model seen from behind in the Couture Combat Flannel, red bolapsd tape around her arm and across the mirror',
    'password',
    1170 / 1728,
  ),
  locker1: pack(
    'lead_never_followblue_polo_up_saturday_www.bolapsd.xyz5pm_eastern_timeready_to_ship_internati_1.jpg',
    1785340114,
    'Two views of a model in the Blue League Polo between orange lockers',
    'pages/l005',
    1.25,
  ),
  locker6: pack(
    'lead_never_followblue_polo_up_saturday_www.bolapsd.xyz5pm_eastern_timeready_to_ship_internati_6.jpg',
    1785340115,
    'Model crouching against orange lockers in the Blue League Polo and track pants',
    'pages/l005',
    1.25,
  ),
  lockerPants: pack('for_websitee.jpg', 1767831441, 'League Tracksuit Pants worn in a locker hallway', 'products/bolapsd-track-pants', 3699 / 2605),
  stairs3: pack('r3_0b545311-af05-47ec-b85e-6e7a271c192f.jpg', 0, 'Model in a black B emblem longsleeve against a wire fence', 'pages/l002', 1.5),
  stairs4: pack('r4.jpg', 0, 'Diptych: model on a staircase, and in a red script baby tee', 'pages/l002', 1.5),
  stairs6: pack('r6.jpg', 0, 'Diptych: black longsleeve and red script baby tee', 'pages/l002', 1.5),
  stairs8: pack('r8.jpg', 0, 'Diptych: red baby tee with the bolapsd script running up the front', 'pages/l002', 1.5),
  select1: pack('800993338_18379381117232200_6143217268722609704_n.jpg', 1789007616, 'Black and white photograph with small B emblems selected in the shadow', 'pages/l11'),
  select2: pack('800696448_18379381132232200_842663014449848887_n.jpg', 1789007614, 'Silhouette of a head with the B emblem inside a selection box', 'pages/l11'),
  basementStage: pack(
    'BASEMENT_EDITORIAL_LAGOSphotography-_sr_odey_artwork-_shalemaloneset_design-_bolapsd_______pr_12.jpg',
    1785250086,
    'Basement 2025: a performer beside a neon B emblem in red light',
    'pages/l004',
  ),
  poster2025: pack('bolapsd_basement_party.jpg', 1751484430, 'Basement Party poster, Landmark, Lagos, 2025', 'pages/events'),
  poster2026: pack('bolapsd_basement_party.png', 1783479456, 'Basement Party poster: Lagos 26, July 18th, 8pm, Landmark Club House', 'pages/events'),
  poster2024: pack('shcase_430x.jpg', 1725800114, 'BOLAPSD Showcase poster, 07-07-2024: collection viewing, no sales, try-on pieces', 'pages/events'),
  trophy: press(SUB + 'c93cccd5-8203-4dc8-b35e-64a43eda896f_1920x2560.jpeg', 0.75, 'Large B emblem sculpture standing on a set', OS),
  crowd: press(SUB + '30db38c1-fb8b-4dd4-9ee6-787674840ad0_3072x4096.jpeg', 0.75, 'Black and white crowd in front of a B emblem stage', OS),
  boxes: press(SUB + '002bbfb8-5a23-4b6d-8d96-4e2567b78771_1440x1920.jpeg', 0.75, 'Hand holding red B emblem buckles over boxes and airbrushed belts', OS),
  summer0: press(SSD + '822726456_18089879183662966_1080617233171438186_n-1.webp', 0.8, 'Summer 2026: two people in metallic shorts and a jersey on a timber deck', SSDP),
  summer1: press(SSD + '817624899_18089879198662966_750221836515818490_n.webp', 0.8, 'Summer 2026: Division Jersey and black track shorts beside a grill', SSDP),
  summer2: press(SSD + '817967389_18089879075662966_2990905226075242323_n.webp', 0.8, 'Summer 2026: jersey and silver track shorts on a red court', SSDP),
  summer3: press(SSD + '817624911_18089879150662966_5586845655229331863_n.webp', 0.8, 'Summer 2026: black metallic tee and mesh track pants on a blue court', SSDP),

  // League polos
  redF: pack('RED_LEAGUE_POLO_FRONT.jpg', 1769596132, 'Red League Polo, front', 'products/bolapsd-polo-red'),
  redB: pack('RED_LEAGUE_POLO_BACK.jpg', 1769596132, 'Red League Polo, back with 23', 'products/bolapsd-polo-red'),
  redD: pack('bolapsd_red_polo_ecommerce_detail_flat.jpg', 1767824749, 'Red League Polo, embroidered crest and rider', 'products/bolapsd-polo-red', 2 / 3),
  whiteF: pack('WHITE_LEAGUE_POLO_FRONT.jpg', 1769596109, 'White League Polo, front', 'products/bolapsd-polo-white'),
  whiteB: pack('WHITE_LEAGUE_POLO_BACK.jpg', 1769596109, 'White League Polo, back with 23', 'products/bolapsd-polo-white'),
  whiteM: pack('WHITE_LEAGUE_POLO_FRONT_MODEL.jpg', 1769596109, 'White League Polo worn beside an open drawer', 'products/bolapsd-polo-white', 1463 / 2048),
  whiteN: pack('WHITE_LEAGUE_POLO_BACK_MODEL.jpg', 1767753246, 'White League Polo worn, back view', 'products/bolapsd-polo-white', 1463 / 2048),
  blackF: pack('BLACK_LEAGUE_POLO_FRONT.jpg', 1769596160, 'Black League Polo, front', 'products/bolapsd-polo'),
  blackB: pack('BLACK_LEAGUE_POLO_BACK.jpg', 1769596160, 'Black League Polo, back with 23 in gold', 'products/bolapsd-polo'),
  blackD: pack('BOLAPSD_POLO_FRONT_BLACK_DETAIL.jpg', 1767824645, 'Black League Polo, sleeve number and crest', 'products/bolapsd-polo'),
  tripleF: pack('TRIPLE_BLACK_LEAGUE_POLO_FRONT.jpg', 1779473179, 'Triple Black League Polo, front', 'products/bolapsd-polo-triple-black'),
  tripleB: pack('TRIPLE_BLACK_LEAGUE_POLO_BACK.jpg', 1779473179, 'Triple Black League Polo, back with 23', 'products/bolapsd-polo-triple-black'),
  blueF: pack('bolapsd_polo_ecommerce_blue_flat.jpg', 1769596074, 'Blue League Polo, front', 'products/bolapsd-polo-blue', 2 / 3),
  blueM: pack('BLUE_LEAGUE_POLO_FRONT_MODEL.jpg', 1769596074, 'Blue League Polo worn with track pants', 'products/bolapsd-polo-blue', 1463 / 2048),
  blueN: pack('BLUE_LEAGUE_POLO_BACK_MODEL.jpg', 1767829089, 'Blue League Polo worn, back view with 23', 'products/bolapsd-polo-blue', 1463 / 2048),
  greenF: pack('GREEN_LEAGUE_POLO_FRONT.jpg', 1773450763, 'Green League Polo, front', 'products/bolapsd-streetsouk-polo'),
  greenB: pack('DSC0175_1.png', 1773450763, 'Green League Polo, back with 23 in red', 'products/bolapsd-streetsouk-polo', 2 / 3),
  greenM: pack('GREEN_LEAGUE_POLO_FRONT_MODEL1.jpg', 1773450763, 'Portrait in the Green League Polo', 'products/bolapsd-streetsouk-polo', 1463 / 2048),
  greenN: pack('GREEN_LEAGUE_POLO_FRONT_MODEL2.jpg', 1773450763, 'Green League Polo worn, full length', 'products/bolapsd-streetsouk-polo', 1463 / 2048),
  greenO: pack('GREEN_LEAGUE_POLO_BACK_MODEL.jpg', 1773450763, 'Green League Polo worn, back view', 'products/bolapsd-streetsouk-polo', 1463 / 2048),
  pinkF: pack('PINK_LEAGUE_POLO_FRONT.jpg', 1783020391, 'Pink League Polo Dress with laced sides', 'products/bolapsd-pink-league-polo-dress'),
  matureF: pack('IMG_0415.heic', 1788988368, 'Mature Polo laid on a plaster floor', 'collections/new', 0.75),

  // Jerseys and tracksuits
  divisionF: pack('BOLAPSD_DIVISION_JERSEY_FRONT.jpg', 1788988859, 'Division Jersey, front', 'products/bolapsd-metallic-jersey'),
  divisionB: pack('BOLAPSD_DIVISION_JERSEY_BACK.jpg', 1788988859, 'Division Jersey, back', 'products/bolapsd-metallic-jersey'),
  eagleB: pack('DSC0202_1.png', 1769596007, 'Eagle Stripe Jersey, back with 25', 'products/bolapsd-streetsouk-jersey', 2 / 3),
  eagleF: pack('DSC0198.png', 1769596007, 'Eagle Stripe Jersey, front', 'products/bolapsd-streetsouk-jersey', 2 / 3),
  eagleM: pack('EAGLE_STRIPE_JERSEY_FRONT_MODEL.jpg', 1769596007, 'Eagle Stripe Jersey worn, on the phone', 'products/bolapsd-streetsouk-jersey', 1463 / 2048),
  trackF: pack('LEAGUE_TRACKSUIT_FRONT.jpg', 1773447192, 'League Tracksuit, front', 'products/bolapsd-league-tracksuit'),
  trackB: pack('LEAGUE_TRACKSUIT_BACK.jpg', 1773447192, 'League Tracksuit, back', 'products/bolapsd-league-tracksuit'),
  jacketH: pack('LEAGUE_TRACKSUIT_JACKET_HOOD.jpg', 1772922758, 'League Tracksuit Jacket with hood up', 'products/bolapsd-league-tracksuit-jacket'),
  jacketF: pack('LEAGUE_TRACKSUIT_JACKET_HOOD_FRONT.jpg', 1772922758, 'League Tracksuit Jacket, collar open', 'products/bolapsd-league-tracksuit-jacket'),
  meshF: pack('BOLAPSD_LEAGUE_MESH_TRACKSUIT_SET_front.jpg', 1788985383, 'League Mesh Tracksuit Set, front', 'products/bolapsd-black-tracksuit-set'),
  meshL: pack('IMG_0485.heic', 1788988368, 'League Mesh Tracksuit Set laid on concrete', 'products/bolapsd-black-tracksuit-set', 0.75),
  meshJ: pack('BOLAPSD_LEAGUE_MESH_TRACKSUIT_front.jpg', 1788985383, 'League Mesh Tracksuit Jacket, front', 'products/bolapsd-black-tracksuit-jacket'),

  // Tees and tanks
  coreF: pack('BOLAPSD_CORE_LOGO_TEE.jpg', 1777306067, 'Core Logo Tee, front', 'products/bolapsd-graphic-tee-2'),
  afterF: pack('BOLAPSD_AFTERIMAGE_TEE.jpg', 1777306067, 'After Image Tee, front', 'products/bolapsd-graphic-tee-1'),
  tankF: pack('BOLAPSD_ESSENTIAL_TANK_TOP_BLACK.png', 1779473183, 'Tank Top Black, front', 'products/bolapsd-essential-black-tank-top'),
  velocityF: pack('BOLAPSD_SWEAT_VELOCITY_RED_LINE_TEE1.jpg', 1778622493, 'Velocity Red Line Tee, front', 'products/bolapsd-sweat-velocity-red-line-tee'),

  // Emberline
  emDress: pack('BOLAPSD_EMBERLINE_DRESS.jpg', 1769596041, 'Emberline Off Shoulder Mini Dress', 'products/bolapsd-dress'),
  emTopF: pack('BOLAPSD_Emberline_2-Piece_Top_FRONT.jpg', 1777319741, 'Emberline Off Shoulder Top, front', 'products/bolapsd-emberline-off-shoulder-top'),
  emTopB: pack('BOLAPSD_Emberline_2-Piece_Top_BACK.jpg', 1777319914, 'Emberline Off Shoulder Top, back', 'products/bolapsd-emberline-off-shoulder-top'),
  emShorts: pack('BOLAPSD_Emberline_2-Piece_Shorts_FRONT.jpg', 1777319741, 'Emberline 2 Piece Shorts, front', 'products/bolapsd-female-shorts'),
  emBlackF: pack('BOLAPSD_Emberline_Romper_FRONT.jpg', 1772922757, 'Black Emberline Off Shoulder Romper, front', 'products/bolapsd-emberline-off-shoulder-romper'),
  emBlackB: pack('BOLAPSD_Emberline_Romper_BACK.jpg', 1772922755, 'Black Emberline Off Shoulder Romper, back', 'products/bolapsd-emberline-off-shoulder-romper'),
  emRedF: pack('BOLAPSD_Emberline_Romper_RED_FRONT.jpg', 1772922758, 'Red Emberline Off Shoulder Romper, front', 'products/bolapsd-red-emberline-off-shoulder-romper'),
  emRedB: pack('BOLAPSD_Emberline_Romper_RED_BACK.jpg', 1772922758, 'Red Emberline Off Shoulder Romper, back with script', 'products/bolapsd-red-emberline-off-shoulder-romper'),

  // Sweat
  glacier: pack('BOLAPSD_GLACIER_PERFORMANCE_LONGSLEEVE.jpg', 1774655089, 'Glacier Performance Longsleeve', 'collections/sweat'),
  reflective: pack('BOLAPSD_SWEAT_REFLECTIVE_TOP.jpg', 1774655087, 'Sweat Reflective Top', 'products/bolapsd-sweat-reflective-top'),
  hybrid: pack('BOLAPSD_HYBRID_LASER_PERFORMANCE_TANK.jpg', 1774655086, 'Hybrid Laser Performance Tank', 'products/bolapsd-hybrid-laser-performance-tank'),
  blueSet: pack('BOLAPSD_BLUE_2_PIECE.jpg', 1774798131, 'Blue Sculpt Two Piece Set', 'products/bolapsd-blue-sculpt-two-piece-set'),
  pinkJacket: pack('BOLAPSD_PINK_SCULPT_DEFINITION_JACKET.jpg', 1774655089, 'Pink Sculpt Definition Jacket', 'products/bolapsd-pink-sculpt-definition-jacket'),
  briefs: pack('BOLAPSD_SWEAT_BRIEFS_BACK_2IN1.jpg', 1774697051, 'Sweat 2-in-1 Briefs Pack', 'products/bolapsd-sweat-briefs'),

  // Accessories
  capBlack: pack('bolapsd_black1_skullcap_ecommerce_front_flat.jpg', 1763030640, 'Black Skull Cap, embroidered emblem', 'products/bolapsd-skully', 2 / 3),
  capBlackM: pack('BOLAPSD_LOGO_SKULLY_ECOMMERCE.jpg', 1736502485, 'Black Skull Cap worn', 'products/bolapsd-skully', 2 / 3),
  capRed: pack('bolapsd_red_skullcap_ecommerce_front_flat.jpg', 1763025107, 'Red Skull Cap', 'products/bolapsd-red-skull-cap', 2 / 3),
  capRedD: pack('bolapsd_red1_skullcap_ecommerce_front_flat.jpg', 1763025107, 'Red Skull Cap, embroidered emblem', 'products/bolapsd-red-skull-cap', 2 / 3),
  capGrey: pack('bolapsd_grey1_skullcap_ecommerce_front_flat.jpg', 1763025107, 'Grey Skull Cap, embroidered emblem', 'products/bolapsd-skully-grey', 2 / 3),
  capBurgundy: pack('bolapsd_burgundy_skullcap_ecommerce_front_flat.jpg', 1763025107, 'Burgundy Skull Cap', 'products/bolapsd-burgundy-skull-cap', 2 / 3),
  capCoffee: pack('bolapsd_coffee_skullcap_ecommerce_front_flat.jpg', 1773450450, 'Coffee Skull Cap', 'products/bolapsd-coffee-skull-cap', 2 / 3),
  beanieBlack: pack('BOLAPSD_KHAKI_RIBBED_LOGO_BEANIE_BLACK.jpg', 1794003934, 'Ribbed Logo Beanie in black', 'collections/new'),
  beanieYellow: pack('BOLAPSD_KHAKI_RIBBED_LOGO_BEANIE_YELLOW.jpg', 1794003934, 'Ribbed Logo Beanie in yellow', 'collections/new'),
  beaniePink: pack('BOLAPSD_KHAKI_RIBBED_LOGO_BEANIE_PINK.jpg', 1794003934, 'Ribbed Logo Beanie in pink', 'collections/new'),
  belt1: pack('bolapsd_belt_5f837ca2-5f59-429c-9d03-e48d757672d3.jpg', 1769604096, 'Chopper Belt with red airbrushing and enamel buckle', 'products/bolapsd-chopper-belt'),
  belt2: pack('3_5b99eb82-92d3-48e7-be5c-6a855f7906da.jpg', 1769604096, 'Chopper Belt with blue and green airbrushing', 'products/bolapsd-chopper-belt'),
  belt3: pack('BELT_6.jpg', 1736500493, 'Chopper Belt, coiled', 'products/bolapsd-chopper-belt', 900 / 1120),
  cuffSilver: pack('BOLAPSD_CUFF_BRACELET_SILVER.jpg', 1793997801, 'Cuff Bracelet Silver', 'collections/frontpage'),
  cuffGold: pack('BOLAPSD_CUFF_BRACELET_GOLD.jpg', 1793997801, 'Cuff Bracelet Gold', 'collections/frontpage'),
} satisfies Record<string, Asset>

export type AssetId = keyof typeof assets
/** A registered id, or the URL of a dropped-in file. */
export type MediaRef = AssetId | `drop:${string}`

/** Which sizes of each photograph are in public/media, and the format each one came in. */
const localMap = local as Record<string, Record<string, string>>

export const getAsset = (id: AssetId): Asset => assets[id]

export function mediaUrl(id: AssetId, width: number): string {
  const have = localMap[id]
  if (have) {
    const sizes = Object.keys(have).map(Number).sort((a, b) => a - b)
    // 1600 is enough for everything but the stitching scene, which goes very close.
    const size = sizes.find((s) => s >= Math.min(width, width > 1700 && id === 'redD' ? 2200 : 1600)) ?? sizes[sizes.length - 1]
    return `/media/${id}-${size}.${have[size]}`
  }
  const a: Asset = assets[id]
  if (a.file.startsWith(SUB)) {
    return `https://substackcdn.com/image/fetch/w_${width},c_limit,f_auto,q_auto:good/${encodeURIComponent(a.file)}`
  }
  if (a.file.startsWith('http')) return a.file
  return `${SHOP}${a.file}?${a.v ? `v=${a.v}&` : ''}width=${width}`
}

/* Drop folder: files placed in src/media/drop are picked up by name. */
const dropped = import.meta.glob('../media/drop/*.{jpg,jpeg,png,webp,avif,mp4,webm}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

const dropByName = Object.fromEntries(
  Object.entries(dropped).map(([path, url]) => [path.split('/').pop()!.replace(/\.\w+$/, ''), url]),
)

export const dropFile = (name: string): string | undefined => dropByName[name]
/** All dropped files called `<prefix>-1`, `<prefix>-2`, … in order. */
export const dropSeries = (prefix: string): string[] =>
  Object.keys(dropByName)
    .filter((n) => n.startsWith(prefix + '-') && /^\d+$/.test(n.slice(prefix.length + 1)))
    .sort((a, b) => Number(a.split('-').pop()) - Number(b.split('-').pop()))
    .map((n) => dropByName[n])
