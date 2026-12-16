import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: '/grippulse-pwa/',
  plugins: [react()],
  server: {
    host: true,
    allowedHosts: true,
  },
})