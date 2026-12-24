import {StrictMode} from 'react'
import {createRoot} from 'react-dom/client'
import './styles/palette.css'
import './styles/index.css'
import Root from './app/Root.jsx'
import './styles/shapes.css'
import {isEmbed, embedScreen} from './app/embed.js'
import {PublicPrivacyPage} from './features/profile/PrivacyPages.jsx'
import {signedInKey} from './features/auth/demoAuth.js'
import {Capacitor} from '@capacitor/core'
import {startTranslator} from './i18n'
import {ErrorBoundary} from './components/ErrorBoundary.jsx'

// Inside the Android app the real system status bar is used, so the mock iPhone one is hidden.
if (Capacitor.isNativePlatform()) {
  document.documentElement.classList.add('native')
  // Android back button: close an open dialog, else go back a screen, else leave the app.
  import('@capacitor/app').then(({App}) =>
    App.addListener('backButton', () => {
      const dialog = document.querySelector('dialog[open]')
      if (dialog) dialog.close()
      else if ((history.state?.masrifIndex ?? 0) > 0) history.back()
      else App.exitApp()
    })
  )
}

const publicPath = location.pathname.replace(/\/$/, '')
const hasPublicPage = !isEmbed && ['/privacy', '/account-deletion', '/support'].includes(publicPath)

// Each browser launch starts at the splash. In-app routing starts after mount.
// Overview frames (embed mode) instead start pinned to the requested screen.
if (isEmbed) {
  document.documentElement.classList.add('embed')
  history.replaceState(null, '', embedScreen || '/')
} else if (hasPublicPage || location.search === '?view=overview' || location.search === '?view=overview&') {
  // keep the overview view across refresh
} else {
  sessionStorage.removeItem(signedInKey)
  if (location.pathname !== '/' || location.search || location.hash || history.state)
    history.replaceState(null, '', '/')
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>{hasPublicPage ? <PublicPrivacyPage path={publicPath} /> : <Root />}</ErrorBoundary>
  </StrictMode>
)

// Follows the BM / EN setting on every screen.
startTranslator()
