import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3001,
    open: true,
    proxy: {
      '/api/v1': {
        target: 'http://localhost:5001',
        changeOrigin: true,
      }
    }
  },
  build: {
    outDir: 'dist',
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom', '@reduxjs/toolkit', 'react-redux'],
          'mui-core': ['@mui/material', '@mui/icons-material', '@emotion/react', '@emotion/styled'],
          'mui-grid': ['@mui/x-data-grid', '@mui/x-date-pickers'],
          'charts': ['recharts'],
        },
      },
    },
  },
});
