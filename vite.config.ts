import { execSync } from 'node:child_process'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const safeGit = (command: string, fallback: string) => {
  try {
    return execSync(command, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
  } catch {
    return fallback
  }
}

const commitHash = safeGit('git rev-parse --short HEAD', 'unknown')
const commitDate = safeGit('git log -1 --format=%cI', new Date().toISOString())

const buildTime = new Date().toISOString()

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': '/src',
    },
  },
  define: {
    __BUILD_COMMIT__: JSON.stringify(commitHash),
    __BUILD_COMMIT_DATE__: JSON.stringify(commitDate),
    __BUILD_TIME__: JSON.stringify(buildTime),
  },
  server: {
    host: '127.0.0.1',
  },
})
