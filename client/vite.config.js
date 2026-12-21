import process from 'node:process';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiUrl = (process.env.VITE_API_URL ?? env.VITE_API_URL ?? '').trim();

  if (command === 'build' && mode === 'production' && !apiUrl) {
    throw new Error(
      'Missing required VITE_API_URL for production build. Set VITE_API_URL (e.g. https://<your-backend-host>/api) in your deployment environment before running npm run build.'
    );
  }

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: 'http://localhost:5000',
          changeOrigin: true,
        },
        '/uploads': {
          target: 'http://localhost:5000',
          changeOrigin: true,
        },
      },
    },
  };
});

