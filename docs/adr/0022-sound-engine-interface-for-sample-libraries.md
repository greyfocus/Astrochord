# 0022. A sound engine interface that fits sample libraries

- **Date:** 2026-12-13
- **Status:** Proposed
- **Amends:** ADR 0021 (the shape of `SoundEngine` and what `core` knows
  about sounds; the module split, lint rules and wiring stand)

## Context

ADR 0021 split `playback` into a player and a `SoundEngine`, with the
Tone.js synths as the first engine. Its interface was shaped by that
engine. Two free sample libraries were used as references for what a
professional engine needs:

- **VSCO 2 Community Edition** (Versilian Studios, CC0): an orchestra
  mapped in SFZ over multisampled WAV files, gigabytes in full. Many
  instruments, each with a limited range and several articulations
  (sustain, staccato, pizzicato) recorded as separate samples.
- **Salamander Grand Piano v3** (Alexander Holm, CC-BY 3.0): one Yamaha
  C5 at 48 kHz/24-bit, 16 velocity layers, sampled every minor third so
  the sampler repitches in between, plus release samples (damper and
  string resonance) played when a key is let go, and sustain-pedal
  noises. Its licence requires a credit.

Against these, ADR 0021's interface falls short:

- **Note shape.** `play({ sound, notes, duration, time, velocity })`
  gives a whole chord one velocity and one length. Both libraries pick
  samples per note (velocity layer, round robin), and voicings with a
  louder top note need per-note velocity. There is no articulation.
- **Note endings.** A piano's release samples sound when the key goes
  up, so an engine must act at the end of a note too, including when
  the user presses stop. Nothing says what happens when a pitch is
  struck again while it still rings, which a real piano handles by
  damping the old note.
- **Capabilities.** Synths play any pitch; sampled instruments have a
  range, and outside it they are silent or stretched until they sound
  wrong. Nothing tells `core` the range, so a voicing could show notes
  that don't play, breaking ADR 0006 rule 7 (what is shown equals what
  plays). Nothing lists articulations, pedal support, download size or
  the credit a licence requires.
- **Loading and memory.** `load(): Promise<void>` has no progress and no
  way to cancel, and nothing frees memory. Decoded audio is larger than
  the 24-bit WAV it came from and many times a compressed download; iOS
  Safari ends pages that use too much.
- **Timing.** "Time in seconds on the audio clock" assumes engines share
  one clock, but nothing makes them: an engine could create its own
  `AudioContext`. Nothing says how far ahead the player schedules, or
  how to take back notes already scheduled when the user stops or
  changes the progression.

## Decision

`SoundEngine` keeps its place and role from ADR 0021, with the shape
below. Names may be refined in the walking-skeleton plan; the behaviour
may not.

**Notes**

- **One note per call.** `play(note)` takes a `SoundNote`: `sound`
  (`SoundId`), `pitch` (MIDI number), `velocity` (0 to 1), `time` and
  `duration` (seconds on the shared audio clock) and `articulation`. A
  chord is several notes with the same `time`.
- **Velocity is musical, not a layer index.** `core` produces velocities
  as intent (accents, a louder top note). Each engine maps them to its
  own layers or synth levels with its own curve.
- **Articulation is a `core` type**, a closed union with only
  `'sustain'` in v1. New values are added when a sound needs them. An
  engine that lacks an articulation plays `'sustain'` instead.
- **Each note ends the way the instrument ends.** At `time + duration`
  the engine releases the note, playing release samples or a synth's
  release stage. A note on a pitch that is still sounding in the same
  sound first releases the earlier note, as a piano's damper would, so
  every engine handles repeated notes alike.

**Capabilities**

- **Each engine publishes a catalogue**, `sounds(): readonly
  SoundInfo[]`. A `SoundInfo` is plain data defined in `core`: `id`,
  display name, playable range (lowest and highest MIDI number), the
  articulations it has, whether it has a sustain pedal, an approximate
  download size (0 for synths) and its credit (author, source and
  licence; empty for our own synths).
- **`core` receives the range.** `ui` passes the chosen sound's
  `SoundInfo` into `core` wherever notes are chosen, so voicings and
  arpeggios stay within the range and every note shown is a note that
  plays. Synth sounds declare a range too, chosen by ear.
- **Size is a choice of sound, not a setting.** An engine may offer one
  instrument as several sounds of different download size, for example a
  piano with 4 velocity layers and one with all 16. The catalogue's size
  lets `ui` say what a choice costs on a phone.
- **Credits are shown.** `ui` lists the credit of every sound that has
  one, which CC-BY sets such as Salamander require.
- **Saved sounds survive an engine swap.** Each engine names a default
  `SoundId`. The wiring replaces a saved id the current engine lacks
  with that default, and `ui` says so.

**Loading**

- `load(sound, { onProgress, signal })`: progress as a fraction from 0
  to 1, cancellation through an `AbortSignal`. `unload(sound)` frees
  decoded audio. `isLoaded(sound)` lets the player refuse to start an
  unloaded sound instead of playing silence.

**Time**

- **One clock, owned by the wiring.** The wiring creates the single
  `AudioContext` (through Tone.js or not) and an output node, and gives
  both to every engine it creates. Engines never create their own, so a
  non-Tone.js engine, such as an SFZ player in an `AudioWorklet`, shares
  the player's clock and the iOS unlock on first tap.
- **The player schedules ahead; engines only obey times.** The player
  hands notes to the engine a short, fixed lookahead before they sound,
  chosen in the walking-skeleton plan (on the order of 100 ms). Tempo
  and looping live only in the player. Engines must accept future times
  and provide `cancelFrom(time)`, which drops notes not yet started, and
  `releaseAll(time)`, which releases sounding notes as if their
  durations ended then, release samples included. `dispose()` stays.

**Sustain pedal, prepared for but not in v1**

- v1 produces no pedal. When it comes, the pedal is a `core` event in
  the same stream as the notes, so the screen can show it, and engines
  whose `SoundInfo` says they have a pedal get an optional
  `pedal({ sound, time, down })`. For a sound without one, the player
  lengthens the notes held under the pedal instead, so every engine
  sounds the pedal's effect, if not its noise.
- Pitch bend, other controllers, per-part mixing and effects stay out of
  scope. Each would be an added optional method or `SoundNote` field,
  not a change to existing ones.

The fake engine of ADR 0021 implements all of this, so the player's
lookahead, cancelling, repeated notes, pedal fallback and the
not-loaded case are tested without audio.

**What a sample engine would still need**, at that time, beyond ADR
0021's list:

- a curated subset of the library (instruments, velocity layers)
  converted to a compressed format that Safari and Chromium both decode,
  and a check of decoded memory on an iPhone;
- for VSCO, an SFZ reader or a build-time conversion of its SFZ maps to
  the engine's own map: browser SFZ players such as sfz.js cover only
  some opcodes, and Salamander's SFZ uses ARIA-specific ones;
- for Salamander, a candidate to evaluate is `@tonejs/piano`, a Tone.js
  player built for it with velocity layers, release samples and pedal.
  Being Tone.js, it fits ADR 0021's lint rule as it stands. Any package
  still needs approval (ADR 0013).

## Consequences

- A sample engine, from `Tone.Sampler` up to a full SFZ player or a
  multi-layer piano, fits the interface without changing the player,
  `core` or `state`.
- `core` gains sound range and articulation as inputs, which v1 synths
  barely use. Voicing code has to respect a range from the start.
- The player cannot use the Tone.js Transport anyway (ADR 0021 keeps
  Tone.js out of it), so it is its own lookahead scheduler, reading the
  shared clock through a `now()` function the wiring gives it. Stop and
  edit then behave the same in every engine.
- More of the interface for the synth engine to implement trivially
  (progress jumps to 1, nothing to unload, no pedal, no credit).
- The app gains a credits list once any CC-BY sound ships.

## Alternatives considered

- **Keep chord-level `play`:** shorter calls, but per-note velocity and
  articulation would need a breaking change later.
- **MIDI messages as the interface:** universal, and natural for pedal,
  but note on/off pairs with no duration push timing and note tracking
  into every engine, and carry no range, loading or credit information.
- **Range handled by the engine** (drop or transpose notes out of
  range): keeps `core` unaware of sounds, but then the screen and the
  sound disagree.
- **Sample quality as a global setting:** simpler to describe, but it
  hides download size from the choice of sound, and an engine with one
  size per instrument would have to fake the setting.
- **Pedal left to each engine:** engines without a pedal would ignore it,
  so the same progression would sound different per engine.
