# No Magic Numbers Implementation Plan

> **For agentic workers:** Follow the phases in `AGENTS.md` (ADR 0014). With Claude Code, use superpowers:subagent-driven-development (or superpowers:executing-plans) to carry out this plan task by task. Steps use checkbox (`- [ ]`) syntax. Each task's commit ticks that task's boxes.

**Goal:** Name every number in application and script code, apart from `-1`, `0`, `1` and `2`, and enforce it with a lint rule.

**Architecture:** Task 1 gives the existing numbers names, with shared meanings in `core` (`$core/theory`, `$core/time`) and everything else local. Task 2 adds a local ESLint rule wrapping `@typescript-eslint/no-magic-numbers`, registers it, proves it with lint rows and unit tests, and documents the rule in `AGENTS.md`. Task 1 comes first so that each commit leaves the checks passing.

**Spec:** `docs/specs/2026-12-13-no-magic-numbers.md`. Decision: ADR 0023 (with ADR 0006, 0008, 0016).

**Branch:** `no-magic-numbers`, from `main`. The ADR, spec and this plan are its first commit, as *Proposed*.

## Preconditions

- The owner accepts ADR 0023 and the spec in the pull request. A last commit then sets both to *Accepted*; the pull request is not merged before it.

## Global Constraints

- No new dependency: the base rule comes from `typescript-eslint`, already approved (ADR 0008).
- Behaviour does not change. Existing tests pass unchanged; Task 1 changes no test file.
- The layer rules of ADR 0006 hold: `playback` imports `core` through module entries only; no module imports `playback` from `core`.
- No global constants module (ADR 0023).
- Run `npm run fix` after editing and `npm run check` before each commit; `npm run test:e2e` before the push.
- Commit rules of ADR 0009, 0010 and 0016 (`AGENTS.md`, Git).

---

## Task 1: Name the existing numbers

**Files:** `src/ui/App.svelte`, `src/ui/ChordPalette.svelte`, `src/ui/ProgressionStrip.svelte`, `src/ui/Transport.svelte`, `src/core/theory/notes.ts`, `src/core/theory/index.ts`, `src/core/theory/triads.ts`, `src/core/voicing/close.ts`, `src/core/time/time.ts`, `src/core/time/index.ts`, `src/playback/synth-sounds/voices.ts`, `src/playback/synth-sounds/engine.ts`, `src/playback/fake-engine/fixtures.ts`, `scripts/lib/lockfile.ts`.

- [x] In `core/theory/notes.ts`: add `const MAX_MIDI = 127;` and use it in `midi()`'s check and message (`0 to ${String(MAX_MIDI)}`). Add, exported, `/** Semitones in an octave. */ export const SEMITONES_PER_OCTAVE = 12;` and `/** Middle C, called C3 here (MIDI 60, ADR 0011). */ export const MIDDLE_C = midi(60);` after `midi()`. Export both from `core/theory/index.ts`.
- [x] In `core/voicing/close.ts`: remove the local `C3` and `OCTAVE`, import `MIDDLE_C` and `SEMITONES_PER_OCTAVE` from `$core/theory`, and use them in their place.
- [x] In `core/theory/triads.ts`: add `const NOTES_PER_TRIAD = 3;` and use it in `triadNotes()`.
- [x] In `core/time/time.ts`: add `const SLOWEST_TEMPO = 40;` and `const FASTEST_TEMPO = 200;`, used in `bpm()`'s check and message. Add `/** Milliseconds in a second, for timers that count in milliseconds. */ export const MS_PER_SECOND = 1000;` and export it from `core/time/index.ts`.
- [x] In `playback/synth-sounds/voices.ts`: add `/** The tuning reference: the A above middle C (A3 here, ADR 0011) sounds at 440 Hz. */ const TUNING_NOTE = midi(69);` and `const TUNING_HZ = 440;`, and `/** Exponent of the velocity-to-gain curve. */ const VELOCITY_CURVE = 1.5;`. Import `midi` and `SEMITONES_PER_OCTAVE` from `$core/theory`. `frequencyOf` becomes `TUNING_HZ * 2 ** ((pitch - TUNING_NOTE) / SEMITONES_PER_OCTAVE)`.
- [x] In `playback/synth-sounds/engine.ts`: replace `* 1000` with `* MS_PER_SECOND` from `$core/time`.
- [x] In `playback/fake-engine/fixtures.ts`: add `const TICK_SECONDS = TICK_INTERVAL_MS / MS_PER_SECOND;` (imports from `$playback/player` and `$core/time`), and use it in `tickThrough` and its comment ("every tick interval").
- [x] In `scripts/lib/lockfile.ts`: add `const LOCKFILE_VERSION = 3;`, used in the check and the error message.
- [x] CSS (spec section 3): add `--touch-target: 44px`, `--radius: 0.5rem` and `--small-text: 0.9rem` to the `:global(html)` block in `App.svelte`, and use them for every `min-width: 44px`, `min-height: 44px`, `border-radius: 0.5rem` and `font-size: 0.9rem` in `App.svelte`, `ChordPalette.svelte`, `ProgressionStrip.svelte` and `Transport.svelte`.
- [x] Check: write `/tmp/mn/eslint.config.js` that imports the repo's config by absolute path and adds `@typescript-eslint/no-magic-numbers` for `src/**/*.{ts,svelte}` and `scripts/**/*.ts` (not tests) with the spec's base options; run `npx eslint -c /tmp/mn/eslint.config.js src scripts` from the repo. The only reports left are the constructor cases: `arrange.ts` 8, `patterns.ts` 0.8, `time.ts` 4, 16, 96, `doubles.ts` 36, 96, `player.ts` 0.1, 0.05, `catalogue.ts` 36, 96. Do not commit the throwaway config. `npm run fix`, `npm run check`.
- [x] Commit: "Give the code's numbers names".

## Task 2: Enforce the rule

**Files:** create `scripts/lint/magic-numbers.ts`, `scripts/lint/magic-numbers.test.ts`, `tests/lint/rows-numbers.ts`; modify `eslint.config.js`, `tests/lint/rows.ts`, `tests/lint/architecture.test.ts`, `AGENTS.md`.

- [ ] Test first: write `scripts/lint/magic-numbers.test.ts` with ESLint's `Linter` and the `typescript-eslint` parser, registering the rule under a test plugin (spec section 2). Cases: a number in an expression reported with the base rule's message; `const X = midi(16)`, `const X = midi(-16)`, `{ low: midi(36) }`, `class A { t = midi(3) }` and `function f(t = midi(3)) {}` not reported; `let X = midi(16)` reported as `No magic number: 16.`; `const X = midi(3, 4)`, `const X = midi(3) + y`, `const X = f(midi(3))`, `h(midi(3))`, `const X = other(3)` and `const X = a.midi(3)` reported; an option (`ignore: [3]`) reaching the base rule; the rule run with no options. Run it and see it fail.
- [ ] Write `scripts/lint/magic-numbers.ts`. Get the base rule from `tseslint.plugin.rules` (cast through `unknown` to `Rule.RuleModule`, since the plugin type has no `rules`) and throw a clear error if it is missing. `meta` spreads the base `meta` and overrides `docs`, and extends the first schema item with `constructors` (array of strings). `create` builds `Object.create(context, { options: { value: [baseOptions] }, report: { value: filtered } })`, cast to `Rule.RuleContext` (the context is frozen, so no `Object.assign`), where `baseOptions` is the user's options without `constructors`. Only erasable TypeScript, relative imports with `.ts`, `import type` for types, no `$` aliases (Node loads it from `eslint.config.js`). No unreachable guards. Export `MAGIC_NUMBERS_CONFIG` (spec section 2). Run the tests and see them pass.
- [ ] Register it in `eslint.config.js`: import `MAGIC_NUMBERS_CONFIG` and add it to the config list with a one-line comment citing ADR 0023. The file stays within 250 lines.
- [ ] Lint rows (spec section 2) in `tests/lint/rows-numbers.ts`, spread into `mustFail` and `mustPass` in `rows.ts`; change the limit generators in `rows.ts` to emit no numbers; add `astrochord\/no-magic-numbers` to `GUARDED` in `tests/lint/architecture.test.ts`.
- [ ] `AGENTS.md`, Architecture: a new item 8 "No magic numbers (ADR 0023)": numbers get a name that states their meaning; `-1`, `0`, `1`, `2` stay bare; what counts as named (including the domain-constructor list in `scripts/lint/magic-numbers.ts`, to which new constructors are added); no `eslint-disable` for it; a constant lives next to its owner and moves to the lowest layer that owns the concept when a second module needs it, imported along the allowed directions; named domain concepts may live in their module from the start; no global constants file; equal by coincidence is not a duplicate; repeated CSS values become custom properties; lint covers `src` and `scripts` but not tests, root configuration, CSS or member assignments, which review covers. Add the rule to the lint paragraph below the list and name `tests/lint/rows-numbers.ts` with the other row files.
- [ ] `npm run fix`, `npm run check`, `npm run test:e2e`.
- [ ] Commit: "Forbid magic numbers in code".
