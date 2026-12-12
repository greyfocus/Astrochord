# 0010. Public repository and Cloudflare Pages hosting

- **Date:** 2026-12-13
- **Status:** Accepted

## Context

Astrochord is a hobby project with no commercial aim. Fixes are welcome, but
the product direction is set by the ADRs, and there is no wish to run a
community. It doubles as a public example of AI-driven development. The app
has no secrets: its code ships to every browser. Hosting is on Cloudflare's
free plan.

## Decision

- **Public GitHub repository**, **MIT license**, GitHub's default settings.
  Nothing about contributions is stated for now.
- **Commits use a GitHub no-reply email address**, so no personal email is
  published in the history.
- **Cloudflare Pages** connected to the repository: production deploys from
  `main`, and each pull request gets a preview link for trying it on iPhone.
- Tests run in development sessions and GitHub Actions, never on Cloudflare.
  Pushes happen per unit of work, staying well inside the free plan's
  500 builds a month.

## Consequences

- Unlimited free CI minutes for a public repository.
- The repository serves as a showcase as-is; no extra polish expected.
- Any third-party assets must have licences compatible with public
  distribution (see ADR 0013).

## Alternatives considered

- Private repository: hides the showcase and limits free CI minutes, with no
  benefit since the shipped code is public anyway.
- No license: also low-effort, but prevents others reusing anything.
- Cloudflare Workers static assets: equivalent for this app; Pages is simpler
  to connect and gives per-PR previews.
