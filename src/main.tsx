import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './app/App'
import './styles.css'

// Mobile keyboards shrink the *visual* viewport while `position: fixed` keeps
// hugging the layout viewport, and some WebViews (WeChat/X5) scroll the document
// to reveal a focused input. Either way the scene gets dragged off screen. This
// keeps a CSS box pinned to the visible area and re-pins the document whenever a
// kit tries to scroll it.
function trackViewport() {
  const root = document.documentElement
  const box = () => {
    const viewport = window.visualViewport
    const height = viewport?.height ?? window.innerHeight
    const top = viewport?.offsetTop ?? 0
    root.style.setProperty('--app-h', `${Math.round(height)}px`)
    root.style.setProperty('--app-top', `${Math.round(top)}px`)
  }

  const pin = () => {
    if (window.scrollY !== 0) window.scrollTo(0, 0)
    if (document.documentElement.scrollTop !== 0) document.documentElement.scrollTop = 0
    if (document.body.scrollTop !== 0) document.body.scrollTop = 0
  }

  // Keep pinning for a moment after keyboard transitions: the WebView scrolls
  // asynchronously, sometimes a couple of frames after focus/blur.
  let settle = 0
  const pinFor = () => {
    box()
    pin()
    clearInterval(settle)
    const until = Date.now() + 1200
    settle = window.setInterval(() => {
      pin()
      if (Date.now() > until) clearInterval(settle)
    }, 120)
  }

  box()
  window.visualViewport?.addEventListener('resize', pinFor)
  window.visualViewport?.addEventListener('scroll', box)
  window.addEventListener('resize', pinFor)
  window.addEventListener('scroll', pin, { passive: true })
  document.addEventListener('focusin', pinFor)
  document.addEventListener('focusout', () => window.setTimeout(pinFor, 60))
}

trackViewport()

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
