# 0006. Architectural requirements

- **Date:** 2026-12-13
- **Status:** Accepted

## Context

Code quality matters even though the code is mostly AI-written: clean code,
low coupling, high cohesion and modularity. Across many development sessions,
structure decays unless the rules are explicit and checked by tools.

## Decision

The following are binding requirements. Each is enforced by tooling where a
tool can check it; CI fails on violations.

1. **Layered, dependencies point inward.**
   - `core/` — pure domain logic (theory, harmony, patterns, sequence). No
     framework, no audio, no browser APIs.
   - `playback/` — the only user of the audio library, behind a small player
     interface consuming `core`'s note events.
   - `state/` — application state and on-device persistence.
   - `ui/` — Svelte components; display and input only, no domain logic.
   - Allowed: `ui → state → core`, `ui → playback → core`, `state → core`.
     `core` imports nothing outside itself. *(lint: import boundaries)*
2. **One job per module, small public entry.** Modules are imported only
   through their `index.ts`. *(lint)*
3. **Pure, deterministic core.** No globals, hidden state or clocks in `core`;
   randomness comes from an injected seeded generator.
4. **Typed domain.** Distinct types for note names, MIDI numbers, steps,
   durations, Roman numerals and similar; strict mode; no `any`.
   *(compiler, lint)*
5. **Small units.** Limits on function length, cyclomatic complexity,
   parameter count and file size. *(lint)*
6. **Clean code:** cohesive modules, clear names, no duplication, no dead code.
   *(lint where possible, review otherwise)*
7. **What is shown equals what plays.** Display and audio are driven from the
   same note events produced by `core`.

These rules are also listed in `CLAUDE.md` so every session applies them.

## Consequences

- Most of the app is pure functions in `core`, quick to test directly.
- The audio engine or UI framework can be swapped without touching music logic.
- Some extra indirection (interfaces, entry files) compared with a quick
  prototype.

## Alternatives considered

- Conventions without enforcement: erode over many sessions.
- Feature folders mixing UI and logic: simpler at first, but couples domain
  logic to the framework and to audio, making it harder to test.
