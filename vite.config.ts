import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    // The 3D viewer (three.js) is one big chunk on its own, but it only loads
    // when someone opens an object or the museum hall, so the warning is noise.
    chunkSizeWarningLimit: 1200,
  },
})
