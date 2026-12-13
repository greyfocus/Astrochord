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
  engine: ['$playback/synth-sounds', '$playback/sampled-sounds'],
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
    forbidden: ['up', 'internals', 'tonal', 'tone', 'engine', 'svelte', 'state', 'ui'],
  },
  {
    file: 'src/playback/synth-sounds/x.ts',
    internals: ['$playback/synth-sounds/x', '$playback/q/internal', '$core/theory/chords'],
    forbidden: ['up', 'internals', 'tonal', 'engine', 'svelte', 'state', 'ui'],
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

// A sound engine may import tone, in every import form.
export const enginePassRows: Row[] = SPECIFIERS.tone.flatMap((specifier) =>
  ways.map(({ how, code }) => ({
    name: `sound engine ${how} tone: ${specifier}`,
    file: 'src/playback/synth-sounds/x.ts',
    code: code(specifier),
  })),
);

// Engines may use the player interface; only the wiring may import an engine.
export const engineBoundaryPassRows: Row[] = [
  {
    name: 'sound engine imports the player interface',
    file: 'src/playback/synth-sounds/x.ts',
    code: "import { p } from '$playback/player'; export const v = p;",
  },
  {
    name: 'main wires a sound engine',
    file: 'src/main.ts',
    code: "import { e } from '$playback/synth-sounds'; export const v = e;",
  },
  {
    name: 'ui imports a sound engine',
    file: 'src/ui/x.ts',
    code: "import { e } from '$playback/synth-sounds'; export const v = e;",
  },
  {
    name: 'playback/sounds-util is not an engine',
    file: 'src/playback/player/x.ts',
    code: "import { u } from '$playback/sounds-util'; export const v = u;",
  },
];

// Core may import within its own module and other modules' entries.
export const corePassRows: Row[] = [
  {
    name: 'core/theory imports tonal',
    file: 'src/core/theory/x.ts',
    code: "import { Note } from 'tonal'; export const n = Note;",
  },
  {
    name: 'core imports sibling file',
    file: 'src/core/a/x.ts',
    code: "import { y } from './y'; export const v = y;",
  },
  {
    name: 'core imports module entry',
    file: 'src/core/a/x.ts',
    code: "import { b } from '$core/b'; export const v = b;",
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

// Only src/main.ts creates an AudioContext (ADR 0022), in every spelling of the constructor.
const CONTEXT_FILES = [
  'src/ui/x.ts',
  'src/state/s/x.ts',
  'src/playback/p/x.ts',
  'src/playback/synth-sounds/x.ts',
];
const CONTEXT_CODE = [
  'new AudioContext()',
  'new OfflineAudioContext(1, 1, 44100)',
  'new webkitAudioContext()',
  'new window.AudioContext()',
  'new globalThis.AudioContext()',
  'new (window.AudioContext ?? window.webkitAudioContext)()',
  'new (window.AudioContext || window.webkitAudioContext)()',
  'new (AudioContext || webkitAudioContext)()',
  'new (window.AudioContext ? window.AudioContext : window.webkitAudioContext)()',
  'new (window.AudioContext || window.webkitAudioContext || Fallback)()',
  'new (cond ? (a ?? AudioContext) : b)()',
];

export const audioContextRows: FailRow[] = CONTEXT_FILES.flatMap((file) =>
  CONTEXT_CODE.map((code) => ({
    name: `${file} creates a context: ${code}`,
    file,
    code: `export const c = ${code};`,
    rule: 'no-restricted-syntax',
  })),
);

export const audioContextPassRows: Row[] = [
  {
    name: 'main creates the AudioContext',
    file: 'src/main.ts',
    code: 'export const c = new AudioContext();',
  },
  {
    name: 'main creates a webkit AudioContext through window',
    file: 'src/main.ts',
    code: 'export const c = new window.webkitAudioContext();',
  },
  {
    name: 'main creates a context with a webkit fallback',
    file: 'src/main.ts',
    code: 'export const c = new (window.AudioContext ?? window.webkitAudioContext)();',
  },
  {
    name: 'a logical callee with an AudioContext argument',
    file: 'src/ui/x.ts',
    code: 'export const c = new (a || b)(AudioContext);',
  },
  {
    name: 'a nullish callee with an AudioContext member argument',
    file: 'src/ui/x.ts',
    code: 'export const c = new (a ?? b)(x.AudioContext);',
  },
  {
    name: 'playback constructs another class',
    file: 'src/playback/p/x.ts',
    code: 'export const c = new Map();',
  },
];
