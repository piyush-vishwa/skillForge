import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // The backend's CORS rule allows http://localhost:5173 only, so fail loudly
    // instead of silently moving to another port.
    strictPort: true,
  },
});