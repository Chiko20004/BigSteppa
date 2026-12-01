import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // Installable app with offline support: the app itself is cached on the
    // phone, so it opens with no signal (your data comes from Firestore's cache).
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png', 'favicon.png'],
      manifest: {
        name: 'BigSteppa',
        short_name: 'BigSteppa',
        description: 'Gym, sport and calorie tracker',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        background_color: '#17191c',
        theme_color: '#17191c',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // The barcode decoder (.wasm) is cached too, so scanning foods you've
        // saved works with no signal.
        globPatterns: ['**/*.{js,css,html,png,woff2,wasm}'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: '/index.html',
        // The step-sync route is the server's, never the cached app.
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
})
