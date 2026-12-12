# 0012. Standard theory terms with plain-language hints

- **Date:** 2026-12-13
- **Status:** Accepted

## Context

Astrochord is aimed at people with little theory background who want to learn
while playing, and to pick up vocabulary that works when talking with other
musicians. Friendly invented labels ("home", "tension") are easier at first
but don't transfer.

## Decision

- All labels use **standard music-theory terms**: tonic, subdominant,
  dominant; Roman numerals; borrowed chord; cadence names; interval names.
- Each term has a **short plain-language hint**, e.g. "tonic — home: stable,
  resolved", shown inline or on tap.
- Hints stay short (one line), in keeping with ADR 0003.

## Consequences

- Real terminology is learned through use.
- The UI needs space or an interaction (tap/hover) for hints, including on a
  phone.

## Alternatives considered

- Friendly labels only: easier, but not shareable vocabulary.
- Standard terms only: accurate, but opaque for a beginner.
