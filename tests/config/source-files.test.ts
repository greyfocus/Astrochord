import { statSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { sourceFileProblems, type SourceFile } from './source-rules.ts';
import { listFiles } from './walk.ts';

const file = (path: string, empty = false): SourceFile => ({ path, empty });

describe('sourceFileProblems', () => {
  test('accepts .ts and .svelte files', () => {
    const files = [
      file('src/main.ts'),
      file('src/ui/App.svelte'),
      file('src/state/a/store.svelte.ts'),
    ];

    expect(sourceFileProblems(files)).toEqual([]);
  });

  test('accepts an empty .gitkeep, which holds no code to cover', () => {
    expect(sourceFileProblems([file('src/core/.gitkeep', true)])).toEqual([]);
  });

  test('rejects a .gitkeep with content', () => {
    expect(sourceFileProblems([file('src/core/.gitkeep')])).toEqual([
      'src/core/.gitkeep: a .gitkeep must be empty',
    ]);
  });

  test('rejects other dot-files and dot-folders, which escape the threshold globs', () => {
    const files = [file('src/core/.foo.ts'), file('src/core/.hidden/x.ts')];

    expect(sourceFileProblems(files)).toHaveLength(2);
    expect(sourceFileProblems([file('src/.hidden/.gitkeep', true)])).toHaveLength(1);
    expect(sourceFileProblems([file('src/core/.gitignore', true)])).toHaveLength(1);
  });

  test('rejects files that are not .ts or .svelte', () => {
    const problems = sourceFileProblems([file('src/a.js'), file('src/b.css'), file('src/c')]);

    expect(problems).toHaveLength(3);
  });

  test('rejects Svelte components and runes files in core and playback', () => {
    const files = [
      file('src/core/a/View.svelte'),
      file('src/core/a/state.svelte.ts'),
      file('src/playback/p/Player.svelte'),
      file('src/playback/p/clock.svelte.ts'),
    ];

    expect(sourceFileProblems(files)).toHaveLength(4);
  });

  test('allows Svelte files in state and ui', () => {
    const files = [
      file('src/state/s/store.svelte.ts'),
      file('src/ui/Part.svelte'),
      file('src/ui/part.svelte.ts'),
    ];

    expect(sourceFileProblems(files)).toEqual([]);
  });

  test('does not mistake folders that merely start with core or playback', () => {
    expect(sourceFileProblems([file('src/core-utils/View.svelte')])).toEqual([]);
  });
});

const files: SourceFile[] = listFiles('src').map((path) => ({
  path,
  empty: statSync(path).size === 0,
}));

test('the walk finds files, dot entries included', () => {
  expect(files.map((f) => f.path)).toContain('src/main.ts');
  expect(files.map((f) => f.path)).toContain('src/core/.gitkeep');
});

test('src follows the source file rules', () => {
  expect(sourceFileProblems(files)).toEqual([]);
});
