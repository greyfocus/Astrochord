import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { IGNORED_FOLDERS } from './walk.ts';

test('the walk ignores every folder .gitignore lists, and .git', () => {
  const gitignored = readFileSync('.gitignore', 'utf8')
    .split('\n')
    .map((line) => line.trim().replace(/\/$/, ''))
    .filter((line) => line !== '' && !line.startsWith('#'));

  expect([...IGNORED_FOLDERS].sort()).toEqual([...gitignored, '.git'].sort());
});
