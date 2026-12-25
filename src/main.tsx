import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App'
import { applyTheme, useUI } from './store/ui'
import { requestPersistence } from './lib/safety'
import { useSync } from './store/sync'
import './index.css'

applyTheme(useUI.getState().theme)
registerSW({ immediate: true })
requestPersistence()
useSync.getState().init()
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
