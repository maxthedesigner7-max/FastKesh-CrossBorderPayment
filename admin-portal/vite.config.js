import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import process from 'node:process'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// Dev proxy target — override to run a second backend side by side (e.g. another worktree).
const API_TARGET = process.env.FASTKESH_API_TARGET || 'http://localhost:8080'

const securityHeaders = {
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",        // required by React/Ant Design inline styles
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "img-src 'self' data:",
    "font-src 'self' data: https://fonts.gstatic.com",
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
    // The shared library is consumed as source via the alias above, so its
    // `import ... from 'react'` (etc.) must resolve to this portal's own copy.
    dedupe: ['react', 'react-dom', 'antd', 'react-router-dom', 'dayjs', 'lucide-react', 'sockjs-client', '@stomp/stompjs', 'recharts'],
  },
  server: {
    port: 5173,
    host: true,
    headers: securityHeaders,
    proxy: {
      '/api': {
        target: API_TARGET,
        changeOrigin: true,
        secure: false,
      },
      '/ws': {
        target: API_TARGET,
        ws: true,
        changeOrigin: true,
      },
    },
  },
})
