# 0011. On-screen notes instead of file export

- **Date:** 2026-12-13
- **Status:** Accepted

## Context

Ideas from Astrochord end up in tools like Ableton Live, an MPC or an Ableton
Move. Moving MIDI files between phone, computer and hardware is unwanted
friction, and Move in particular has no direct MIDI-file import. Entering the
notes by hand is simpler.

## Decision

- No file export and no Web MIDI output in v1.
- The display is designed for copying by hand:
  - a **step grid** per part matching hardware step sequencers (16 steps per
    bar in 4/4, 12 in 3/4 and 6/8);
  - exact **note names with octave numbers** for every voiced chord;
  - the current step highlighted during playback.
- Octaves follow the **Ableton convention: middle C = C3 (MIDI 60)**.
- Notes are always on the grid (no timing humanisation) so what is shown can be
  copied exactly.

## Consequences

- No cross-device file handling to build or support.
- Patterns are limited to what can be shown clearly on a step grid.
- Export can be added later as a new decision if wanted.

## Alternatives considered

- MIDI file export: works for Live and MPC, not Move; adds file shuffling
  between devices.
- Web MIDI output: not available on iOS.
- Scientific pitch notation (middle C = C4): standard in theory texts, but would
  not match what Ableton's tools display.
