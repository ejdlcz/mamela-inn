import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['pwa-icon.png'],
      manifest: {
        name: "Mamela's Inn PMS",
        short_name: "Mamela's PMS",
        description: "Property Management System for Mamela's Inn",
        theme_color: '#B8420F',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: '/mamela-inn/',
        scope: '/mamela-inn/',
        icons: [
          {
            src: 'pwa-icon.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webp}'],
        navigateFallback: '/mamela-inn/index.html',
      },
    }),
    // GitHub Pages serves 404.html for unknown paths such as /UserAccounts.
    {
      name: 'spa-fallback',
      apply: 'build',
      enforce: 'post',
      generateBundle(_, bundle) {
        const index = bundle['index.html'];
        if (index?.type === 'asset')
          this.emitFile({ type: 'asset', fileName: '404.html', source: index.source });
      },
    },
  ],
  // Relative base so the built site works from any URL path
  // (GitHub Pages project sites, subfolders, or a custom domain).
  base: './',
  test: {
    env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '', VITE_OWNER_USERNAME: '', VITE_OWNER_PASSWORD: '' },
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
});
