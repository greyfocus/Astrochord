# 0008. Code quality gates

- **Date:** 2026-12-13
- **Status:** Accepted

## Context

Linting is a must, and the architectural requirements (ADR 0006) should be
checked by tools, not by memory.

## Decision

- **Prettier** for formatting.
- **ESLint** with TypeScript and Svelte support, plus rules for import
  boundaries and complexity limits implementing ADR 0006.
- **TypeScript type-check** in strict mode (including Svelte components).
- A **pre-commit hook** runs formatting and lint on changed files.
- **GitHub Actions** runs format check, lint, type-check, unit tests with
  coverage, and browser tests on every push and pull request. A pull request
  cannot be merged while any check fails.

## Consequences

- Style debates disappear; structure is checked automatically.
- Commits and CI take a little longer.

## Alternatives considered

- Lint in CI only: problems found later than necessary.
- Lint locally only: easily skipped.
