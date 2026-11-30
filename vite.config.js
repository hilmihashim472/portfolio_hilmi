import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  // Relative base so the build works at a domain root (Coolify) or a sub-path (GitHub Pages).
  base: './',
  build: {
    rollupOptions: {
      // Two pages: the professional site and the RPG.
      input: {
        main: resolve(root, 'index.html'),
        rpg: resolve(root, 'rpg/index.html'),
      },
    },
  },
});
