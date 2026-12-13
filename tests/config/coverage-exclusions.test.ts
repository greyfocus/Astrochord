import { existsSync } from 'node:fs';
import { expect, test } from 'vitest';
import { COVERAGE_EXCLUSIONS } from '../../vitest.config.ts';

test('there are coverage exclusions to check', () => {
  expect(COVERAGE_EXCLUSIONS.length).toBeGreaterThan(0);
});

test('every coverage exclusion is an exact path, not a glob', () => {
  const globs = COVERAGE_EXCLUSIONS.filter((path) => /[*?[\]{}!]/.test(path));

  expect(globs).toEqual([]);
});

test('every coverage exclusion exists on disk, so a rename cannot leave it excluding nothing', () => {
  const missing = COVERAGE_EXCLUSIONS.filter((path) => !existsSync(path));

  expect(missing).toEqual([]);
});
