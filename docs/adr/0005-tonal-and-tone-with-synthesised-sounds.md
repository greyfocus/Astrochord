# 0005. Tonal.js for theory, Tone.js with synthesised sounds

- **Date:** 2026-12-13
- **Status:** Accepted

## Context

Correct note spelling, scales, chords and intervals are easy to get subtly
wrong when written from scratch. Audio needs accurate timing in the browser
(timers like `setTimeout` drift) and must work on iOS Safari. Browsers have no
built-in instrument sounds; the Web MIDI API only talks to external devices
and is not available on iOS.

The sound only needs to make the harmony clear: which notes play and how they
move. Final sounds are chosen later in a DAW or on hardware, so realism adds
little. Astrochord is a toy (ADR 0003) used mostly on phones, where download
size matters.

## Decision

- **Tonal.js** for music-theory primitives, wrapped inside `core/theory` so the
  rest of the code depends on our own types, not the library's.
- **Tone.js** for audio scheduling and playback, used only inside `playback/`.
- **Synthesised sounds only**, built from Tone.js synths — no sample files.
  Start with a few simple, warm presets, e.g. an electric piano, a soft pad and
  a pluck. Chord and arpeggiator parts can use different presets so they are
  easy to tell apart. Presets stay mellow and clean so dense voicings don't
  turn muddy.
- Audio starts on the first user tap, with a workaround so it plays with the
  iPhone silent switch on.

## Consequences

- Nothing to download beyond the app itself; playback is ready instantly.
- No asset licences or credits to manage.
- The sound is clearly synthetic, which suits the sci-fi toy character.
- Synth voices cost more processing than sample playback; with a handful of
  simultaneous notes this is well within a recent iPhone's means, but
  polyphony should stay bounded.
- Two runtime dependencies to keep up to date, each isolated behind our own
  interfaces.

## Alternatives considered

- Sampled acoustic piano (e.g. Salamander Grand Piano, CC-BY 3.0, or the CC0
  VCSL collection): more realistic, but adds megabytes of download and, for
  some sets, a credit requirement — for realism the use case doesn't need.
- Hand-written theory code: more to test, more room for spelling errors.
- Raw Web Audio API: possible, but means rebuilding a scheduler and synth
  voices.
- Web MIDI to external instruments: unavailable on iOS.
