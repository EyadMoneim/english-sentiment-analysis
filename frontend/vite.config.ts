import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': '/src',
    },
  },
  server: { host: 'localhost', port: 5173 },
  preview: { host: 'localhost', port: 5173 },
});
