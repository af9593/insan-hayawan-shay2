import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Relative base works both on GitHub Pages (/insan-hayawan-shay2/) and locally.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
});
