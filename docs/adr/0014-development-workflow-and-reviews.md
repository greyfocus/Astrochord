# 0014. Development workflow, model roles and reviews

- **Date:** 2026-12-13
- **Status:** Accepted

## Context

Astrochord is built by AI agents across many sessions, and not always by
the same agent (ADR 0016). Quality depends less on any single session than
on a repeatable process: agreeing what to build, planning it, building it
test-first, and having every part checked by a reviewer who did not write
it. Different steps need different strengths. Design and review need
judgement. Implementation from a detailed plan needs speed and
consistency. Gaps are the most common failure, and the easiest for the
author to miss. A gap is a requirement with no code or test, or an input
nobody thought about.

## Decision

**Phases.** Every piece of work goes through these phases in order:

1. **Design:** agree what to build, recorded as a spec in `docs/specs/`.
2. **Plan:** break it into tasks, each with its own tests, in
   `docs/plans/`.
3. **Plan review:** a fresh reviewer checks the plan against the spec.
4. **Implementation:** task by task. All of `core` is built test-first.
5. **Task review:** after each task, a fresh reviewer checks it.
6. **Branch review:** before the pull request, a fresh reviewer checks
   the whole branch.
7. **Pull request:** reviewed and merged by the owner.

**Roles and models.** Each role has a model tier. Each agent maps the
tiers onto its own models.

| Role | Tier | Effort | Claude Code mapping |
|------|------|--------|---------------------|
| Planner (design, plan; the main session) | strongest reasoning model | medium | Opus, medium |
| Implementer (one task at a time) | fast coding model | medium | Sonnet, medium |
| Reviewer (plan, task, branch) | strongest reasoning model | high | Opus, high |

Agents that can't run subagents do the phases themselves in sequence. In
that case each review starts from a fresh context: a new session, or a
reviewer subagent where one is available.

**Reviews.**

- **Plan review:** the reviewer looks for missing requirements, ambiguous
  steps, inconsistent names, wrong technical claims and untested failure
  modes. Findings are fixed or brought to the owner.
- **Task review:** first spec compliance (everything asked is built and
  tested, nothing extra), then code quality (ADR 0006 rules, clarity, test
  quality). Findings go back to an implementer and are re-reviewed until
  clean.
- **Branch review:** the whole branch against the spec and the plan,
  looking especially for pieces missing between tasks.
- Every review states explicitly what is **missing**, not only what is
  wrong.

**Plans** are kept in `docs/plans/`. Each task's commit ticks its own
checkboxes. Otherwise plans are treated like specs and not rewritten
later.

**Claude Code** runs these phases with the Superpowers skills:
brainstorming, writing-plans, subagent-driven-development,
test-driven-development, requesting-code-review,
verification-before-completion and finishing-a-development-branch. Other
agents use their own equivalents. The phases and reviews are the rule;
the skills are one way to follow it.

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
- **Tie the process to one agent's skills:** less to write down, but
  other agents couldn't follow it (ADR 0016).
