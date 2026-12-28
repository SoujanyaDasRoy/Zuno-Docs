import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The browser keeps documents per address. A port that moved would look like lost documents, so it is fixed.
const address = { port: 5280, strictPort: true };

export default defineConfig({ plugins: [react()], base: './', server: address, preview: address });
