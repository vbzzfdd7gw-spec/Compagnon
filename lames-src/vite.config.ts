import { defineConfig } from 'vitest/config';

// La version compilée est publiée sur GitHub Pages dans le dossier ../lames/
export default defineConfig({
  base: './',
  build: {
    outDir: '../lames',
    emptyOutDir: true,
    // Les SVG restent des fichiers séparés : le chargeur SVG de Phaser ne lit pas les SVG intégrés au code.
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2000,
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
});
