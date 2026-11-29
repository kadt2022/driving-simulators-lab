import { defineConfig } from 'vite';

// Relative base: the static dist/ must work from any hosting path.
export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
