# 0019. Blank lines enforced by lint

- **Date:** 2026-12-13
- **Status:** Accepted
- **Amends:** ADR 0008 (adds spacing rules to the ESLint gate)

## Context

Code is easier to scan when steps are separated by blank lines. Prettier
(ADR 0008) keeps the blank lines an author writes, but never adds one, so
nothing stops long, dense blocks. Spacing should be checked and fixed by
tools, not added by hand, and it should follow an existing convention rather
than one invented here.

There is no single community standard for blank lines. Prettier, the
standard formatter for TypeScript, leaves them to the author, and the
ESLint Stylistic presets don't set them either. The closest thing to a
convention is the pair of rules ESLint shipped before
`padding-line-between-statements` replaced them: `newline-after-var` and
`newline-before-return`. ESLint has deprecated its formatting rules
(removed in ESLint 11); they are maintained in ESLint Stylistic.

## Decision

- **ESLint Stylistic** (`@stylistic/eslint-plugin`, MIT) is approved as a
  dev dependency (ADR 0013). Only its two blank-line rules are turned on;
  Prettier stays in charge of every other part of the layout, so the two
  never disagree.
- **`padding-line-between-statements`** requires a blank line:
  - after a group of `const`, `let` or `var` declarations, and after the
    imports (`newline-after-var`);
  - before `return` (`newline-before-return`);
  - before `if`, `for`, `while`, `do`, `switch`, `try` and `throw`;
  - before and after any multi-line block.
  Declarations, and imports, may stay together in a group.
- **`lines-between-class-members`** sets class methods apart with a blank
  line; consecutive fields may stay together.
- The rules apply to every linted file, tests included, and are fixed
  automatically by `npm run fix` (`eslint --fix`, then Prettier). The
  pre-commit hook fixes them in staged files (ADR 0020), and CI checks them
  with the rest of the lint gate.
- Tests in `tests/lint/spacing.test.ts` prove each rule reports dense code
  and fixes it to the expected layout.

## Consequences

- No hand-placed blank lines and no review comments about density.
- A few more lines per function. The `max-lines-per-function` and
  `max-lines` limits skip blank lines, so they are unaffected.
- Agents can run `npm run fix` after editing, so a commit or pull request
  does not fail on spacing. Claude Code does this automatically through a
  convenience hook in `.claude/` (ADR 0016); the rules themselves live in
  ESLint, so every agent and person gets the same result.

## Alternatives considered

- **ESLint's own deprecated rules:** no new dependency, but they disappear
  in ESLint 11 and receive no fixes.
- **The full ESLint Stylistic preset:** it overlaps with Prettier on
  indentation, quotes and line breaks, so the two tools would fight.
- **Prettier alone:** keeps blank lines but never adds them.
- **A larger rule set** (blank lines around every expression or
  declaration): more churn for little gain in readability.
