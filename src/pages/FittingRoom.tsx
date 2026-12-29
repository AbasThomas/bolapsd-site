import { useSearchParams } from 'react-router'
import { Fitting } from '../components/Fitting'
import { useSeo } from '../lib/seo'

export default function FittingRoom() {
  const [q] = useSearchParams()
  useSeo('Fitting room | bolapsd', 'Mix real BOLAPSD pieces, shuffle a look and add it to your bag.')
  return (
    <main id="main">
      <Fitting key={q.get('body') ?? ''} start={q.get('body') ?? undefined} heading="h1" />
    </main>
  )
}

