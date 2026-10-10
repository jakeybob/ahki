import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    // The API server (server/index.mjs) holds the Azure and Anthropic keys.
    proxy: { '/api': 'http://localhost:8787' },
  },
})
