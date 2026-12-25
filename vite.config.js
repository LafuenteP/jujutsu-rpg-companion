/**
 * Configuração do Vite: React e PWA (o app funciona sem internet com a última versão vista).
 * As ferramentas em HTML, os GIFs e as cinematics ficam fora do precache e usam cache em tempo de
 * execução, para sempre pegar a versão mais nova quando há internet.
 */
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'Jujutsu: Antes do Gojo',
        short_name: 'Jujutsu',
        description: 'Guia digital dos jogadores. Tóquio, anos 80.',
        lang: 'pt-BR',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#0e0d10',
        theme_color: '#0e0d10',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // páginas, scripts e dados ficam salvos pra funcionar sem internet
        globPatterns: ['**/*.{js,css,html,json,png,svg}'],
        // gifs.json, cinematicas e ferramentas mudam sempre: não ficam presos no precache
        globIgnores: ['gifs/**', 'cinematicas/**', 'ferramentas/**'],
        navigateFallbackDenylist: [/^\/ferramentas\//, /^\/gifs\//],
        runtimeCaching: [
          {
            // ferramentas (tabuleiro, árvore, roleta): sempre a versão mais nova; sem internet, a última vista
            urlPattern: ({ url }) => url.pathname.startsWith('/ferramentas/'),
            handler: 'NetworkFirst',
            options: { cacheName: 'ferramentas', networkTimeoutSeconds: 4 },
          },
          {
            // lista de GIFs: busca a versão nova; sem internet, usa a última
            urlPattern: ({ url }) => url.pathname === '/gifs/gifs.json',
            handler: 'NetworkFirst',
            options: { cacheName: 'gifs-lista' },
          },
          {
            // fontes do Google
            urlPattern: ({ url }) =>
              url.origin.includes('fonts.googleapis.com') || url.origin.includes('fonts.gstatic.com'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'fontes',
              expiration: { maxEntries: 40, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
          {
            // GIFs: salvos quando vistos pela primeira vez
            urlPattern: ({ url }) => url.pathname.startsWith('/gifs/') && url.pathname.endsWith('.gif'),
            handler: 'CacheFirst',
            options: { cacheName: 'gifs', expiration: { maxEntries: 120 } },
          },
        ],
      },
    }),
  ],
})
