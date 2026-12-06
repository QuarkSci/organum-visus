import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // GitHub Pages serves the site under /organum-visus/ (the workflow sets VITE_BASE); local dev stays at '/'.
  base: process.env.VITE_BASE ?? '/',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, './src') },
  },
  // CL = 3030; AG and CX override with `npm run dev -- --port 3031|3032 --strictPort`.
  server: { port: 3030, host: true },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
  },
})
