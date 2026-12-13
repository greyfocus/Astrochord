import { readdirSync } from 'node:fs';

// The folders .gitignore lists, plus .git. Keep this in step with .gitignore.
export const IGNORED_FOLDERS = [
  'node_modules',
  'dist',
  'coverage',
  'playwright-report',
  'test-results',
  '.git',
  '.superpowers',
  '.vitest',
];

// readdirSync lists dot entries, unlike globSync, whose ** skips them.
export function listFiles(root: string, ignored: string[] = []): string[] {
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const path = root === '.' ? entry.name : `${root}/${entry.name}`;

    if (entry.isDirectory()) return ignored.includes(entry.name) ? [] : listFiles(path, ignored);

    return entry.isFile() ? [path] : [];
  });
}

export function hasDotSegment(path: string): boolean {
  return path.split('/').some((part) => part.startsWith('.'));
}
