# 0007. Testing strategy

- **Date:** 2026-12-13
- **Status:** Accepted

## Context

Manual testing is not part of the plan; hands-on time goes to trying the
product. Correctness must be established by automated tests. Most of the app's value is
deterministic music logic; the UI is comparatively thin. Sound itself cannot be
judged by a test.

## Decision

- **Test-first (TDD)** for all of `core`. Minimum 90% line coverage in `core`,
  enforced in CI.
- **Unit tests** with Vitest for `core` and `state`.
- **Browser tests** with Playwright for user flows, run in Chromium and WebKit
  at iPhone, iPad and desktop sizes. Written alongside each feature.
- **Playback** is verified through the note events and schedule given to the
  player interface, not by listening.
- Random features use a seeded generator so tests are repeatable.
- Cloud development sessions have network access to Playwright's browser
  download hosts and a setup script that installs Chromium and WebKit, so
  browser tests run before pushing as well as in CI.

## Consequences

- Fast, reliable feedback on the music logic.
- WebKit tests approximate Safari on iOS but are not the real device; the
  hands-on use on real devices remains the final check for feel and sound.
- Some test-writing overhead on every feature.

## Alternatives considered

- Writing tests at the end: tends to test what was built rather than what was
  intended, and coverage slips.
- Browser tests only: slow and brittle for detailed music logic.
- Unit tests only: misses broken flows and layout on phones.
