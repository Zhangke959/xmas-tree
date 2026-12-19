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

  const editing = () => {
    const element = document.activeElement
    return Boolean(element && (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA'))
  }

  // With no field focused the shell fills the layout viewport exactly; while a
  // field is focused it follows the visual viewport so the sheet stays above the
  // keyboard. (Some WebViews report a stale visual height after the keyboard
  // closes, which used to leave a black band under the sheet.)
  const box = () => {
    const viewport = window.visualViewport
    const focused = editing()
    const height = focused
      ? Math.min(viewport?.height ?? window.innerHeight, window.innerHeight)
      : window.innerHeight
    const top = focused ? viewport?.offsetTop ?? 0 : 0
    root.style.setProperty('--app-h', `${Math.round(height)}px`)
    root.style.setProperty('--app-top', `${Math.round(top)}px`)
  }

  const pin = () => {
    if (window.scrollY !== 0) window.scrollTo(0, 0)
    if (document.documentElement.scrollTop !== 0) document.documentElement.scrollTop = 0
    if (document.body.scrollTop !== 0) document.body.scrollTop = 0
  }

  const settle = () => {
    box()
    pin()
  }

  box()
  pin()
  window.visualViewport?.addEventListener('resize', settle)
  window.visualViewport?.addEventListener('scroll', settle)
  window.addEventListener('resize', settle)
  window.addEventListener('scroll', pin, { passive: true })
  document.addEventListener('focusin', settle)
  document.addEventListener('focusout', () => window.setTimeout(settle, 60))
  // Panels that change height (e.g. the letter switch) can make the WebView
  // re-scroll or report a stale viewport a beat later; a cheap heartbeat keeps
  // the shell glued to the real box without any visible jitter.
  window.setInterval(settle, 400)
}

trackViewport()

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
