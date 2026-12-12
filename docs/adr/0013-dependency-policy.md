# 0013. Dependency policy

- **Date:** 2026-12-13
- **Status:** Accepted

## Context

Every dependency brings code to review, updates to track, licence terms and
supply-chain risk. The JavaScript ecosystem makes it easy to pull in a package
for a few lines of code, and AI-assisted development tends to reach for
packages by habit. The project is public and MIT-licensed, so everything it
ships must be compatible with that.

## Decision

**Keep dependencies to a minimum.**

- Prefer, in order: the language and web platform; a small, tested helper
  written in the project; a dependency.
- A dependency is justified only for substantial, hard-to-get-right work
  (e.g. music theory, audio scheduling, a UI framework, test runners) — never
  for a comparator, a sort, a deep clone, a debounce or similar.
- Favour well-maintained, typed packages with few transitive dependencies.
- Use the tools' built-in features before adding plugins (e.g. ESLint's own
  import restrictions before a boundaries plugin; a plain Git hook script
  before a hook manager).

**Every direct dependency is approved by a human.**

- New runtime or development dependencies are proposed with a reason and the
  alternatives considered, and added only after explicit approval.
- Approved packages are listed in `dependencies.approved.json`. CI fails if
  `package.json` contains a direct dependency missing from that list, so any
  change to the list is visible in review.
- Versions are pinned via the lockfile; upgrades of approved packages don't
  need new approval, but a major version that changes licence or adds
  significant new transitive dependencies does.

**Licences: permissive open source only, no copyleft.**

- Allowed for code: MIT, ISC, BSD-2-Clause, BSD-3-Clause, Apache-2.0, 0BSD,
  CC0-1.0, Unlicense.
- Not allowed: any copyleft licence, strong or weak (GPL, LGPL, AGPL, MPL,
  EPL, CDDL and similar); source-available or restricted licences (SSPL, BSL,
  Commons Clause, non-commercial terms); packages with no licence.
- Assets (audio samples, fonts, images) may also use CC0, CC-BY (with credit
  given) and, for unmodified fonts only, SIL OFL.
- The rule covers the whole dependency tree, including transitive packages.
  CI checks the licence of every installed package against the allowlist,
  using a small script in the project rather than another dependency.
  Exceptions need explicit approval and are recorded in a new ADR.

## Consequences

- Smaller attack surface, smaller bundle, fewer upgrade chores.
- Some utilities are written and tested in-house instead of imported.
- Adding a package takes a deliberate step, which slows down impulsive
  additions — by design.

## Alternatives considered

- Free use of packages: fastest in the short term, costly later.
- Allowing weak copyleft (LGPL, MPL): usually workable for bundled web code,
  but adds obligations and judgement calls not worth having here.
- A third-party licence checker: one more dependency for a job a short
  script can do.
