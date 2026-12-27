import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [
    react(),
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
