# 0023. No magic numbers

- **Date:** 2026-12-13
- **Status:** Proposed
- **Amends:** ADR 0006 (adds a clean-code rule) and ADR 0008 (adds it to
  the ESLint gate)

## Context

A bare number in code says what it is but not why: `n > 127`,
`* 1000`, `(pitch - 69) / 12`. The reader has to know MIDI, units or
tuning to follow it, and when the same meaning appears in two places the
copies can drift apart. The owner asked for a rule: numbers get a name
that states their meaning (`MAX_MIDI`, `MS_PER_SECOND`), except where a
name would add nothing, such as `0`, `1` and `2`. Shared names must not
pull modules together that should stay apart: a constant belongs with the
concept it describes, and dependencies keep pointing from details to
abstractions (ADR 0006).

typescript-eslint, already approved (ADR 0008), has the rule
`@typescript-eslint/no-magic-numbers`. It accepts a number written
straight into a `const`, but not one passed through a function that
gives it a domain type, as in `export const STEPS_PER_BAR =
stepCount(16)`. Every typed constant in this code base is written that
way (ADR 0006.4), so the rule alone would demand two names for one
meaning.

## Decision

- **Rule.** Numbers in code have a name that states their meaning. A
  number counts as named when it is:
  - the value of a `const` declaration (`const MAX_MIDI = 127`);
  - the value of an object property (`{ attack: 0.005 }`), an enum
    member, a `readonly` class field, a class field's initial value or a
    parameter's default value: the key or field names it;
  - the only argument of a domain-type constructor (`midi`, `step`,
    `stepCount`, `bpm`, `seconds`, `velocity`, and later ones added to
    the rule's list) whose result is the value of a `const`, an object
    property, a class field or a parameter default (`const STEPS_PER_BAR = stepCount(16)`, `{ low: midi(36) }`): the
    constructor gives the number its type, the name gives it its
    meaning. Other calls get no such pass: `notes.slice(3)` still needs a
    name for `3`;
  - a numeric literal type, or an index in a type.
- **Exceptions.** `-1`, `0`, `1` and `2` are allowed anywhere: names such
  as `ONE` or `HALF` would only restate the digit. Anything else gets a
  name, even when it is used once. An `eslint-disable` for this rule is
  not used; a number that seems to need one gets a name instead.
- **Where constants live.** A constant sits next to the code that owns
  its meaning, unexported, until a second module needs the same meaning.
  It then moves to the module of the lowest layer that owns that concept
  (usually `core`) and is exported through that module's entry; the other
  modules import it along the allowed layer directions. A named concept
  of the domain, such as middle C (ADR 0011) or the octave, may live in
  its concept's module from the start. There is no global constants
  module: it would couple every module to every other one and to a file
  that changes for unrelated reasons. Two numbers that are equal by
  coincidence (a timeout and a tempo that are both 100) are not
  duplicates and keep separate names. Values that only one sound engine
  needs, such as its envelopes and tuning, stay in that engine, and a
  test double repeats an engine's values rather than importing the engine
  (ADR 0021).
- **CSS.** A value repeated across components (a touch-target size, a
  corner radius) becomes a custom property on the app's root, next to the
  colours. Checked in review; ESLint does not read CSS.
- **Enforcement.** A local ESLint rule, `astrochord/no-magic-numbers` in
  `scripts/lint/`, runs `@typescript-eslint/no-magic-numbers` with the
  options above and drops its reports for the domain-constructor case.
  It applies to `src/**/*.{ts,svelte}` (TypeScript, Svelte `<script>`
  blocks and templates) and `scripts/**/*.ts`. Lint rows show what fails
  and what passes, and the rule has its own unit tests.
- **Not covered by lint:** test files (`*.test.ts` and `tests/`), whose
  numbers are examples and expected values that read best as written;
  root configuration files, where every number is the value of a named
  option; CSS; and assignments to members (`this.count = 5`), which the
  base rule treats like object properties. Reviews still apply the rule
  to the last two.

## Consequences

- Numbers in reviewed code carry a meaning, and a meaning shared by
  several modules has one source.
- A local rule is one more file to keep working when typescript-eslint
  changes the rule's options or reports. Its unit tests and the lint rows
  catch that on an upgrade.
- A new domain-type constructor must be added to the rule's list before
  its constants can be written in one line.
- A number in an object property passes without a constant, so a value
  such as `velocity: velocity(0.8)` is named by its key only. Reviews
  still ask for a constant when a property value's meaning is unclear or
  is repeated elsewhere.

## Alternatives considered

- **The rule as it ships:** no local code, but every typed constant would
  need a plain constant first and a typed one after it, two names for one
  meaning.
- **Any call as a name** (not only domain constructors): simpler, but
  `const tail = notes.slice(3)` would pass with an unexplained `3`.
- **ESLint's core `no-magic-numbers`:** it now has the same TypeScript
  options and would also need the wrapper. The typescript-eslint version
  is used because the project takes its TypeScript rules from there.
- **Objects checked too (`detectObjects`):** every synthesiser setting
  and every option bag would need a constant that only repeats its key.
- **Tests checked too:** expected values such as `[60, 64, 67]` would
  turn into names that hide the very value the test checks.
- **A review-only rule:** cheaper, but not deterministic (ADR 0008).
