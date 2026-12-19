import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './app/App'
import './styles.css'

// Mobile keyboards shrink the *visual* viewport while `position: fixed` keeps
// hugging the layout viewport, and some WebViews (WeChat/X5) scroll or pan the
// document to reveal a focused input and then leave it panned, which drags the
// scene off screen. This keeps a CSS box glued to whichever part of the page is
// actually visible, follows panning, and re-pins the document whenever a kit
// tries to scroll it.
function trackViewport() {
  const root = document.documentElement

  const editing = () => {
    const element = document.activeElement
    return Boolean(element && (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA'))
  }

  const apply = () => {
    const viewport = window.visualViewport
    const focused = editing()
    // offsetTop > 0 means the WebView panned the page; following it keeps the
    // shell covering the visible strip instead of sliding up off screen.
    const top = Math.max(0, Math.round(viewport?.offsetTop ?? window.scrollY ?? 0))
    const available = window.innerHeight - top
    const height = focused
      ? Math.min(available, Math.round(viewport?.height ?? available))
      : available
    root.style.setProperty('--app-h', `${height}px`)
    root.style.setProperty('--app-top', `${top}px`)
    const chip = document.getElementById('viewport-chip')
    if (chip) {
      chip.textContent = `vh ${Math.round(viewport?.height ?? -1)} top ${top} in ${window.innerHeight} sy ${window.scrollY} ${
        focused ? 'kbd' : 'idle'
      }`
    }
  }

  const pin = () => {
    if (window.scrollY !== 0) window.scrollTo(0, 0)
    if (document.documentElement.scrollTop !== 0) document.documentElement.scrollTop = 0
    if (document.body.scrollTop !== 0) document.body.scrollTop = 0
    // The shell used to be an implicit scroll container (overflow: hidden is
    // still scrollable), and the browser scrolled it to reveal the focused
    // input, which pushed the scene off the top. Reset every ancestor of the
    // focused field as well, the editable panel body excepted.
    let node: HTMLElement | null = document.activeElement as HTMLElement | null
    while (node && node !== document.body) {
      if (!node.classList.contains('panel-body') && node.scrollTop !== 0) node.scrollTop = 0
      node = node.parentElement
    }
    for (const selector of ['.app', '#root']) {
      const element = document.querySelector<HTMLElement>(selector)
      if (element && element.scrollTop !== 0) element.scrollTop = 0
    }
  }

  const settle = () => {
    pin()
    apply()
  }

  settle()
  window.visualViewport?.addEventListener('resize', settle)
  window.visualViewport?.addEventListener('scroll', apply)
  window.addEventListener('resize', settle)
  window.addEventListener('scroll', apply, { passive: true })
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
