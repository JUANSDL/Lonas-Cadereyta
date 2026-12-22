import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './', // rutas relativas: funciona en GitHub Pages y en un dominio propio
  plugins: [tailwindcss()],
  build: { chunkSizeWarningLimit: 900 },
});
