import { defineConfig, loadEnv, type Plugin, type PluginOption } from 'vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { appAnalyticsScript, measurementId } from './scripts/analytics';
import { PRIVACY_PATH } from './scripts/seo/template';
import { COUNTY_SLUGS } from './scripts/seo/slugs';

// The static pages scripts/prerender.ts writes after the build: /box/<id>/ and /<county>/…
// (~2,700 of them). Navigations there must reach the server, not the SPA shell, and they stay
// out of the precache.
const STATIC_PAGE_ROOTS = ['box', PRIVACY_PATH.slice(1, -1), ...Object.values(COUNTY_SLUGS)];

/**
 * Google Analytics, only when the build has VITE_GA_MEASUREMENT_ID (scripts/analytics.ts): the
 * tag goes where index.html says `<!--analytics-->`, right after the #incoming-link script.
 * Without the variable the placeholder is just removed, and no Google code ships.
 */
function analytics(id: string | null): Plugin {
  return {
    name: 'ibox-analytics',
    transformIndexHtml(html) {
      if (!html.includes('<!--analytics-->')) throw new Error('index.html lost its <!--analytics--> placeholder');
      return html.replace('<!--analytics-->', appAnalyticsScript(id));
    },
  };
}

// React Compiler (stable Babel build) memoizes components and hooks at build time.
// It needs Babel 7: babel-plugin-react-compiler 1.0 mis-parses Babel 8's AST, so @babel/core
// stays on ^7 (@rolldown/plugin-babel ^0.3 is fine with Babel 7).
// Functions it can't analyze are left as written (unmemoized); `COMPILER_REPORT=1 bun run build`
// lists which ones were compiled and which were skipped, and why.
function reactCompiler(): PluginOption[] {
  const report = process.env.COMPILER_REPORT === '1';
  const compiled: string[] = [];
  const skipped: string[] = [];
  const logger = {
    logEvent(filename: string | null, event: { kind: string; fnName?: string | null; detail?: unknown }) {
      const where = `${filename?.split('/src/')[1] ?? filename}:${event.fnName ?? '(anonymous)'}`;
      if (event.kind === 'CompileSuccess') compiled.push(where);
      else if (event.kind === 'CompileError' || event.kind === 'CompileSkip') {
        const detail = event.detail as { reason?: string; options?: { reason?: string } } | undefined;
        skipped.push(`${filename?.split('/src/')[1] ?? filename} — ${detail?.reason ?? detail?.options?.reason ?? event.kind}`);
      }
    },
  };
  return [
    babel({ presets: [reactCompilerPreset(report ? ({ logger } as never) : undefined)] }),
    {
      name: 'react-compiler-report',
      apply: 'build',
      closeBundle() {
        if (!report) return;
        console.log(`\nReact Compiler: ${compiled.length} compiled, ${skipped.length} skipped`);
        for (const line of compiled.sort()) console.log(`  compiled ${line}`);
        for (const line of [...new Set(skipped)].sort()) console.log(`  skipped ${line}`);
      },
    },
  ];
}

export default defineConfig(({ mode }) => ({
  plugins: [
    analytics(measurementId(loadEnv(mode, process.cwd(), 'VITE_').VITE_GA_MEASUREMENT_ID)),
    react(),
    ...reactCompiler(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'icons/*.png'],
      manifest: {
        // A stable identity for the installed app, whatever start_url becomes
        id: '/',
        name: 'i郵箱地圖',
        short_name: 'i郵箱地圖',
        lang: 'zh-TW',
        dir: 'ltr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        // No orientation lock: phones and tablets in landscape get the side panel layout
        categories: ['navigation', 'utilities'],
        // Splash screen is the teal icon on teal; theme matches the page's light theme-color.
        background_color: '#1bbabc',
        theme_color: '#ffffff',
        description: '在地圖上查詢全台中華郵政ｉ郵箱的位置、地址與即時可用箱位。',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        // Android's richer install sheet (narrow) and desktop Chrome's (wide). Taken from the app
        // with mocked availability; not precached (globPatterns has no webp)
        screenshots: [
          { src: '/screenshots/narrow-list.webp', sizes: '824x1678', type: 'image/webp', form_factor: 'narrow', label: '附近的ｉ郵箱，依可用箱格排序' },
          { src: '/screenshots/narrow-detail.webp', sizes: '824x1678', type: 'image/webp', form_factor: 'narrow', label: 'ｉ郵箱的即時可用箱格' },
          { src: '/screenshots/wide-detail.webp', sizes: '1920x1200', type: 'image/webp', form_factor: 'wide', label: '地圖與ｉ郵箱的即時可用箱格' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,json}'],
        // The share image, docs and install-sheet screenshots are never needed offline; the English box data (non-Chinese
        // locales only) is cached by the .json runtime rule below on first use
        globIgnores: ['og-image.png', 'docs/**', 'i18n/**', 'screenshots/**', ...STATIC_PAGE_ROOTS.map((root) => `${root}/**`)],
        navigateFallbackDenylist: [new RegExp(`^/(?:${STATIC_PAGE_ROOTS.join('|')})(?:/|$)`), /^\/(?:sitemap\.xml|robots\.txt|llms\.txt)$/],
        maximumFileSizeToCacheInBytes: 10 * 1024 * 1024, // 10 MB
        runtimeCaching: [
          {
            urlPattern: /.*\.json$/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'data-cache',
              networkTimeoutSeconds: 10,
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 // 24 hours
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          }
        ]
      },
      devOptions: {
        enabled: true
      }
    })
  ],
  // Base path for GitHub Pages - change this if deploying to a subdirectory
  // e.g., '/ibox-easymap/' for https://username.github.io/ibox-easymap/
  base: '/',
  // maplibre-gl v6 resolves its worker relative to its own module URL; pre-bundling moves it
  // into node_modules/.vite/deps, where the worker file doesn't exist, so serve it as-is in dev.
  optimizeDeps: {
    exclude: ['maplibre-gl'],
  },
  server: {
    port: 5173,
    proxy: {
      // Proxy API requests to iBox in development
      '/api/ibox': {
        target: 'https://ezpost.post.gov.tw',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/ibox/, '/ibox/E_MAP'),
        secure: true,
      },
    },
  },
  build: {
    // Output directory
    outDir: 'dist',
    // Generate source maps for debugging
    sourcemap: false,
  },
}));
