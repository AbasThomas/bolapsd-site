import { useSeo } from '../lib/seo'
import { Title } from '../components/Title'
import { BagContents } from '../components/BagContents'

export default function Bag() {
  useSeo('Bag | bolapsd', 'Your BOLAPSD bag.')
  return (
    <main id="main" className="page-bag" data-light="0.7 0.03 0.06">
      <Title text="Bag" />
      <BagContents />
    </main>
  )
}
