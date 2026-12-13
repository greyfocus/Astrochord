import { statSync } from 'node:fs';
import { expect, test } from 'vitest';
import { COVERAGE_EXCLUSIONS } from '../../vitest.config.ts';

const isFile = (path: string): boolean => {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
};

test('there are coverage exclusions to check', () => {
  expect(COVERAGE_EXCLUSIONS.length).toBeGreaterThan(0);
});

test('every coverage exclusion is an exact path, not a glob', () => {
  const globs = COVERAGE_EXCLUSIONS.filter((path) => /[*?[\]{}!]/.test(path));

  expect(globs).toEqual([]);
});

test('the file check rejects a directory and a missing path', () => {
  expect(isFile('scripts')).toBe(false);
  expect(isFile('scripts/nothing.ts')).toBe(false);
  expect(isFile('scripts/setup.sh')).toBe(true);
});

test('every coverage exclusion is a file on disk, so a rename cannot leave it excluding nothing', () => {
  const missing = COVERAGE_EXCLUSIONS.filter((path) => !isFile(path));

  expect(missing).toEqual([]);
});
