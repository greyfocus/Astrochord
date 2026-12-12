# 0001. Record decisions in immutable ADRs and specs

- **Date:** 2026-12-13
- **Status:** Accepted

## Context

Astrochord is built mostly with AI assistance, across many separate sessions.
Each session starts without memory of earlier ones, and the project is also
meant to show how AI-driven development works in practice. Decisions
and the reasons for them need to survive between sessions and be visible to
anyone reading the repository.

## Decision

- Important decisions are recorded as Architecture Decision Records in
  `docs/adr/NNNN-title.md`, with Context, Decision, Consequences and
  Alternatives.
- Each piece of work starts from an agreed spec in
  `docs/specs/YYYY-MM-DD-topic.md`.
- Both are **immutable once accepted**. A changed decision gets a new ADR that
  says which one it supersedes; the old one is not edited.
- **The code is the source of truth.** Specs are implementation artifacts kept
  for reference; where code and an old spec disagree, the code wins.
- `CLAUDE.md` is the single living document: the current rules every session
  must follow.

## Consequences

- History of *why* is preserved without rewriting.
- Reading the current state of a decision may require following a chain of
  superseding ADRs.
- `CLAUDE.md` must be kept in step with accepted ADRs.

## Alternatives considered

- Living design docs updated over time: drift from the code and lose the
  history of reasoning.
- No written decisions: each new session would re-litigate them.
