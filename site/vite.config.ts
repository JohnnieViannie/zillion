import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3002,
    strictPort: false,
    // Bind all addresses so a port held by another dev server is detected as taken (Windows allows a
    // localhost-only bind alongside a wildcard bind on the same port).
    host: '::',
  },
})