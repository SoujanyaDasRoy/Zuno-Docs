import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The browser keeps documents per address. A port that moved would look like lost documents, so it is fixed.
const preview = { port: 5280, strictPort: true };

// Forward `/api` calls to the backend server in dev so browser cookies stay on one origin.
const server = {
  port: 5280,
  strictPort: true,
  proxy: { '/api': 'http://localhost:5281' },
};

export default defineConfig({ plugins: [react()], base: './', server, preview });
