import { defineConfig } from 'vitest/config';

// La version compilée est publiée sur GitHub Pages dans le dossier ../lames/
export default defineConfig({
  base: './',
  build: {
    outDir: '../lames',
    emptyOutDir: true,
    chunkSizeWarningLimit: 2000,
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
});
