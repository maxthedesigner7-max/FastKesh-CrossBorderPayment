import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The Apply form posts straight to the API (VITE_API_BASE_URL); the dev CSP must allow it.
const API_ORIGIN = process.env.VITE_API_BASE_URL || 'http://localhost:8080'

const securityHeaders = {
  'X-Frame-Options': 'SAMEORIGIN',   // public site may be embedded in own iframes
  'X-Content-Type-Options': 'nosniff',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' blob:",
    "worker-src 'self' blob:",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "img-src 'self' data: https:",
    "font-src 'self' data: https://fonts.gstatic.com",
    `connect-src 'self' ${API_ORIGIN}`,
    "frame-ancestors 'self'",
  ].join('; '),
}

export default defineConfig({
  plugins: [react()],
  server: {
    allowedHosts: true,
    port: 5177,
    headers: securityHeaders,
  },
})
