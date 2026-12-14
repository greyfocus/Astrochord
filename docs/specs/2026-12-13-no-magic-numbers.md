# No magic numbers

- **Date:** 2026-12-13
- **Status:** Accepted
- **Decision:** [ADR 0023](../adr/0023-no-magic-numbers.md)
- **Note:** Frozen once approved, like every spec (ADR 0001).

## 1. Goal

Every number in application and script code has a name that states its
meaning, apart from `-1`, `0`, `1` and `2`, and a lint rule checks this
on every commit. Constants shared by several modules have one home in the
layer that owns their concept, so the rule adds no coupling.

## 2. The lint rule

- `scripts/lint/magic-numbers.ts` exports an ESLint rule (typed as
  ESLint's `Rule.RuleModule`) that runs `@typescript-eslint/no-magic-numbers`
  (from `typescript-eslint`, already approved under ADR 0008). It takes
  the base rule's whole `meta` (including `defaultOptions`) with its own
  `docs`, and adds one option, `constructors`: the names of the
  domain-type constructors. It drops each report whose number, or its
  negation, is the only argument of a call to one of those names
  (a plain identifier callee) where the call is the value of a `const`
  declaration, an object property, a class field or a parameter default.
  Every other report passes through unchanged. The base rule receives only
  its own options. If the base rule is missing (after an upgrade), loading
  the file throws an error that says so.
- The same file exports `MAGIC_NUMBERS_CONFIG`, the flat-config block, so
  `eslint.config.js` gains only an import and one entry and stays within
  250 lines: files `src/**/*.{ts,svelte}` and `scripts/**/*.ts`,
  ignoring `**/*.test.ts`; plugin `astrochord`; rule
  `astrochord/no-magic-numbers` at `error` with `ignore: [-1, 0, 1, 2]`,
  `ignoreEnums`, `ignoreNumericLiteralTypes`,
  `ignoreReadonlyClassProperties`, `ignoreTypeIndexes`,
  `ignoreDefaultValues`, `ignoreClassFieldInitialValues` and
  `enforceConst` all `true`; `detectObjects` and `ignoreArrayIndexes`
  `false`; `constructors: ['midi', 'step', 'stepCount', 'bpm', 'seconds',
  'velocity']`.
- Rows in a new `tests/lint/rows-numbers.ts` (spread into `rows.ts`, which
  is near its 250-line limit) show, through the real configuration:
  - **fails:** a number in an expression in `core`, `playback`, `ui`
    (`.ts`, a `.svelte` script and a `.svelte` template such as
    `<p>{x * 7}</p>`), `src/main.ts` and `scripts`; a constructor with two
    arguments; a constructor in a `let`; a constructor call that is not
    itself the named value (`const x = midi(3) + y`,
    `const x = f(midi(3))`); a call that is not a constructor
    (`const s = x.padStart(3)`).
  - **passes:** `-1`, `0`, `1`, `2`; a `const`; `const X = stepCount(16)`;
    `const X = seconds(-16)`; `{ low: midi(36) }`; a class field
    `readonly t = seconds(0.1)`; a parameter default `(t = seconds(0.1))`;
    an enum member; a readonly class field; a default parameter value; a
    numeric literal type; a test file (`*.test.ts`) and a file in `tests/`.
  - `tests/lint/architecture.test.ts` adds `astrochord/no-magic-numbers`
    to `GUARDED`, so a pass row fails if the rule reports. The existing
    limit-row generators in `rows.ts` stop emitting numbers
    (`v${i}();`, `x === 'k${i}'`), or the at-limit pass rows would fail.
- `scripts/lint/magic-numbers.test.ts` unit-tests the rule with ESLint's
  `Linter` (not the project configuration): the constructor cases are
  dropped; every other report of the base rule is kept with its message
  (a constructor in a `let` reports `No magic number: 16.`, since the
  number's parent is the call); the options reach the base rule; the rule
  works with no options. It meets the `scripts` coverage thresholds (90%
  lines, 85% branches).

## 3. Constants for the existing code

Each number the rule reports today, plus one reuse change (`close.ts`),
and where each name goes (ADR 0023, "Where constants live"):

| Place | Number | Constant | Home |
|-------|--------|----------|------|
| `core/theory/notes.ts` | `127` | `MAX_MIDI` | there, unexported |
| `core/voicing/close.ts` | `60`, `12` (already local `C3`, `OCTAVE`) | `MIDDLE_C = midi(60)`, `SEMITONES_PER_OCTAVE = 12` | `core/theory`, exported: named domain concepts (ADR 0011); the synth engine shares the octave |
| `playback/synth-sounds/voices.ts` | `12` | `SEMITONES_PER_OCTAVE` | imported from `$core/theory` |
| `playback/synth-sounds/voices.ts` | `69`, `440` | `TUNING_NOTE = midi(69)` (A above middle C), `TUNING_HZ = 440` | there: tuning belongs to the engine |
| `playback/synth-sounds/voices.ts` | `1.5` | `VELOCITY_CURVE` | there |
| `core/theory/triads.ts` | `3` | `NOTES_PER_TRIAD` | there |
| `core/time/time.ts` | `40`, `200` | `SLOWEST_TEMPO`, `FASTEST_TEMPO` | there, unexported; the error message uses them |
| `playback/synth-sounds/engine.ts` | `1000` | `MS_PER_SECOND` | `core/time`, exported (a unit conversion) |
| `playback/fake-engine/fixtures.ts` | `0.025` | `TICK_INTERVAL_MS / MS_PER_SECOND` | reuses `$playback/player` and `$core/time` |
| `scripts/lib/lockfile.ts` | `3` | `LOCKFILE_VERSION` | there; the error message uses it |

The typed constants already written as `const X = brand(n)` or
`{ key: brand(n) }` (`PREVIEW_LENGTH`, `STEPS_PER_BEAT`, `STEPS_PER_BAR`,
`DEFAULT_TEMPO`, `LOOKAHEAD`, `START_DELAY`, the block pattern's velocity,
the sound ranges) stay as they are. `TEST_SOUND` in `fake-engine`
repeats the electric piano's range on purpose: it may not import the
engine (ADR 0021).

CSS: `App.svelte` gains `--touch-target: 44px`, `--radius: 0.5rem`,
`--small-text: 0.9rem`, `--space-s: 0.5rem` and
`--disabled-opacity: 0.5` next to the colours, used for the values
repeated across components: `min-width`/`min-height`, `border-radius`,
`font-size`, the `0.5rem` in `gap`, `margin` and `padding`, and the
disabled buttons' `opacity`. Values that appear in one component only
stay as written.

Behaviour does not change: every existing test passes unchanged.

## 4. Documentation

`AGENTS.md` gains the rule under Architecture (ADR 0006), with the
exceptions, where constants live, and the lint rule's scope, in the
commit that adds the lint rule (ADR 0016), and the sentence that lists
the lint row files names `rows-numbers.ts` too.
