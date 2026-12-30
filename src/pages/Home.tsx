import { useSeo } from '../lib/seo'
import { mediaUrl } from '../data/assets'
import { Hero } from '../components/home/Hero'
import { Turn } from '../components/home/Turn'
import { CloseUp } from '../components/home/CloseUp'
import { Reel } from '../components/home/Reel'
import { Fitting } from '../components/Fitting'
import { Years } from '../components/home/Years'
import { SprayWall } from '../components/home/SprayWall'
import { Chapters } from '../components/home/Chapters'
import { Basement } from '../components/home/Basement'

export default function Home() {
  useSeo(
    'bolapsd | This life I live is forever',
    'Lagos streetwear by Adebola Olaniyan. League polos, jerseys, tracksuits and Emberline, est. MMXXIII.',
    mediaUrl('tape', 1200),
    { '@context': 'https://schema.org', '@type': 'Brand', name: 'BOLAPSD', slogan: 'This life I live is forever', logo: mediaUrl('bird', 720), sameAs: ['https://www.instagram.com/bolapsd____/', 'https://bolapsd.xyz/'] },
  )
  return (
    <main id="main">
      <Hero />
      <Turn />
      <CloseUp />
      <Fitting />
      <Years />
      <Reel />
      <Basement />
      <SprayWall />
      <Chapters />
    </main>
  )
}
