import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const securityHeaders = {
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",        // required by React/Ant Design inline styles
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https://api.dicebear.com",
    "font-src 'self' data:",
    "connect-src 'self' ws://localhost:8080 wss://localhost:8080",
    "frame-ancestors 'none'",
  ].join('; '),
}

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@fastkesh/shared': path.resolve(__dirname, '../shared/src'),
    },
  },
  server: {
    port: 5174,
    headers: securityHeaders,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        secure: false,
      },
      '/ws': {
        target: 'http://localhost:8080',
        ws: true,
        changeOrigin: true,
      },
    },
  },
})
