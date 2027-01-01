import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // Позволяет подключаться к серверу с телефона и других девайсов в локальной сети
    port: 3000,
    strictPort: false,
  },
});
