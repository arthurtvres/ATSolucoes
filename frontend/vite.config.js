import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react()],
  server: {
    // Tela e backend no MESMO endereço: /api/... vai para o backend.
    // Assim o cookie do login funciona (no servidor, o Nginx faz o mesmo papel).
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        rewrite: (caminho) => caminho.replace(/^\/api/, ''),
      },
    },
  },
})
