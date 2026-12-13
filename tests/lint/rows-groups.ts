export type Row = { name: string; file: string; code: string };
export type FailRow = Row & { rule: string };

// Each group pattern has a row, and the sub-path rows prove that a bare pattern covers sub-paths.
const SPECIFIERS = {
  up: ['..', '../b'],
  tonal: ['tonal', '@tonaljs/note'],
  tone: ['tone', 'tone/x'],
  svelte: ['svelte', 'svelte/store'],
  playback: ['$playback', '$playback/p'],
  state: ['$state', '$state/s'],
  ui: ['$ui', '$ui/u'],
};

type Group = keyof typeof SPECIFIERS | 'internals';

const UI_INTERNALS = ['$core/theory/chords', '$state/s/internal', '$playback/p/internal'];

const blocks: { file: string; internals: string[]; forbidden: Group[] }[] = [
  { file: 'src/ui/x.ts', internals: UI_INTERNALS, forbidden: ['up', 'internals', 'tonal', 'tone'] },
  { file: 'src/main.ts', internals: UI_INTERNALS, forbidden: ['up', 'internals', 'tonal', 'tone'] },
  {
    file: 'src/core/a/x.ts',
    internals: ['$core/b/internal'],
    forbidden: ['up', 'internals', 'tonal', 'tone', 'svelte', 'playback', 'state', 'ui'],
  },
  {
    file: 'src/core/theory/x.ts',
    internals: ['$core/b/internal'],
    forbidden: ['up', 'internals', 'tone', 'svelte', 'playback', 'state', 'ui'],
  },
  {
    file: 'src/state/s/x.ts',
    internals: ['$state/t/internal', '$core/theory/chords'],
    forbidden: ['up', 'internals', 'tonal', 'tone', 'playback', 'ui'],
  },
  {
    file: 'src/playback/p/x.ts',
    internals: ['$playback/q/internal', '$core/theory/chords'],
    forbidden: ['up', 'internals', 'tonal', 'svelte', 'state', 'ui'],
  },
];

const ways: { how: string; rule: () => string; code: (s: string) => string }[] = [
  { how: 'import', rule: () => 'no-restricted-imports', code: (s) => `import '${s}';` },
  {
    how: 'import()',
    rule: () => 'no-restricted-syntax',
    code: (s) => `export const m = () => import('${s}');`,
  },
  {
    how: 'typeof import()',
    rule: () => 'no-restricted-syntax',
    code: (s) => `export type T = typeof import('${s}');`,
  },
];

export const groupRows: FailRow[] = blocks.flatMap(({ file, internals, forbidden }) =>
  forbidden.flatMap((g) =>
    (g === 'internals' ? internals : SPECIFIERS[g]).flatMap((specifier) =>
      ways.map(({ how, rule, code }) => ({
        name: `${file} ${how} ${g}: ${specifier}`,
        file,
        code: code(specifier),
        rule: rule(),
      })),
    ),
  ),
);
