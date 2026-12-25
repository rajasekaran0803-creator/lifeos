/// <reference types="vitest" />
import { defineConfig } from "vitest/config"
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages serves project sites from /<repo-name>/. The deploy workflow sets VITE_BASE; locally it stays '/'.
const base = process.env.VITE_BASE ?? '/'

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'LifeOS', short_name: 'LifeOS',
        description: 'Tasks, habits, goals, notes and focus time in one calm place.',
        theme_color: '#232323', background_color: '#F2F2EE', display: 'standalone', start_url: base, scope: base,
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }]
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,woff2}'] }
    })
  ],
  test: { environment: 'node', globals: true }
})
