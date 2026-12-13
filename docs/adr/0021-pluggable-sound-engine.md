# 0021. A pluggable sound engine behind the player

- **Date:** 2026-12-13
- **Status:** Accepted
- **Amends:** ADR 0005 and ADR 0006 (how `playback` is structured inside;
  the choice of synthesised sounds for v1 stands)

## Context

ADR 0005 chose synthesised sounds from Tone.js synths, with no sample
files. That suits v1, but a sample-based sound library may be wanted later:
more realistic instruments, or sounds a producer recognises from their DAW.
ADR 0006 already puts the audio library behind a small player interface,
but says nothing about the boundary between *scheduling* notes and
*making sound*. If the first playback code mixes the two, swapping synths
for samples means rewriting the player rather than adding a module.

No audio code exists yet. Playback first arrives in the walking skeleton
(work package 2), so the boundary costs least if it is drawn there.

## Decision

Inside `src/playback`, scheduling and sound production are separate
modules, joined by a `SoundEngine` interface that does not expose Tone.js
types.

- **`playback/player`** turns `core`'s note events into a schedule (loop,
  start and stop, tempo) and asks a `SoundEngine` to play each event. It
  knows nothing about synths or samples.
- **`SoundEngine`** (exported from `$playback/player`, which uses it;
  engine modules import the type from there), roughly:
  - `load(sound): Promise<void>` — prepares a sound. A synth engine
    resolves at once; a sample engine fetches and decodes files.
  - `play({ sound, notes, duration, time, velocity })` — one parameter
    object, which keeps it within the 4-parameter lint limit; time in
    seconds on the audio clock, notes as `core` MIDI numbers, never
    Tone.js types.
  - `releaseAll()` and `dispose()`.
- **`playback/synth-sounds`** is the v1 implementation: the electric piano,
  pad and pluck presets of ADR 0005, built from Tone.js synths. It is the
  thin adapter that ADR 0018 lets coverage exclude.
- **A fake engine** implementing the same interface is what playback tests
  run against (ADR 0007, 0018), so the seam is exercised from day one.
- **Sound identity lives in `core`.** The chosen sound per part is saved
  with the part settings (v1 design 5.9), and `state` may import only
  `core`. So a `SoundId` type (a plain identifier, no audio) sits in a
  `core` module, and each engine maps `SoundId`s to its own presets.
- **Enforced by lint:** only engine modules, `src/playback/*-sounds/`, may
  import Tone.js; the rest of `playback` (the player and its types) may
  not. Engine modules are imported only by the wiring, never by
  `playback` modules (the player or another engine).
- **Choosing the engine** happens once, where the app is wired together
  (`src/main.ts` or the `ui` root), not inside the player.

A later sample engine, such as `playback/sampled-sounds`, then only adds a
module and an entry in that wiring. It would still need, at that time:

- a new ADR superseding ADR 0005's "synthesised sounds only";
- owner approval for any new package (ADR 0013), and an update to the
  lint rule restricting audio libraries to engine modules
  (`src/playback/*-sounds/`) if it is not Tone.js (for example
  `Tone.Sampler` needs no new package);
- a record of the sample set's licence and any credit it requires, since
  the licence check covers npm packages only;
- a loading state in the UI and a plan for the first tap on iOS, which
  must start audio before slow sample downloads finish.

## Consequences

- Swapping or adding a sound engine touches `playback` and the wiring
  only; `core`, `state` and the rest of `ui` stay as they are.
- The player is tested against the fake engine without audio, which ADR
  0018 requires anyway.
- One more interface and module in the walking skeleton than a direct
  Tone.js player would need.
- `load()` is async even though synths don't need it, so the player and
  UI handle "not ready" from the start.

## Alternatives considered

- **Leave it until samples are wanted:** less code now, but the first
  player would likely call Tone.js synths directly and need reworking.
- **Expose Tone.js instruments as the interface** (e.g. any
  `Tone.Instrument`): simpler, and `Tone.Sampler` would fit, but it ties
  every engine to Tone.js and leaks its types beyond the adapter.
- **Put the engine choice in `state`:** not allowed, since `state` may not
  import `playback` (ADR 0006).
