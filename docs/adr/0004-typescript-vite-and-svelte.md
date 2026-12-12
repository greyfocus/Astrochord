# 0004. TypeScript, Vite and Svelte

- **Date:** 2026-12-13
- **Status:** Accepted

## Context

The app needs automated tests, linting, modular code and a build to static
files (ADR 0002). The code is mostly AI-written but must stay easy to read
and review. It must run smoothly on phones,
including a playhead that updates many times per bar.

## Decision

- **TypeScript** in strict mode for all code.
- **Vite** as dev server and build tool, producing static files.
- **Svelte** (version 5, runes syntax only) for the UI layer.

## Consequences

- Types catch a whole class of mistakes before running (e.g. a note name
  passed where a MIDI number is expected) and document the domain.
- Svelte components read close to plain HTML, which helps review; the runtime
  is small and updates are fine-grained.
- Svelte has a smaller ecosystem than React, and older Svelte 4 examples are
  common; lint rules must keep code on Svelte 5 conventions.
- Because domain logic lives outside the UI (ADR 0006), the framework could be
  replaced without touching the music logic.

## Alternatives considered

- **React:** widest familiarity and ecosystem, but more boilerplate and
  re-render plumbing for fast-changing state. Familiarity matters little: no
  other contributors are expected.
- **Preact:** React's API with a small runtime; a reasonable fallback if
  React-style code were ever preferred.
- **Vue:** a sound middle ground with no specific advantage here.
- **Solid:** fast, but the smallest ecosystem of the options.
- **No framework:** no dependency, but means hand-building state and rendering
  plumbing, i.e. more code to maintain and test.
- **Single self-contained HTML page:** fastest start, but no good home for
  tests, linting and modules.
