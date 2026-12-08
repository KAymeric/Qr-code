import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const politique = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "base-uri 'none'",
  "form-action 'self'",
].join('; ')

const cspStricte: Plugin = {
  name: 'csp-stricte',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: { 'http-equiv': 'Content-Security-Policy', content: politique },
      injectTo: 'head-prepend',
    },
  ],
}

export default defineConfig({
  plugins: [react(), cspStricte],
  server: {
    port: 5173,
    proxy: {
      '/api/comptoir': process.env.COMPTOIR_PROXY_TARGET ?? 'http://127.0.0.1:4010',
      '/api': process.env.API_PROXY_TARGET ?? 'http://localhost:3001',
    },
  },
})
