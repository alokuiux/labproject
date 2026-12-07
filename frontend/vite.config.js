import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `host: true` lets you open the site from an iPad / iPhone / Android on the same Wi-Fi
// (http://<your-computer-ip>:5173). API calls are proxied to the Node backend.
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    proxy: { '/api': { target: 'http://localhost:5000', changeOrigin: true } },
  },
});
