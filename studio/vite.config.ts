import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const project = fileURLToPath(new URL('..', import.meta.url))
const proxy = { '/api': { target: process.env.HOOPCUT_STUDIO_TARGET ?? 'http://127.0.0.1:5000' } }

export default defineConfig({
  plugins: [react()],
  server: { fs: { allow: [project] }, proxy },
  preview: { proxy },
})
