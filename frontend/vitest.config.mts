import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const frontendDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@backend': path.resolve(frontendDir, '..', 'backend'),
      '@': frontendDir,
    },
  },
  test: {
    environment: 'node',
    dir: path.resolve(frontendDir, '..', 'tests'),
    include: ['**/*.test.ts'],
  },
});
