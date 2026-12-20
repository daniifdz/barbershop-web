/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

const DEFAULT_API = 'https://barbershop-booking-api-3ogu.onrender.com'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const shopName = env.VITE_SHOP_NAME || 'Barbería'
  // The API rejects local origins, so local runs go through this proxy.
  const proxy = {
    '/api': {
      target: env.API_PROXY_TARGET || DEFAULT_API,
      changeOrigin: true,
      rewrite: (path: string) => path.replace(/^\/api/, ''),
    },
  }
  const escaped = shopName.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')

  return {
    plugins: [
      react(),
      { name: 'shop-name', transformIndexHtml: (html: string) => html.replaceAll('%SHOP_NAME%', escaped) },
    ],
    server: { proxy },
    preview: { proxy },
    test: {
      environment: 'jsdom',
      setupFiles: './src/test/setup.ts',
      env: { VITE_API_URL: '', VITE_SHOP_NAME: '', VITE_SHOP_EMAIL: '' },
      restoreMocks: true,
      unstubEnvs: true,
    },
  }
})
