# 0018. Coverage guards per layer

- **Date:** 2026-12-13
- **Status:** Accepted
- **Supersedes:** the coverage rule of ADR 0007 ("minimum 90% line
  coverage in `core`"). The rest of ADR 0007 stands.

## Context

Every feature must be covered by automated tests, measured rather than
assumed. ADR 0007 measured only `core`, and only as one average, so a
well-tested file could hide an untested one. Coverage can be measured only
for tests that run code under a coverage tool: unit tests, and component
tests running in a browser. Browser tests of whole user flows (Playwright)
can't produce a reliable figure across both Chromium and WebKit.

## Decision

**Thresholds per layer, checked for every file:**

| Code | Test type | Lines | Branches |
|------|-----------|-------|----------|
| `src/core` | Unit tests (Vitest), written test-first | 95% | 90% |
| `src/state` | Unit tests | 90% | 85% |
| `src/playback` | Unit tests against a fake audio engine | 90% | 85% |
| `src/ui` | Component tests in a real browser (Vitest browser mode, Chromium) | 80% | 70% |
| `scripts` | Unit tests | 90% | 85% |

- **Per file:** every source file must meet its layer's thresholds on its
  own. A file with no tests at all counts as 0%, never as "not measured".
- **Exclusions** only by exact path, listed in one place in the coverage
  configuration with a reason for each, and reviewed like any other change.
  The expected exclusions are the thin Tone.js adapter in `playback`, which
  needs real audio, and the app entry point.
- **User flows:** every feature in a spec gets at least one Playwright
  browser test, in Chromium and WebKit. This is checked in review, not
  measured.
- **Component tests** run in Chromium only, because V8 coverage works only
  there. WebKit behaviour is covered by the Playwright browser tests.
- Two dev dependencies are approved for this (ADR 0013):
  `@vitest/browser-playwright` and `vitest-browser-svelte`, both MIT.
- **Mutation testing** is not used for now; to be reconsidered once `core`
  holds real logic.

## Consequences

- Untested code fails the gate the moment it is added, in every layer.
- The UI gets fast, focused component tests in addition to the slower
  flow tests.
- More test code to write and maintain, especially for components.
- Coverage measures what ran, not what was checked. Review still judges
  whether the tests assert anything meaningful.

## Alternatives considered

- **`core` only (ADR 0007):** leaves the UI, state and playback unmeasured.
- **One global average:** easy to meet while individual files go
  untested.
- **Coverage from Playwright flow tests:** Chromium only, needs a
  coverage-conversion package, and is coarse.
- **Mutation testing (Stryker):** measures how good the tests are, not
  just how much they run, but adds a large dependency tree and slow CI.
  Deferred.
