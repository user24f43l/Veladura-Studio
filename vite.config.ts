import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Rutas relativas: el build funciona en la raíz de un dominio o en una subcarpeta.
  base: './',
  plugins: [react(), tailwindcss()],
  test: { environment: 'jsdom' },
})
