import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import '@fontsource-variable/anybody/wdth.css'
import '@fontsource-variable/instrument-sans/index.css'
import './styles/base.css'
import './styles/shell.css'
import './styles/home.css'
import './styles/pages.css'
import './styles/controls.css'
import './styles/scenes.css'
import './styles/looks.css'
import './styles/wall.css'
import './styles/product.css'
import './styles/mobile.css'
import { mediaUrl } from './data/assets'
import App from './App'

document.documentElement.style.setProperty('--wordmark', `url("${mediaUrl('wordmark', 1600)}")`)
document.documentElement.style.setProperty('--bird', `url("${mediaUrl('bird', 720)}")`)

// After a new release an open tab may ask for a file that no longer exists. Reload once to catch up.
addEventListener('vite:preloadError', (e) => {
  const last = Number(sessionStorage.getItem('bolapsd.reload') ?? 0)
  if (Date.now() - last < 20000) return
  sessionStorage.setItem('bolapsd.reload', String(Date.now()))
  e.preventDefault()
  location.reload()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
