import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  // Analisa todas as telas ao iniciar o `npm run dev`. Sem isso, o Vite descobre componentes
  // novos (ex.: primevue/paginator) só ao abrir a tela e recarrega a página no meio do clique.
  optimizeDeps: {
    entries: ['index.html', 'src/**/*.vue'],
  },
  server: {
    // Ouve em todos os endereços (IPv4 e IPv6). Sem isso, no Windows o Vite pode ouvir só
    // em [::1] e http://127.0.0.1:5173 (ou "localhost" resolvido para IPv4) não abre.
    // Também permite testar pelo celular na mesma rede: http://<IP do computador>:5173
    host: true,
    // Em desenvolvimento, /api é repassado ao backend (evita CORS).
    proxy: {
      '/api': {
        target: process.env['VITE_API_PROXY'] ?? 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.spec.ts'],
  },
})
