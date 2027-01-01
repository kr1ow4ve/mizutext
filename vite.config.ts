import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    base: env.VITE_BASE_PATH || '/',
    plugins: [react()],
    server: {
      host: true, // Позволяет подключаться к серверу с телефона и других девайсов в локальной сети
      port: 3000,
      strictPort: false,
    },
  };
});
