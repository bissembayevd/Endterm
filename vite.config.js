import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import pwaPlugin from './scripts/pwaPlugin.js';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const path = (env.VITE_BASE_PATH || '/Endterm/').trim().replace(/^\/+|\/+$/g, '');
  return {
    base: path ? `/${path}/` : '/',
    plugins: [react(), pwaPlugin(env.VITE_API_BASE_URL || '')],
    server: { proxy: { '/api': { target: env.VITE_API_BASE_URL || 'http://127.0.0.1:8000', changeOrigin: true } } },
  };
});
