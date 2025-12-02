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
  // e.g., '/ibox-easymap/' for https://username.github.io/ibox-easymap/
  base: '/',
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
    // Minify output
    minify: 'esbuild',
  },
});
