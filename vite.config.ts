import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' lets the build work at https://<user>.github.io/<repo>/ without hardcoding the repo name
export default defineConfig({
  plugins: [react()],
  base: './',
  build: { chunkSizeWarningLimit: 700 },
})
