import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  // No VITE_ prefix, so this stays out of the client bundle.
  const { DEV_ALLOWED_HOSTS = '' } = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [react()],
    server: {
      // The API server (server/index.mjs) holds the Azure and Anthropic keys.
      proxy: { '/api': 'http://localhost:8787' },
      allowedHosts: DEV_ALLOWED_HOSTS.split(',')
        .map((host) => host.trim())
        .filter(Boolean),
    },
  }
})
