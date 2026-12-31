import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// En développement, Vite transmet /api à l'API locale : l'interface et l'API partagent la même
// origine, ce qui permet le cookie de session SameSite=Strict.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3000' },
  },
  build: { sourcemap: false },
});
