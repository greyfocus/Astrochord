# 0017. Fix every review finding

- **Date:** 2026-12-13
- **Status:** Accepted
- **Amends:** ADR 0014 (review handling)

## Context

ADR 0014 sets up independent reviews of every plan, task and branch. It
does not say what happens to findings a reviewer rates as minor.
Deferring minor findings is how technical debt builds up: each one is
small, but no later step is responsible for them. Code quality matters
for this project, and the reviews are already paid for.

## Decision

- **Every finding is fixed**, whatever its severity: critical, important
  or minor. That includes findings in the plan itself and findings that
  only the final branch review notices. Nothing is left as "nice to have"
  for later.
- **A finding goes to the owner instead of being fixed when:**
  - it contradicts an accepted ADR or spec, or
  - fixing it would take considerable work or add significant
    complexity.

  The owner decides. If the decision changes an earlier one, it is
  recorded in a new ADR.
- **A reviewer may be wrong.** The person running the work may reject a
  finding with a written reason, recorded with the work. Rejecting it
  because it is small is not a valid reason.

## Consequences

- Pull requests arrive with no known open issues.
- Each task takes more fix rounds, so it takes longer.
- Reviewers' severity ratings still set the order of work, but they no
  longer decide whether something gets fixed.

## Alternatives considered

- **Fix critical and important findings only (ADR 0014 as written):**
  faster, but minor issues pile up unowned.
- **Track minor findings in an issue list:** lists like that get read
  rarely and acted on even less.
