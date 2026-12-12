# Astrochord v1 — Work packages

- **Date:** 2026-12-13
- **Status:** Approved
- **Implements:** [v1 design](2026-12-13-astrochord-v1-design.md)
- **Note:** Frozen once approved, like every spec (ADR 0001).

## 1. Why split v1

The v1 design is too large for one reviewable pull request, and a single
pull request would give nothing to try on an iPhone until the very end. The
riskiest part on a phone, audio playback in iOS Safari, should be proven
early.

Each package below gets its own plan in `docs/plans/`, its own branch
(`v1-foundation`, `v1-walking-skeleton`, `v1-theory-and-keys`,
`v1-parts-and-visuals`, `v1-explorer-and-presets`) and pull request, and
its own Cloudflare preview. "One branch and pull request
per spec" (ADR 0009) applies per package: this document is the spec each
package's plan argues from, together with the v1 design.

## 2. Order

The order is a thin end-to-end slice first, then widening it.

| # | Package | What can be tried afterwards |
|---|---------|------------------------------|
| 1 | **Foundation** | A deployed placeholder page. Tooling, quality gates, CI, dependency and licence checks, `AGENTS.md`. Nothing musical. |
| 2 | **Walking skeleton** | Tap a chord and hear it on an iPhone. Major keys only, diatonic triads, a progression that loops with play/stop, close voicing, a block pattern, Tone.js playback with an electric piano, silent-switch workaround. Passes through every layer (`core → playback → state → ui`). |
| 3 | **Theory and keys** | All 12 keys and the 6 scales with correct spelling, seventh chords, borrowed chords, harmonic-function colours with hints, tempo, time signature, saved state. |
| 4 | **Parts and visuals** | Voicings and voice leading, rhythm patterns, the arpeggiator, step grids, note list, piano roll, lit keyboard. |
| 5 | **Explorer and presets** | Where next?, hear the pair, explain my progression, how it's built, style presets, dice buttons. |

Every package must leave the app deployable and every gate green.

## 3. Trade-offs accepted

- The walking skeleton's core types may need reshaping when the full theory
  arrives in package 3. That is cheaper than finding out late that playback
  doesn't work on iOS.
- Browser tests grow with each package rather than arriving in one go.

## 4. Package 1: Foundation

**Goal:** an empty but fully guarded project. After this package, every
later change is formatted, linted against the architecture rules,
type-checked, unit-tested, browser-tested and licence-checked, locally and
in CI.

**In scope**

- Vite, TypeScript (strict) and Svelte 5 (runes only) project with the four
  layer folders of ADR 0006.
- A placeholder page ("Astrochord", one line of tagline) that loads cleanly
  on phone, tablet and desktop sizes.
- Prettier, ESLint with the ADR 0006 rules (layer boundaries, module entry
  points, pure core, no `any`, size and complexity limits), type-check of
  app and tooling code.
- Vitest with the 90% line-coverage threshold for `core`.
- Playwright in Chromium and WebKit at iPhone, iPad and desktop sizes.
- `dependencies.approved.json` and the in-project dependency and licence
  checks of ADR 0013.
- A plain Git pre-commit hook and a GitHub Actions workflow running all
  gates.
- `AGENTS.md` (with `CLAUDE.md` importing it, ADR 0016) and a short
  `README.md`.
- `scripts/setup.sh`, one setup script for every agent environment.

**Done when** the pull request's CI is green, the Cloudflare preview shows
the placeholder page on an iPhone, and a deliberately broken change (a
layer violation, an unformatted file, an unapproved dependency) is
rejected by the gates.

**Settings outside the repository**, done by the owner with instructions
from the plan: branch protection and merge options on GitHub, connecting
Cloudflare Pages.
