import { useSeo } from '../lib/seo'
import { A } from '../components/Transition'

export default function Lost() {
  useSeo('Page not found | bolapsd', 'This page doesn’t exist.')
  return (
    <main id="main" className="lost" data-light="0.7 0.03 0.06">
      <h1 data-lit>Taped off</h1>
      <p>There’s nothing at this address. The piece may have moved, or the link has a typo.</p>
      <A to="/shop" className="btn btn-full">
        Go to the shop
      </A>
    </main>
  )
}
