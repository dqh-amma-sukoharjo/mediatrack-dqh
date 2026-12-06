import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // ⬇️ INI YANG PENTING! Sesuai nama repo kamu
  base: '/mediatrack-dqh/',
  
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'favicon.ico', 'robots.txt', 'apple-touch-icon.png'],
      manifest: {
        name: 'MEDIA TRACK - DQH \'AMMA',
        short_name: 'MediaTrack',
        description: 'Sistem Monitoring Divisi Media DQH \'Amma Sukoharjo',
        theme_color: '#059669',
        background_color: '#f8fafc',
        display: 'standalone',
        // ⬇️ Tambahkan base path di manifest juga
        start_url: '/mediatrack-dqh/',
        scope: '/mediatrack-dqh/',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        // ⬇️ Tambahkan globPatterns untuk base path
        globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
        navigateFallback: '/mediatrack-dqh/404.html',
      },
    })
  ],
})