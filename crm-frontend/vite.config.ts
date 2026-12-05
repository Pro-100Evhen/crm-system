import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { terminalLogger } from './vite-plugin-terminal-logger';

// https://vite.dev/config/
export default defineConfig({
  plugins: [terminalLogger(), react(), tailwindcss()],
  server: {
    host: true, // 0.0.0.0 — обов'язково для Docker (проброс 5173:5173)
    port: 5173,
    strictPort: false,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/recharts')) {
            return 'recharts';
          }
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts'],
  },
});
