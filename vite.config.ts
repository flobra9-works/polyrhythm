import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'

export default defineConfig({
  // Relative asset paths, so the same build works from a GitHub Pages
  // subdirectory and from the Android WebView's file:// root alike.
  base: './',
  plugins: [react()],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  server: {
    port: 5699,
    strictPort: false,
  },
  build: {
    // Capacitor serves the build from the filesystem, so keep paths relative.
    assetsDir: 'assets',
  },
})
