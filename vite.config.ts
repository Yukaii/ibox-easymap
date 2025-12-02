import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  // Base path for GitHub Pages - change this if deploying to a subdirectory
  // e.g., '/ipost-easymap/' for https://username.github.io/ipost-easymap/
  base: '/',
  server: {
    port: 5173,
    proxy: {
      // Proxy API requests to iPost in development
      '/api/ipost': {
        target: 'https://ezpost.post.gov.tw',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/ipost/, '/ibox/E_MAP'),
        secure: true,
      },
    },
  },
  build: {
    // Output directory
    outDir: 'dist',
    // Generate source maps for debugging
    sourcemap: false,
    // Minify output
    minify: 'esbuild',
  },
});
