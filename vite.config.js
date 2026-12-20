import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { readFileSync } from 'fs'

const { version } = JSON.parse(readFileSync('./package.json', 'utf-8'))

// Zo meldt de site zelf welke commit er online staat (VroomGuard leest dit). Alleen op Vercel.
const commit = process.env.VERCEL_GIT_COMMIT_SHA
const versieBestand = {
  name: 'version-json',
  generateBundle() {
    if (commit) this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ commit }) })
  },
}

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(version),
  },
  plugins: [react(), tailwindcss(), versieBestand],
  test: {
    environment: 'jsdom',
    globals: false,
  },
})
