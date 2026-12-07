import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // Base path sesuai nama repo GitHub
  base: '/mediatrack-dqh/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt', // Minta user konfirmasi update
      includeAssets: [
        'favicon.svg',
        'favicon.ico',
        'robots.txt',
        'apple-touch-icon.png',
        'og-image.svg',
        'og-image-login.svg',
        'og-image.png',
        'og-image-login.png',
        '404.html'
      ],
      manifest: {
        name: 'MEDIA TRACK - DQH \'AMMA',
        short_name: 'MediaTrack',
        description: 'Sistem Monitoring Divisi Media DQH \'Amma Sukoharjo',
        theme_color: '#059669',
        background_color: '#f8fafc',
        display: 'standalone',
        start_url: '/mediatrack-dqh/',
        scope: '/mediatrack-dqh/',
        // Icons dihapus karena file PNG tidak tersedia (pakai favicon SVG)
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024, // 5MB (naik dari 2MB)
        globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
        navigateFallback: '/mediatrack-dqh/404.html',
        // FIX PWA CACHE: paksa update versi baru
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
})