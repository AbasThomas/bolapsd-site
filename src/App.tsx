import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Route, Routes } from 'react-router'
import { TransitionProvider } from './components/Transition'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { Menu } from './components/Menu'
import { Sheet } from './components/Sheet'
import { BagContents } from './components/BagContents'
import { QuickLook } from './components/QuickLook'
import { Stage } from './components/Stage'
import { Dock } from './components/Dock'
import { SoundButton } from './components/SoundButton'
import { SelectBox } from './components/SelectBox'
import { UiContext, type Ui } from './components/ui'
import { startScroll } from './lib/scroll'
import { sealToBag } from './lib/seal'
import { usePrefs } from './lib/prefs'

const Home = lazy(() => import('./pages/Home'))
const Shop = lazy(() => import('./pages/Shop'))
const Product = lazy(() => import('./pages/Product'))
const Lookbook = lazy(() => import('./pages/Lookbook'))
const Forever = lazy(() => import('./pages/Forever'))
const FittingRoom = lazy(() => import('./pages/FittingRoom'))
const Bag = lazy(() => import('./pages/Bag'))
const Checkout = lazy(() => import('./pages/Checkout'))
const Lost = lazy(() => import('./pages/Lost'))

class Catch extends Component<{ children: ReactNode }, { broke: boolean }> {
  state = { broke: false }
  static getDerivedStateFromError() {
    return { broke: true }
  }
  render() {
    if (!this.state.broke) return this.props.children
    return (
      <main className="lost">
        <h1>This page came unstuck</h1>
        <p>Reload to try again. Your bag is saved.</p>
        <button className="btn" type="button" onClick={() => location.reload()}>
          Reload
        </button>
      </main>
    )
  }
}

export default function App() {
  const [menu, setMenu] = useState(false)
  const [bag, setBag] = useState(false)
  const [quick, setQuick] = useState<string | null>(null)
  const { still } = usePrefs()
  useEffect(() => startScroll(), [still])
  // Buttons fill with light from where the pointer enters.
  useEffect(() => {
    const on = (e: PointerEvent) => {
      const b = (e.target as Element).closest?.<HTMLElement>('.btn')
      if (!b) return
      const r = b.getBoundingClientRect()
      b.style.setProperty('--x', e.clientX - r.left + 'px')
      b.style.setProperty('--y', e.clientY - r.top + 'px')
    }
    addEventListener('pointerover', on, { passive: true })
    return () => removeEventListener('pointerover', on)
  }, [])

  const ui = useMemo<Ui>(
    () => ({
      openMenu: () => setMenu(true),
      openBag: () => {
        setQuick(null)
        setBag(true)
      },
      quickLook: setQuick,
      seal: sealToBag,
    }),
    [],
  )
  const closeMenu = useCallback(() => setMenu(false), [])
  const closeBag = useCallback(() => setBag(false), [])
  const closeQuick = useCallback(() => setQuick(null), [])

  return (
    <UiContext.Provider value={ui}>
      <TransitionProvider>
        <Stage />
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Header />
        <Catch>
          <Suspense fallback={<main className="loading" aria-busy="true" />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/shop" element={<Shop />} />
              <Route path="/shop/:slug" element={<Product />} />
              <Route path="/lookbook" element={<Lookbook />} />
              <Route path="/forever" element={<Forever />} />
              <Route path="/fitting" element={<FittingRoom />} />
              <Route path="/bag" element={<Bag />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="*" element={<Lost />} />
            </Routes>
          </Suspense>
        </Catch>
        <Footer />
        <Menu open={menu} onClose={closeMenu} />
        <Sheet open={bag} onClose={closeBag} label="Bag" className="drawer">
          <div className="drawer-head">
            <h2>Bag</h2>
            <button type="button" onClick={closeBag}>
              Close
            </button>
          </div>
          <BagContents onNavigate={closeBag} />
        </Sheet>
        <QuickLook slug={quick} onClose={closeQuick} />
        <SelectBox />
        <Dock />
        <SoundButton />
      </TransitionProvider>
    </UiContext.Provider>
  )
}
