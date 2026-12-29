import type { AssetId } from './assets'

export const INSTAGRAM = 'https://www.instagram.com/bolapsd____/'

export type Moment = { when: string; title: string; text: string; image?: AssetId; source: { label: string; url: string } }

const deeds = { label: 'Deeds Magazine', url: 'https://www.deedsmag.com/stories/this-life-i-live-is-forever-inside-the-most-controversial-polo-in-nigerian-streetwear' }
const os = { label: 'OriginalShift', url: 'https://originalshift.substack.com/p/bolapsd-took-being-local-global-and' }
const events = { label: 'bolapsd.xyz events', url: 'https://www.bolapsd.xyz/pages/events' }

export const moments: Moment[] = [
  { when: '2023', title: 'It starts beside a day job', text: 'Adebola Olaniyan launches the label in Lagos while designing at Ashluxe. Artwork he made for other brands paid for it. Two months in he drops the rockstar direction and designs what he would wear himself. The polo comes out of that.', source: deeds },
  { when: '7 July 2024', title: 'Showcase', text: 'A free collection viewing with try-on pieces and a sound policy. Nothing was for sale.', image: 'poster2024', source: events },
  { when: 'Late 2024', title: 'The belt', text: 'The first Chopper Belts. The artist ThatBoyPNG airbrushes each one, so every belt is a single work.', image: 'boxes', source: os },
  { when: 'July 2025', title: 'Basement Party', text: 'Landmark, Lagos. Three days in the making, and the subject of the first episode of BOLAPSD TV.', image: 'poster2025', source: events },
  { when: '3 July 2026', title: 'The pink one', text: 'The League Polo is cut as a dress with laced sides, the first version designed for women.', image: 'pinkF', source: deeds },
  { when: '18 July 2026', title: 'Basement, again', text: 'Landmark Club House, 8pm. It happens once a year and only once.', image: 'poster2026', source: events },
]

export type Film = { id: string; title: string; by: string; poster: AssetId }
export const films: Film[] = [
  { id: '9DQqVaCQGMk', title: 'BOLAPSD TV Episode 1: Basement Party Lagos', by: 'The build-up, the basement and the aftermath', poster: 'crowd' },
  { id: 'S_ptlTzBJPY', title: 'Inside Lagos’ Bolapsd Basement Party', by: 'Short film with the people who came', poster: 'trophy' },
]

export const press = [
  { title: 'BOLAPSD took being local global', outlet: 'OriginalShift', date: 'December 2026', url: os.url },
  { title: 'Bold Lagos energy: Summer 2026', outlet: 'Simon Says Drip', date: 'September 2026', url: 'https://simonsaysdrip.com/news/bolapsd-summer-2026-collection/' },
  { title: 'Inside the most controversial polo in Nigerian streetwear', outlet: 'Deeds Magazine', date: 'July 2026', url: deeds.url },
  { title: 'Architect of the new wave', outlet: 'Asteroid', date: 'May 2026', url: 'https://asteroidmag.com/bolapsd-architect-of-the-new-wave/' },
  { title: 'Budding: fashion & streetwear edition', outlet: 'The DIY Collective', date: 'October 2025', url: 'https://thediycollective.com/2025/10/01/budding-fashion-streetwear-edition/' },
]
