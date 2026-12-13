import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      include: ['src/**/*.test.ts', 'scripts/**/*.test.ts', 'tests/lint/**/*.test.ts'],
      passWithNoTests: true,
      coverage: {
        provider: 'v8',
        include: ['src/core/**/*.ts'],
        exclude: ['**/*.test.ts'],
        thresholds: { 'src/core/**/*.ts': { lines: 90 } },
      },
    },
  }),
);
