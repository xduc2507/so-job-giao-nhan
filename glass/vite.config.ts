import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// Sổ Job: bộ kính Liquid Glass dựng thành MỘT tệp IIFE (glass.js) + một tệp CSS, tools/build.py nhét cả hai vào docs/index.html.
export default defineConfig({
  plugins: [tailwindcss(), react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    cssCodeSplit: false,
    target: 'es2020',
    lib: { entry: 'src/main.tsx', formats: ['iife'], name: 'SJGlass', fileName: () => 'glass.js', cssFileName: 'glass' },
  },
})
