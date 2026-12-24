import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

// Each deploy deletes the previous build's files, so a tab left open since before then can't load
// pages it hasn't visited yet. Reloading picks up the new build.
const RELOADED_AT = 'reloadedForNewBuildAt'
window.addEventListener('vite:preloadError', () => {
    const lastReload = Number(sessionStorage.getItem(RELOADED_AT))
    // don't loop if a file really is missing
    if (Date.now() - lastReload > 30_000) {
        sessionStorage.setItem(RELOADED_AT, String(Date.now()))
        window.location.reload()
    }
})

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
