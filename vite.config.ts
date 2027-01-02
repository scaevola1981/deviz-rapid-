import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const nodeEnv = (
  globalThis as { process?: { env?: Record<string, string | undefined> } }
).process?.env;
const base = nodeEnv?.VITE_BASE_PATH || '/';

export default defineConfig({
  base,
  optimizeDeps: {
    exclude: ['input-switch-polyfill'],
  },
  plugins: [
    {
      name: 'fix-input-switch-polyfill-css-asset',
      transform(code, id) {
        if (
          id.includes('input-switch-polyfill') &&
          code.includes("import.meta.resolve('./input-switch-polyfill.css')")
        ) {
          return code.replace(
            "import.meta.resolve('./input-switch-polyfill.css')",
            "new URL('./input-switch-polyfill.css', import.meta.url).href",
          );
        }
        return null;
      },
    },
    react(),
    tailwindcss(),
    VitePWA({
      base,
      registerType: 'autoUpdate',
      includeAssets: [
        'favicon.svg',
        'icons/apple-touch-icon.png',
        'icons/icon-192.png',
        'icons/icon-512.png',
      ],
      manifest: {
        id: base,
        name: 'DevizRapid — Oferte și Devize PDF',
        short_name: 'DevizRapid',
        description:
          'Aplicație offline-first pentru meșteri din România: oferte și devize PDF rapid de pe telefon.',
        lang: 'ro',
        theme_color: '#00246D',
        background_color: '#FDFEFF',
        display: 'standalone',
        orientation: 'portrait',
        scope: base,
        start_url: base,
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,ttf}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
