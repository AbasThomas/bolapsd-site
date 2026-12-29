import type { AssetId } from './assets'

export type Look = { image: AssetId; wearing?: string[] }
export type Lookbook = { id: string; title: string; note: string; looks: Look[]; source: string }

/** Titles are the brand's own page names (L002, L004 …) or the published collection name. */
export const lookbooks: Lookbook[] = [
  {
    id: 'summer-2026',
    title: 'Summer 2026',
    note: 'Metallic jerseys, mesh and red on a court. Published 25 September 2026.',
    looks: [
      { image: 'summer0', wearing: ['division-jersey'] },
      { image: 'summer2', wearing: ['division-jersey'] },
      { image: 'summer3', wearing: ['league-mesh-tracksuit-set'] },
      { image: 'summer1', wearing: ['division-jersey'] },
    ],
    source: 'https://simonsaysdrip.com/news/bolapsd-summer-2026-collection/',
  },
  {
    id: 'l005',
    title: 'L005',
    note: 'The Blue League Polo, shot between orange lockers.',
    looks: [
      { image: 'locker6', wearing: ['blue-league-polo', 'league-tracksuit-pants'] },
      { image: 'locker1', wearing: ['blue-league-polo', 'league-tracksuit-pants'] },
      { image: 'lockerPants', wearing: ['league-tracksuit-pants'] },
    ],
    source: 'https://www.bolapsd.xyz/pages/l005',
  },
  {
    id: 'studio',
    title: 'League studio',
    note: 'One white cabinet, one black phone, four League pieces.',
    looks: [
      { image: 'greenM', wearing: ['green-league-polo'] },
      { image: 'blueN', wearing: ['blue-league-polo', 'league-tracksuit-pants'] },
      { image: 'eagleM', wearing: ['eagle-stripe-jersey'] },
      { image: 'whiteM', wearing: ['white-league-polo'] },
    ],
    source: 'https://www.bolapsd.xyz/products/bolapsd-streetsouk-polo',
  },
  {
    id: 'l002',
    title: 'L002',
    note: 'Stairwell and car park, with the BolaPsd script drawn across the frame.',
    looks: [{ image: 'stairs8' }, { image: 'stairs3' }, { image: 'stairs4' }, { image: 'stairs6' }],
    source: 'https://www.bolapsd.xyz/pages/l002',
  },
  {
    id: 'l11',
    title: 'L11',
    note: 'Two photographs, almost black. Look for the emblem still selected in the shadow.',
    looks: [{ image: 'select2' }, { image: 'select1' }],
    source: 'https://www.bolapsd.xyz/pages/l11',
  },
]
