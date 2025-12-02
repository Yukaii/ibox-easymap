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
});
