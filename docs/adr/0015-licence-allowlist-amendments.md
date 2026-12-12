# 0015. Licence allowlist amendments

- **Date:** 2026-12-13
- **Status:** Proposed
- **Amends:** ADR 0013 (licence rules only; the rest stands)

## Context

ADR 0013 allows only a fixed list of permissive licences across the whole
dependency tree and requires a new ADR for any exception. Installing the
package 1 toolchain shows two packages outside that list:

- **`minimatch`** and **`@isaacs/nonrecursive-glob-match`**, pulled in by
  ESLint and typescript-eslint, use the **Blue Oak Model License 1.0.0**. It
  is a short, permissive, OSI-approved licence with no copyleft terms,
  comparable to MIT.
- **`lightningcss`** and its platform binaries (`lightningcss-<platform>`),
  a required dependency of Vite 8, use **MPL-2.0**, a weak copyleft
  licence. It is a build tool: it transforms CSS at build time, and none of
  its code is included in the files served to browsers.

Avoiding them would mean dropping ESLint, which ADR 0008 requires, or
staying on Vite 7 with an older Svelte plugin, which only defers the
problem to the next upgrade.

## Decision

- Add **BlueOak-1.0.0** to the allowed licences for code.
- Allow **`lightningcss`** and **`lightningcss-*`** under MPL-2.0 as a
  named exception, because they are **build-time only** and never shipped.
  The exception covers these packages only, not MPL-2.0 in general.
- Exceptions are listed by name in `licences.policy.json`, each with the
  ADR that allows it, and checked by the licence script like everything
  else.

## Consequences

- The current Vite and ESLint versions can be used.
- MPL-2.0 obligations apply only when distributing modified lightningcss
  source, which this project never does.
- If lightningcss ever ends up in the browser bundle, this exception no
  longer holds and must be revisited.

## Alternatives considered

- **Vite 7 and `@sveltejs/vite-plugin-svelte` 6:** avoids lightningcss for
  now, but pins the project to an older major version with no upgrade path.
- **Treat all build-only dependencies as exempt:** simpler, but too broad;
  named exceptions keep each one deliberate.
