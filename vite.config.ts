import { defineConfig } from 'vitest/config';

/** Базовый путь: для GitHub Pages задайте BASE_PATH=/csv-visual-explorer/ */
const base = process.env.BASE_PATH || '/';
const outDir = process.env.OUT_DIR || 'dist';

export default defineConfig({
  base,
  root: '.',
  publicDir: 'public',
  worker: {
    format: 'es',
  },
  build: {
    target: 'es2022',
    outDir,
    // Не затирать docs/screenshots при публикации в docs/
    emptyOutDir: outDir === 'dist',
    sourcemap: true,
  },
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['tests/unit/**/*.{test,spec}.ts'],
  },
});
