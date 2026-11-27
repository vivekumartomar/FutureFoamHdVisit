import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'API_PROXY_');
  return {
    plugins: [react()],
    server: {
      host: '127.0.0.1',
      port: 5173,
      strictPort: true,
      fs: {
        strict: true,
        allow: [
          fileURLToPath(new URL('.', import.meta.url)),
          fileURLToPath(new URL('../../packages/shared/', import.meta.url)),
          fileURLToPath(new URL('../../node_modules/', import.meta.url)),
        ],
      },
      proxy: { '/api': { target: env.API_PROXY_TARGET || 'http://127.0.0.1:3001' } },
    },
    preview: { host: '127.0.0.1', port: 4173, strictPort: true },
  };
});
