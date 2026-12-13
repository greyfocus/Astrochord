import { expect, test } from 'vitest';
import { hasDotSegment, listFiles } from './walk.ts';

const files = listFiles('src');

test('the walk finds files, dot entries included', () => {
  expect(files).toContain('src/main.ts');
});

test('src holds only .ts and .svelte files (ADR 0006.4: TypeScript only)', () => {
  const wrong = files.filter((file) => !/\.(ts|svelte)$/.test(file));

  expect(wrong).toEqual([]);
});

test('no file or folder under src starts with a dot (dot-folders escape the per-file threshold globs)', () => {
  const hidden = files.filter((file) => hasDotSegment(file));

  expect(hidden).toEqual([]);
});
