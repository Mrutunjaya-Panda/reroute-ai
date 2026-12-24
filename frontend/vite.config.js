import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const backend = { target: 'http://127.0.0.1:5000', changeOrigin: true };

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: { '/api': backend, '/health': backend, '/ready': backend },
  },
});
