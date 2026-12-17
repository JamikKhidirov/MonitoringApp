import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// host: '0.0.0.0' открывает приложение для всех сетевых интерфейсов.
// Это позволяет зайти с другого компьютера или планшета по IP-адресу разработчика.
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    strictPort: true,
  },
})
