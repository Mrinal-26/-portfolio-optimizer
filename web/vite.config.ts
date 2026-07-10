import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const rootDir = fileURLToPath(new URL('.', import.meta.url))

// https://vite.dev/config/
export default defineConfig({
  root: rootDir,
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        app: path.resolve(rootDir, 'index.html'),
      },
    },
  },
  server: {
    proxy: {
      '/api': process.env.VITE_API_TARGET || 'http://127.0.0.1:4174',
    },
  },
})
