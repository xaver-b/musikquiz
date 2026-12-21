import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Name des GitHub-Repos = Unterordner auf GitHub Pages
const BASE = process.env.BASE_PATH || '/musikquiz/';

export default defineConfig({
  build: { chunkSizeWarningLimit: 1500 },
  base: BASE,
  plugins: [
    svelte(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Musik – Familien-Musikquiz',
        short_name: 'Musik',
        description: 'Spielt zufällige Songs über Spotify und dreht die Lösungskarte um',
        lang: 'de',
        theme_color: '#0a0612',
        background_color: '#0a0612',
        display: 'standalone',
        orientation: 'any',
        start_url: BASE,
        scope: BASE,
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallbackDenylist: [/^\/api/],
      },
    }),
  ],
  test: {
    environment: 'node',
  },
});
