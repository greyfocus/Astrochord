# 0014. Development workflow, models and reviews

- **Date:** 2026-12-13
- **Status:** Accepted

## Context

Astrochord is built by AI agents across many sessions. Quality depends less
on any single session than on a repeatable process: agreeing what to build,
planning it, building it test-first, and having every part checked by a
reviewer who did not write it. Different steps need different strengths:
design and review need judgement, implementation from a detailed plan
needs speed and consistency. Gaps, meaning requirements with no code or
test and inputs nobody thought about, are the most common failure and
the easiest to miss for the author.

## Decision

**Skills.** Work follows the Superpowers skills:

1. *brainstorming* → an agreed spec in `docs/specs/`;
2. *writing-plans* → a plan in `docs/plans/`;
3. *subagent-driven-development* → implementation, task by task, with
   *test-driven-development* for all of `core`;
4. *requesting-code-review* and *verification-before-completion* before
   claiming anything is done;
5. *finishing-a-development-branch* → the pull request.

**Models and effort per phase.**

| Phase | Model | Effort |
|-------|-------|--------|
| Brainstorming, design, planning (the main session) | Opus | medium |
| Implementing a task (subagent) | Sonnet | medium |
| Every review: plan, task, whole branch (subagent) | Opus | high |

The main session's model and effort are set by the person running it.
Subagents get theirs explicitly when dispatched.

**Reviews.** Nothing is handed over or merged unreviewed:

- **Plan review:** before the plan goes to the owner, a fresh reviewer
  checks it against the spec for missing requirements, ambiguous steps,
  inconsistent names and untested failure modes. Findings are fixed or
  brought to the owner.
- **Task review:** after each task, a fresh reviewer checks spec
  compliance (everything asked is built and tested, nothing extra), then
  code quality (ADR 0006 rules, clarity, test quality). Findings go back to
  an implementer and are re-reviewed until clean.
- **Branch review:** before the pull request, a fresh reviewer checks the
  whole branch against the spec and the plan, looking especially for
  missing pieces across tasks.
- Every review states explicitly what is **missing**, not only what is
  wrong.
- The owner reviews and merges the pull request.

**Plans** are kept in `docs/plans/`. Checkboxes are ticked during
execution; otherwise plans are treated like specs and not rewritten later.

## Consequences

- Each change is seen by at least two independent reviewers (task and
  branch) plus the owner.
- Higher token cost per change than a single-pass build. This is accepted
  because rework found late costs more.
- Implementation quality depends on plan quality. This is why plans are
  reviewed before work starts.

## Alternatives considered

- **One model for everything:** simpler, but either slower and costlier
  for implementation or weaker in design and review.
- **Review at the end only:** cheaper, but problems compound across tasks
  before anyone sees them.
- **Owner review only:** the owner's hands-on time is for trying the
  product (ADR 0007), not for catching bugs.
