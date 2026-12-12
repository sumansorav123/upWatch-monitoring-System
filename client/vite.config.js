import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev proxy: /api requests go to the Express backend so cookies/CSRF work same-site.
// Production prefers same-site deployment (Express serves the built frontend).
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
});