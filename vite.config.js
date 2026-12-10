import { defineConfig } from 'vite';

export default defineConfig({
  // './' supaya path aset tetap benar saat dibungkus menjadi APK oleh Capacitor
  base: './',
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 2000,
  },
  server: {
    port: 5173,
  },
});
