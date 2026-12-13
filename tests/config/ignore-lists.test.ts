import { readFileSync } from 'node:fs';
import { ESLint } from 'eslint';
import { expect, test } from 'vitest';
import { IGNORED_FOLDERS } from './walk.ts';

const gitignored = readFileSync('.gitignore', 'utf8')
  .split('\n')
  .map((line) => line.trim().replace(/\/$/, ''))
  .filter((line) => line !== '' && !line.startsWith('#'));

test('the walk ignores every folder .gitignore lists, and .git', () => {
  expect([...IGNORED_FOLDERS].sort()).toEqual([...gitignored, '.git'].sort());
});

test('ESLint ignores every folder .gitignore lists', async () => {
  const eslint = new ESLint();
  const linted = [];

  for (const folder of gitignored) {
    if (!(await eslint.isPathIgnored(`${folder}/x.ts`))) {
      linted.push(folder);
    }
  }

  expect(linted).toEqual([]);
});
