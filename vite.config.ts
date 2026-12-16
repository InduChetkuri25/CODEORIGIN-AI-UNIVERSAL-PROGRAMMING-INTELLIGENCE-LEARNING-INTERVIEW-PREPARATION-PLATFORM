import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import tailwindcss from '@tailwindcss/vite'

const base = process.env.CODEORIGIN_BASE || '/'
export default defineConfig({
  base,
  plugins: [
    react(), tailwindcss(),
    VitePWA({
      disable: process.env.VITE_EDITION === 'android',
      registerType: 'autoUpdate',
      injectRegister: 'script',
      manifest: {
        name: 'CodeOrigin AI', short_name: 'CodeOrigin',
        description: 'Learn programming and practice coding online and offline.',
        theme_color: '#6045df', background_color: '#f7f8fc', display: 'standalone',
        scope: base, start_url: base, id: base,
        icons: [192,512].map(size => ({src: base+'icon-' + size + '.png', sizes: size+'x'+size, type:'image/png'}))
      },
      workbox: {
        clientsClaim: true,
        globPatterns: ['**/*.{html,js,mjs,css,wasm,json,zip,svg,png,webp,woff,woff2,gz,traineddata,webmanifest}'],
        maximumFileSizeToCacheInBytes: 18 * 1024 * 1024,
        navigateFallbackDenylist: [/^\/api\//, /^\/healthz/],
        cleanupOutdatedCaches: true
      }
    })
  ],
  server: {proxy:{'/api':'http://localhost:3000','/healthz':'http://localhost:3000'}},
  build: {target:'es2022'}
})
