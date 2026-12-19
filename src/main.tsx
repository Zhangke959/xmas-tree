import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './app/App'
import './styles.css'

// Mobile keyboards shrink the *visual* viewport while `position: fixed` keeps
// hugging the layout viewport; the sheet then appears to swallow the scene (or
// the page pans and the tree scrolls out of sight). Pin #root to the visible
// box and let the layout size itself in percentages of that box.
function trackViewport() {
  const root = document.documentElement
  const apply = () => {
    const viewport = window.visualViewport
    const height = viewport?.height ?? window.innerHeight
    const top = viewport?.offsetTop ?? 0
    root.style.setProperty('--app-h', `${Math.round(height)}px`)
    root.style.setProperty('--app-top', `${Math.round(top)}px`)
  }
  apply()
  window.visualViewport?.addEventListener('resize', apply)
  window.visualViewport?.addEventListener('scroll', apply)
  window.addEventListener('resize', apply)
  // WeChat's WebView scrolls the document to reveal a focused input, which drags
  // fixed layers (and the whole scene) up out of view. The app never scrolls by
  // design, so pin the document back to the top whenever anything tries.
  window.addEventListener(
    'scroll',
    () => {
      if (window.scrollY !== 0) window.scrollTo(0, 0)
    },
    { passive: true },
  )
}

trackViewport()

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
