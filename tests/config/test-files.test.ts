import { matchesGlob } from 'node:path';
import { expect, test } from 'vitest';
import { COMPONENT_TEST_INCLUDE, UNIT_TEST_INCLUDE } from '../../vitest.config.ts';
import { hasDotSegment, IGNORED_FOLDERS, listFiles } from './walk.ts';

const NOT_UNIT_OR_COMPONENT = ['tests/e2e/**'];

const files = listFiles('.', IGNORED_FOLDERS)
  .filter((file) => /\.(test|spec)\.(ts|js)$/.test(file))
  .filter((file) => !NOT_UNIT_OR_COMPONENT.some((glob) => matchesGlob(file, glob)));

test('the walk finds test files', () => {
  expect(files.length).toBeGreaterThan(0);
});

test('no test or spec file sits under a dot-folder (the project includes do not match them)', () => {
  const hidden = files.filter((file) => hasDotSegment(file));

  expect(hidden).toEqual([]);
});

test('every test or spec file is matched by exactly one Vitest project', () => {
  const problems = files
    .filter((file) => !hasDotSegment(file))
    .flatMap((file) => {
      const matches = [
        ['unit', UNIT_TEST_INCLUDE],
        ['component', COMPONENT_TEST_INCLUDE],
      ].filter(([, globs]) => (globs as string[]).some((glob) => matchesGlob(file, glob)));

      return matches.length === 1 ? [] : [`${file}: matched by ${String(matches.length)} projects`];
    });

  expect(problems).toEqual([]);
});
