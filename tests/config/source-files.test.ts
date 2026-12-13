import { describe, expect, test } from 'vitest';
import { sourceFileProblems, type SourceFile } from './source-rules.ts';
import { listFiles } from './walk.ts';

const file = (path: string): SourceFile => ({ path });

describe('sourceFileProblems', () => {
  test('accepts .ts and .svelte files', () => {
    const files = [
      file('src/main.ts'),
      file('src/ui/App.svelte'),
      file('src/state/a/store.svelte.ts'),
    ];

    expect(sourceFileProblems(files)).toEqual([]);
  });

  test('accepts dot-files and files in dot-folders that are not code', () => {
    const files = [
      file('src/core/.gitkeep'),
      file('src/state/.gitkeep'),
      file('src/.DS_Store'),
      file('src/ui/.config/notes.md'),
    ];

    expect(sourceFileProblems(files)).toEqual([]);
  });

  test('rejects code in dot-files and dot-folders, which escape the threshold globs', () => {
    const files = [
      file('src/core/.foo.ts'),
      file('src/core/.hidden/x.ts'),
      file('src/ui/.hidden/x.svelte'),
      file('src/ui/.hidden/x.js'),
      file('src/ui/.hidden/x.mjs'),
    ];

    expect(sourceFileProblems(files)).toHaveLength(5);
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

  test('rejects declaration files, which skipLibCheck leaves unchecked', () => {
    const problems = sourceFileProblems([file('src/ui/env.d.ts'), file('src/types.d.ts')]);

    expect(problems).toHaveLength(2);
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

const files: SourceFile[] = listFiles('src').map((path) => ({ path }));

test('the walk finds files, dot entries included', () => {
  expect(files.map((f) => f.path)).toContain('src/main.ts');
  expect(files.map((f) => f.path)).toContain('src/core/.gitkeep');
});

test('src follows the source file rules', () => {
  expect(sourceFileProblems(files)).toEqual([]);
});
