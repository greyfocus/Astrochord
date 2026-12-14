# Package 4: Parts and Visuals Implementation Plan

> **For agentic workers:** Follow the phases in `AGENTS.md` (ADR 0014). With Claude Code, use superpowers:subagent-driven-development (or superpowers:executing-plans) to carry out this plan task by task. Steps use checkbox (`- [ ]`) syntax. Each task's commit ticks that task's boxes.

**Goal:** Choose how the chords are played (close, open or spread voicing, voice leading, six rhythm patterns per meter, a sound) and switch on an arpeggiator beside them (mode, rate, octaves, gate, a sound). See exactly what plays: a step grid per part with the current step lit, the notes of every chord with octave numbers, a read-only piano roll of both parts with a playhead, and a keyboard that lights the notes sounding now. Find the part settings again on the next visit.

**Architecture:** `core` gains the pieces that decide notes: `voicing` voices a whole progression (three styles, voice leading, within the sound's range); `rhythm` holds the curated patterns per meter; a new `arpeggio` module turns a voiced chord into a bar of arpeggio notes, with randomness from a new `random` module's seeded generator; `arrangement` lays both parts out as one `Sequence` whose events carry their part and their spelled name; and a new `readout` module turns that sequence into what the page shows (grid cells, the notes of each bar, the notes sounding at a position, the piano-roll and keyboard spans). The display and the player read the same `Sequence`, which `Studio` derives once (design 6.7). `playback/player` accepts note lengths that are fractions of a step (the arpeggiator's gate), reports a fractional playhead, and compares a changed loop sound by sound, so a change to one part never cuts the other when the parts use different sounds (ADR 0024, proposed with this plan). A new `playback/synth-catalogue` lists the three synth sounds without Tone.js, so the page can offer them before audio starts; `synth-sounds` adds the pad and the pluck. `state` gains the part settings and saves them. In `ui`, two part panels and four views join the page, and `App.svelte` is split, since it is at the 250-line limit.

**Tech Stack:** As in package 3 (Node 24, TypeScript 6.0, Svelte 5, Vite 8, Vitest 5, Playwright 1.66, Tonal, Tone.js 15). **No new dependencies:** voicing, patterns and the arpeggiator are our own code; the piano roll and keyboard are SVG and HTML drawn by Svelte; the pad and pluck are Tone.js synths (`Synth`, `FMSynth`) already in the bundle's reach.

**Spec:** `docs/specs/2026-12-13-v1-work-packages.md` (section 2, row 4), within `docs/specs/2026-12-13-astrochord-v1-design.md` (sections 5.4, 5.5, 5.6, 5.8, 5.9 and 6). Decisions: ADRs 0005, 0006, 0007, 0011, 0012, 0013, 0018, 0021, 0022, 0023, and 0024 (proposed in this plan's PR).

**Branch:** `v1-parts-and-visuals`, created from `main` once this plan's PR has merged.

## Preconditions

- The owner has accepted ADR 0024 (release one sound's notes), proposed in this plan's PR, before Task 6 relies on it.
- The owner has approved this plan and answered the questions in its PR (listed under "Questions for the owner" below). The plan is written for the recommended answers; a different answer changes only the tasks named next to the question.

## Readings of the spec

The work-packages row is one line, so these choices are recorded here for the owner to confirm.

- **Two parts, one sequence.** The chord part and the arpeggiator are two parts of one `Sequence`. Every `NoteEvent` says which part it belongs to and how its note is spelled (`E♯3`, not `F3`, in F♯ major), so every view reads the sequence the player plays and nothing is worked out twice. The arrangement takes the voicings `Studio` derives once, rather than voicing again.
- **Voicings** (design 5.4), from the chord's notes in close position:
  - *Close:* every note within one octave, stacked from the lowest. Without voice leading, the root is at the bottom, in octave 3 (C3 to B3), as in packages 2 and 3.
  - *Open:* the close voicing with its second-lowest note raised an octave, so it spans more than an octave (C3 G3 E4; Cmaj7: C3 G3 B3 E4).
  - *Spread:* the root alone in the bass, at least an octave below a close voicing of all the chord's notes (C2 + C3 E3 G3), like a pianist's left hand.
- **Voice leading** (on by default): the first chord is voiced as above; each later chord takes, among the inversions of its close voicing at every octave (made open for *open*, given its bass for *spread*), the one that moves least from the chord before. A candidate must fit the sound's range as a whole, and its lowest upper note (the lowest note, or the one above the bass for *spread*) must lie within an octave of the first voicing's, so the loop never climbs or falls bar after bar; every chord has such a candidate, since any 12 semitones hold one of its inversions. Movement is the sum, over each note of either chord, of the distance to the nearest note of the other, so a triad can follow a seventh chord. A tie goes to the lower voicing. For *spread*, the upper notes are voice-led and the bass is the root placed as above. The loop's first chord never depends on its last, so a progression sounds the same every time round and the first bar can be read alone. See question 3.
- **Range** (ADR 0022): every voicing and arpeggio stays within its part's sound. A voicing that would leave the range moves by whole octaves; one that cannot fit throws, as `closeVoicing` does now (no v1 sound is that narrow).
- **Rhythm patterns** (design 5.4): the same six in every meter, *Block*, *Pulse*, *Offbeat stabs*, *Boom-chick*, *Broken chord* and *Ballad*, each written for 4/4, 3/4 and 6/8 (table in Task 3), so changing the meter keeps the pattern. A hit plays the whole voicing, its lowest note (*bass*), the rest (*upper*), or one note counted from the bottom (wrapping, for *Broken chord*). Velocity accents are part of each pattern; every hit starts and ends on a step. See question 5.
- **Tapping a chord** previews it as it will sound in the loop: the voicing it takes at the end of the progression (voice-led from the chord before it), struck as one block for half a bar in the chord part's sound. The pattern and the arpeggiator are not previewed.
- **Arpeggiator** (design 5.5): it uses each bar's chord, in root position starting an octave above the chord part's close voicing (root in octave 4), repeated over 1 to 3 octaves, moved down by whole octaves to fit its sound. It restarts at each bar. Modes: *Up*, *Down*, *Up and down* (no repeated top or bottom note), *Random* (seeded, see below), and three chord-tone patterns: *Alberti* (low, high, middle, high: tones 1, 3, 2, 3 of the chord), *Pedal* (the root between each other note: 1 2 1 3 1 4 …) and *Skip* (1 3 2 4 3 5 …). A note that starts on a beat (`step % beatLength === 0`) is accented. *Alberti* uses the lowest three tones only, so its octave range changes nothing. See question 6.
- **Rate** is the time between arpeggio notes: 1/4 is 4 steps, 1/8 is 2 and 1/16 is 1, in every meter (in 6/8, 1/4 gives three notes a bar). **Gate** is how much of that time each note sounds: *Short* a quarter, *Normal* half, *Long* all of it. At 1/16, a short note lasts a quarter of a step, so note lengths may be fractions of a step (a new `Duration` type). Starts stay on the grid (design 5.4). See question 2.
- **Random** draws each note from the chord's tones with a generator seeded by a fixed number and the bar's index, so each bar differs, the loop repeats exactly, and the page shows what will play. A way to roll again comes with package 5's dice buttons.
- **Sounds per part** (design 5.8): three synth sounds, *Electric piano*, *Soft pad* and *Pluck*, each part with a sound picker; the chord part defaults to the electric piano and the arpeggiator to the pluck. A part with no saved sound uses its own default; a saved sound the engine lacks is replaced with the engine's one default, the electric piano, and the page says so (ADR 0022). Both parts may use the same sound; then ADR 0022's damper rule applies across them, so an arpeggio note on a pitch the chord holds releases the chord's note. The arrangement applies the same rule to the events it produces (an earlier event of the same sound and pitch ends where the later one starts; when both start on the same step, the chord part's is dropped, as the engine would silence it), so the views show the shortened note the engine plays. The catalogue with its per-part defaults is the engine's own catalogue (`sounds()` returns the same constant), published without Tone.js so the page can offer it before audio starts; the engine's single `defaultSound` (ADR 0022) stays the electric piano: the chord part's default, and the replacement for any saved sound the engine lacks. See questions 1 and 9.
- **Step grid** (design 5.6): one per part, for one bar: the bar at the playhead while playing; when stopped, the selected chord's bar, otherwise the first. A square per step, grouped by beat (four steps in 4/4 and 3/4, six in 6/8); a phone shows one beat per row (4 × 4, 3 × 4, 2 × 6), a wide screen one row. A square where notes start shows what starts: the chord's name when the whole voicing starts there, otherwise the notes with octaves (`C3`, or `E3 G3`); a square where notes carry on is shaded; an accented start is brighter. The step playing now is outlined. See question 7.
- **An empty progression** shows none of the four views, only the hint `Add chords to see the steps, notes, piano roll and keyboard.`
- **Note list** (design 5.6): each chord of the progression with the notes of its chord part, lowest first, with octave numbers (middle C is C3, ADR 0011).
- **Piano roll** (design 5.6): the whole loop fitted to the page's width (no sideways scrolling), one row per semitone from the lowest to the highest note played, bar lines, the two parts in two colours, and a playhead line while playing. The step grid is where exact steps are read. See question 10.
- **Keyboard** (design 5.6): whole octaves from the C at or below the lowest note of the loop to the B at or above the highest, two octaves at least (C3 to B4 when empty), C keys labelled with their octave. While playing, it lights the notes sounding at the playhead, in the colour of their part. When stopped, it outlines the chord-part notes of the bar the grids show, so a voicing can still be read. White keys keep a minimum width; a keyboard wider than the screen scrolls sideways inside its own frame, never the page. See question 8.
- **Lit means sounding.** The playhead is read as a fractional step (a `Position`), so a short arpeggio note is lit only while it sounds.
- **Part settings on a phone** sit in two sections, *Chord part* and *Arpeggiator*, each a disclosure (`<details>`) closed by default whose summary line names the current settings, so the page doesn't turn into a panel of controls (anti-goal, design 3). The transport sticks to the bottom of the screen, so Play stays in reach. See question 11.
- **Saved state** (design 5.9) adds the part settings. The record keeps `version: 1`: the new `parts` field is read field by field like the rest, so a package 3 save keeps its key, progression and settings and gains the default parts. See question 12.
- **Not in this package:** the dice buttons for voicing and pattern (package 5, with the other dice), "Hear the pair" and "How it's built", which will reuse this package's keyboard (package 5).

## Questions for the owner

Asked in this plan's PR.

1. **Sounds per part come in this package** (recommended): a soft pad and a pluck join the electric piano, and each part has a sound picker (Tasks 7, 8, 10). The design gives the arpeggiator the pluck by default, so the pluck is needed here anyway. Otherwise only the pluck is added, fixed to the arpeggiator, and the pickers wait for a later package (none on the roadmap has them).
2. **Note lengths may be fractions of a step** (recommended), so the gate matters at every rate; starts stay on the grid (Tasks 1, 4, 5, 6). The alternative keeps whole steps, and the gate does nothing at 1/16.
3. **Voicing definitions and voice leading** as under "Readings": open raises the second-lowest note an octave; spread puts the root alone at least an octave below; voice leading keeps the least movement, and the loop's first chord is always voiced the same (Task 2).
4. **The first chord in close position keeps its root in octave 3**, as now, and the arpeggiator starts an octave higher, so the two parts mostly sit apart on the piano roll and the ear can tell them apart; open and spread voicings reach octave 4, where the two can meet (Tasks 2, 4).
5. **Six patterns with the same names in every meter** (Block, Pulse, Offbeat stabs, Boom-chick, Broken chord, Ballad), so a meter change keeps the pattern (Task 3). Their steps and accents are in Task 3's table.
6. **Arpeggiator modes:** Up, Down, Up and down, Random, and the chord-tone patterns Alberti, Pedal and Skip. Random repeats the same notes every loop until package 5's dice can roll again (Task 4).
7. **The step grid shows one bar**: the bar playing, or when stopped the selected chord's bar, otherwise the first; one beat per row on a phone (Task 11).
8. **The keyboard outlines the shown chord when stopped**, and lights notes only while they sound (Task 11). The alternative leaves it blank when stopped.
9. **Both parts may use the same sound**; the damper rule of ADR 0022 then releases a chord note when the arpeggio plays the same pitch, and the arrangement shortens that note too, so the views show what plays (Tasks 5, 6, 10). The alternative stops the same sound being picked twice.
10. **The piano roll fits the whole loop to the width**, without scrolling (Task 11). With eight bars in 4/4, a step is about 2 px wide on a 320 px phone: readable as a shape, while exact steps are read from the grid.
11. **Part settings in two closed sections with a summary line, and a transport that sticks to the bottom of the screen** (Tasks 10, 11).
12. **Saved records stay version 1** with the parts added, so a save from package 3 is kept (Task 9). The alternative, version 2 with a migration, does the same with more code.
13. **ADR 0024 (proposed):** `releaseAll` takes an optional sound, so changing the arpeggiator doesn't cut the chord part for a step when the two use different sounds (Task 6). Without it, Task 6 keeps today's release of every sound.

## Global Constraints

- Everything in the earlier packages' Global Constraints still holds: strict TypeScript, no `any`, runes only, the layers and their allowed imports, flat modules with an `index.ts` entry and `$layer/<module>` imports, pure `core`, coverage per file, browser tests in all six projects, lint limits (functions 40 lines, complexity 10, 4 parameters, files 250 lines), the commit rules of ADR 0009, 0010 and 0016, Tonal only in `src/core/theory`, Tone.js only by deep path in `src/playback/*-sounds`, one `AudioContext` created in `src/main.ts`.
- **No new packages.** If a step seems to need one, stop and ask the owner (ADR 0013).
- **No magic numbers (ADR 0023).** Every number other than `-1`, `0`, `1` and `2` gets a name next to the code that owns it (`PATTERNS`, `GATE_FRACTION`, `RATE_STEPS`, `ARP_VELOCITY`, `ARP_ACCENT_VELOCITY`, `ACCENTED_FROM`, `LOWEST_OCTAVE`, `MULBERRY_INCREMENT`, …), exported only when a second module needs it, from the lowest layer that owns the concept. The pattern table is data: object properties built with the domain constructors (`step(4)`, `stepCount(2)`, `velocity(0.65)`). The new constructors `duration` and `position` join the list in `scripts/lint/magic-numbers.ts`, with rows in `tests/lint/rows-numbers.ts` showing each named and unnamed, and in AGENTS.md rule 8's list in the same commit. CSS reuses the root's custom properties; the part colours (`--chord-part`, `--arp-part`), the step size and the minimum key width join them.
- **Shown equals played (ADR 0006.7).** Every view reads `studio.sequence`, the same `Sequence` the conductor hands the player; no view voices, arranges or arpeggiates on its own.
- **Determinism (ADR 0006.3).** `core/random`'s generator is passed in; nothing in `core` calls `Math.random`.
- Middle C is C3, MIDI 60 (ADR 0011). Standard terms with a one-line hint (ADR 0012); the exact copy is under Tasks 10 and 11.
- Values: voicings `close`, `open`, `spread`, default `close`, voice leading on; patterns `block`, `pulse`, `stabs`, `boom-chick`, `broken`, `ballad`, default `block`; arpeggiator off, mode `up`, rate `1/8`, octaves `1`, gate `normal`; gate fractions `0.25`, `0.5`, `1`; rate steps `4`, `2`, `1`; arpeggio velocity `0.7`, arpeggio accent `0.8` (`ARP_ACCENT_VELOCITY`); arpeggio seed `1`; sound ranges: electric piano 36–96 (as now), soft pad 36–84, pluck 48–96; a grid cell counts as accented at velocity `0.8` or more (`ACCENTED_FROM`, in `readout`).

## Review Focus

1. **Shown equals played.** For a progression with each voicing, each pattern and the arpeggiator on, the notes in the note list, the grid's labels, the piano roll's rectangles and the keyboard's lit keys are exactly the fake engine's notes. Tasks 5, 10 and 11 test this.
2. **Voice leading and range.** Every voicing in every key stays in its sound's range, voice leading never climbs or falls bar after bar, and the loop's first bar is the same however the progression ends. Task 2 tests all 72 keys.
3. **Changing a part while the loop plays** (voicing, pattern, arpeggiator on and off, rate, sound). The beat doesn't jump, nothing doubles or sticks, a changed sound takes over at the next step, and a chord held by both parts in one sound is damped as ADR 0022 says. Tasks 6 and 10 test this.
4. **The phone.** On an iPhone, the loop with a spread voicing, *Pulse* and a 1/16 arpeggio over 3 octaves plays without gaps while the playhead, grid, roll and keyboard move; the views redraw only what changed. At 320 px, nothing scrolls the page sideways and every control is at least 44 px. Task 12 tests the layout; the PR asks the owner to try the sound.
5. **Saved records** from package 3 (no `parts`), with unknown values in `parts`, or with a sound id the engine lacks: the page opens with the valid fields kept, the rest at their defaults, and the note about the sound. Task 9 tests each case.

---

## File structure

| Path | Responsibility |
|------|----------------|
| `src/core/time/` | Adds `Duration`, `Position` and their constructors, `beatLength` |
| `src/core/theory/` | Adds `PitchName`, `pitchName` (a spelled note with its octave) |
| `src/core/random/` | New: `Random`, `seededRandom` |
| `src/core/voicing/` | `VoicingStyle`, `VoicedNote`, `voiceProgression`; close, open and spread; voice leading |
| `src/core/rhythm/` | `PatternId`, `HitVoices`, `pattern(id, meter)`: the six patterns in three meters |
| `src/core/arpeggio/` | New: `ArpSettings` and its parts, `arpeggiate` |
| `src/core/arrangement/` | `Part`, `NoteEvent` with `part`, `name` and a `Duration` length; two-part `arrangeProgression` from voicings, with the damper rule; `arrangePreview` from a voicing; `SoundCatalogue`, `chooseSound` |
| `src/core/readout/` | New: `gridCells`, `barNotes`, `soundingAt`, `pitchSpan`, `keyboardSpan` |
| `src/playback/player/` | Fractional lengths; `currentPosition()`; a changed loop compared and released sound by sound |
| `src/playback/synth-catalogue/` | New: the three `SoundInfo`s, `SYNTH_CATALOGUE`, without Tone.js |
| `src/playback/synth-sounds/` | Pad and pluck voices; a voice per sound id |
| `src/state/parts/` | New: `ChordPartSettings`, `ArpPartSettings`, `Parts`, `DEFAULT_PARTS` |
| `src/state/session/`, `src/state/saved/` | Part transitions; `SavedState.parts`, saved and parsed |
| `src/ui/studio.svelte.ts` | Parts, chosen sounds, `voicings`, `sequence` |
| `src/ui/conductor.svelte.ts` | Plays `studio.sequence`; loads sounds; `position` |
| `src/ui/ChordPartControls.svelte`, `ArpControls.svelte` | The two part sections |
| `src/ui/StepGrid.svelte`, `NoteList.svelte`, `PianoRoll.svelte`, `Keyboard.svelte` | The four views |
| `src/ui/Theme.svelte`, `Settings.svelte`, `WhatPlays.svelte` | `App.svelte` split: theme, the controls, the views |
| `src/main.ts` | Passes `SYNTH_CATALOGUE` to `App`; the rig loads sounds on demand |
| `tests/e2e/parts-and-visuals.test.ts` | The new user flows in all six projects |

---

### Task 1: Durations, beats, spelled pitches and a seeded generator

**Files:**
- Modify: `src/core/time/{time,index}.ts` and `time.test.ts`; `src/core/theory/{notes,types,display,index}.ts` and `{notes,display}.test.ts`; `scripts/lint/magic-numbers.ts`, `tests/lint/rows-numbers.ts`, `AGENTS.md` (rule 8's constructor list)
- Create: `src/core/random/{index,random}.ts` and `random.test.ts`

**Interfaces:**
- Produces:
  - `$core/time`: `type Duration = Brand<number, 'Duration'>`, a length in steps, finite and more than 0, possibly a fraction; `duration(n: number): Duration` throws otherwise. `type Position = Brand<number, 'Position'>`, a place in the loop in steps, finite and 0 or more, possibly a fraction; `position(n: number): Position` throws otherwise. `beatLength(meter: Meter): StepCount`: 4 in 4/4 and 3/4, 6 in 6/8 (a dotted quarter), from a named table.
  - `$core/theory`: `type PitchName = Brand<string, 'PitchName'>` (`'Bb2'`, `'E#3'`); `pitchName(name: NoteName, pitch: Midi): PitchName`, the octave counted by letter, so that `B#` at MIDI 60 is `B#2` and `Cb` at 71 is `Cb4`; it throws when the name's pitch class is not the pitch's. `displayName` accepts a `PitchName` (`'Bb2'` → `'B♭2'`).
  - `$core/random`: `type Random = () => number` (0 inclusive to 1 exclusive); `seededRandom(seed: number): Random` (mulberry32, its constants named). `seed` must be an integer, else it throws.

- [x] **Step 1: Write the failing tests**

- `time.test.ts`: `duration(0.25)` and `duration(16)` pass; `0`, `-1`, `NaN` and `Infinity` throw; `position(0)` and `position(2.5)` pass, `-0.5` and `NaN` throw; `beatLength` gives 4, 4, 6.
- `notes.test.ts`: `pitchName('C', 60)` is `C3`; `('A', 69)` `A3`; `('C', 0)` `C-2`; `('Bb', 58)` `Bb2`; `('B#', 60)` `B#2`; `('Cb', 71)` `Cb4`; `('E#', 65)` `E#3`; `('Bbb', 57)` `Bbb2`; `('C', 61)` throws.
- `display.test.ts`: `'Bb2'` → `'B♭2'`, `'F##4'` → `'F♯♯4'`, `'C-2'` unchanged.
- `random.test.ts`: two generators with seed 1 give the same 100 values; seeds 1 and 2 differ in their first value; every value of 1000 lies in [0, 1); their mean lies between 0.45 and 0.55; `seededRandom(1.5)` throws.
- `rows-numbers.ts`: `const D = duration(0.25)` and `const P = position(2.5)` pass; `f(duration(0.25))` and `f(position(2.5))` are reported.

- [x] **Step 2: Run to verify they fail**

Run: `npx vitest run src/core tests/lint`. Expected: FAIL.

- [x] **Step 3: Implement.** `pitchName`'s octave is `floor((pitch − alteration) / 12) + LOWEST_OCTAVE`, with `LOWEST_OCTAVE = -2` (MIDI 0 is C-2 when middle C is C3) and the alteration read from the name's accidentals.

- [x] **Step 4: Verify and commit**

Run: `npm run check`. Commit: `Add durations, beats, octaves and a seeded generator`.

---

### Task 2: Voicings and voice leading

**Files:**
- Create: `src/core/voicing/{styles,lead}.ts` and `{styles,lead}.test.ts`
- Modify: `src/core/voicing/{close,index}.ts` and `close.test.ts`; the callers of `closeVoicing`, which now returns notes rather than numbers: `src/core/arrangement/arrange.ts` (`barEvents` takes `.pitch`) and `src/playback/synth-sounds/catalogue.test.ts`

**Interfaces:**
- Consumes: `NoteName`, `Midi`, `MidiRange`, `ScaleChord`, `pitchClass`, `MIDDLE_C`, `SEMITONES_PER_OCTAVE`, `scaleChords`, `tonicOf`, `PITCH_CLASSES`, `SCALE_NAMES` (tests) from `$core/theory`.
- Produces (`$core/voicing`):
  - `type VoicingStyle = 'close' | 'open' | 'spread'`; `VOICING_STYLES` in that order.
  - `interface VoicedNote { readonly name: NoteName; readonly pitch: Midi }`.
  - `voiceProgression(chords: readonly VoicedChord[], options: { style: VoicingStyle; voiceLeading: boolean; range: MidiRange }): readonly (readonly VoicedNote[])[]`: one voicing per chord, notes sorted by pitch.
  - `closeVoicing` stays (the arpeggiator builds on it) and returns `VoicedNote[]`.

- [x] **Step 1: Write the failing tests**

Range `{36, 96}` unless stated; C major chords.
- Without voice leading: close C `[60,64,67]`, F `[65,69,72]`, G `[67,71,74]`; open C `[60,67,76]`, Cmaj7 `[60,67,71,76]`; spread C `[48,60,64,67]`, Cmaj7 `[48,60,64,67,71]`.
- With voice leading, close C–F–G–C: `[60,64,67]`, `[60,65,69]`, `[59,62,67]`, `[60,64,67]`; close C–G7: `[60,64,67]`, `[59,62,65,67]`; open C–F: `[60,67,76]`, `[60,69,77]`; spread C–F: `[48,60,64,67]`, `[41,60,65,69]`.
- Names follow the key: F♯ major's vii° in close position is `E#`, `G#`, `B` at `[65,68,71]`.
- The first voicing doesn't depend on the rest: for C–F–G and C–Am–F, voicing 0 is the same.
- For every scale, every tonic and every style, with voice leading on, the progression I–IV–V–vi–ii–vii–iii–I (by degree) in triads and in sevenths voiced with `range` `{36, 96}`, and again with `{48, 84}`, has every note within the range used, and no voicing's lowest upper note is more than an octave from the first voicing's. The circle of fifths I–IV–vii–iii–vi–ii–V–I, voice-led twice round, also stays in that window.
- A range too narrow for the chord (`{60, 62}`) throws a `RangeError`.

- [x] **Step 2: Run to verify they fail**

Run: `npx vitest run src/core/voicing`. Expected: FAIL.

- [x] **Step 3: Implement** as under "Readings". Candidates are the close voicing's rotations, each moved by whole octaves; `open` and `spread` apply their rule to each; candidates outside the range or outside the octave window (`DRIFT_LIMIT`, 12 semitones) are dropped; the movement and the tie rule are pure functions in `lead.ts`.

- [x] **Step 4: Verify and commit**

Run: `npm run check`. Commit: `Voice chords close, open or spread, and lead them`.

---

### Task 3: Six rhythm patterns in three meters

**Files:**
- Modify: `src/core/rhythm/{patterns,index}.ts` and `patterns.test.ts`
- Create: `src/core/rhythm/table.ts` (the pattern data) and `table.test.ts`
- Modify also: `src/core/arrangement/arrange.ts` (the preview builds its events directly, no longer through a `Pattern` named `'Preview'`) and `arrange.test.ts` (its hand-built pattern gains `id` and `voices`)

**Interfaces:**
- Produces (`$core/rhythm`):
  - `type PatternId = 'block' | 'pulse' | 'stabs' | 'boom-chick' | 'broken' | 'ballad'`; `PATTERN_IDS` in that order; `DEFAULT_PATTERN: PatternId = 'block'`.
  - `type HitVoices = 'all' | 'bass' | 'upper' | { readonly index: number }`: the whole voicing, its lowest note, all but the lowest, or one note counted from the lowest (0), wrapping past the top.
  - `interface Hit { step; length: StepCount; velocity; voices: HitVoices }`; `Pattern` keeps `name`, `meter`, `hits`, and gains `id`.
  - `pattern(id: PatternId, meter: Meter): Pattern`. `blockPattern(meter)` stays until Task 5, as `pattern('block', meter)`, for its current callers.

The patterns (step: voices, length, velocity; `n` counts from 0):

| | 4/4 (16 steps) | 3/4 (12) | 6/8 (12) |
|---|---|---|---|
| Block | 0: all, 16, 0.8 | 0: all, 12, 0.8 | 0: all, 12, 0.8 |
| Pulse | every 2nd step from 0: all, 2; 0.8 on 0, 4, 8, 12, else 0.6 | every 2nd from 0: all, 2; 0.8 on 0, 4, 8, else 0.6 | every 2nd from 0: all, 2; 0.8 on 0 and 6, else 0.6 |
| Offbeat stabs | 2, 6, 10, 14: all, 1, 0.75 | 2, 6, 10: all, 1, 0.75 | 2, 4, 8, 10: all, 1, 0.75 |
| Boom-chick | 0 and 8: bass, 4, 0.85; 4 and 12: upper, 2, 0.65 | 0: bass, 4, 0.85; 4 and 8: upper, 2, 0.65 | 0 and 6: bass, 2, 0.85; 2, 4, 8, 10: upper, 2, 0.65 |
| Broken chord | step 2n, n = 0–7: index n, 2, 0.7 | 2n, n = 0–5: index n, 2, 0.7 | 2n, n = 0–5: index n, 2, 0.7 |
| Ballad | 0: bass, 16, 0.8; 0: upper, 6, 0.65; 6: upper, 2, 0.5; 8: upper, 8, 0.6 | 0: bass, 12, 0.8; 0: upper, 8, 0.65; 8: upper, 4, 0.5 | 0: bass, 12, 0.8; 0: upper, 6, 0.65; 6: upper, 6, 0.55 |

Display names: `Block`, `Pulse`, `Offbeat stabs`, `Boom-chick`, `Broken chord`, `Ballad`.

- [x] **Step 1: Write the failing tests**

- `table.test.ts`, for every pattern and meter: every hit starts within the bar and ends at or before its end; hits are sorted by step; the `id`, `meter` and `name` are right.
- `patterns.test.ts`: the table's rows above, one assertion per cell (for example Boom-chick in 3/4 has three hits, at 0, 4 and 8, voices bass, upper, upper); `blockPattern('4/4')` equals `pattern('block', '4/4')`.

- [x] **Step 2: Run to verify they fail**

Run: `npx vitest run src/core/rhythm`. Expected: FAIL.

- [x] **Step 3: Implement.** The table is data in `table.ts`, built with the domain constructors; helpers generate the repeated rows (every second step) so the file stays readable.

- [x] **Step 4: Verify and commit**

Run: `npm run check`. Commit: `Add six rhythm patterns in each meter`.

---

### Task 4: The arpeggiator

**Files:**
- Create: `src/core/arpeggio/{index,types,tones,modes,arpeggiate}.ts` and `{tones,modes,arpeggiate}.test.ts`

**Interfaces:**
- Consumes: `VoicedChord`, `VoicedNote`, `closeVoicing` (`$core/voicing`); `Random` (`$core/random`); `Meter`, `Step`, `Duration`, `stepsPerBar`, `beatLength`, `duration` (`$core/time`); `Velocity`, `velocity` (`$core/sound`); `MidiRange` (`$core/theory`).
- Produces (`$core/arpeggio`):
  - `type ArpMode = 'up' | 'down' | 'up-down' | 'random' | 'alberti' | 'pedal' | 'skip'`; `ARP_MODES` in that order.
  - `type ArpRate = '1/4' | '1/8' | '1/16'`; `ARP_RATES`. `type ArpOctaves = 1 | 2 | 3`; `ARP_OCTAVES`. `type ArpGate = 'short' | 'normal' | 'long'`; `ARP_GATES`.
  - `interface ArpSettings { readonly mode: ArpMode; readonly rate: ArpRate; readonly octaves: ArpOctaves; readonly gate: ArpGate }`; `DEFAULT_ARP: ArpSettings` (`up`, `1/8`, 1, `normal`).
  - `interface ArpNote { readonly step: Step; readonly length: Duration; readonly note: VoicedNote; readonly velocity: Velocity }`, the step counted within the bar.
  - `arpTones(chord: VoicedChord, octaves: ArpOctaves, range: MidiRange): readonly VoicedNote[]`: the tones, lowest first.
  - `arpeggiate(input: { chord: VoicedChord; meter: Meter; settings: ArpSettings; range: MidiRange; random: Random }): readonly ArpNote[]`: one bar.
  - `ARP_SEED = 1`: the seed the arrangement combines with each bar's index.

- [x] **Step 1: Write the failing tests**

C major triad, range `{48, 96}`, 4/4, unless stated.
- `tones.test.ts`: 1 octave `[72,76,79]`; 2 octaves `[72,76,79,84,88,91]`; 3 octaves of C `[60,64,67,72,76,79,84,88,91]` (moved down an octave to fit); 3 octaves of Cmaj7 run from 60 to 95; names are kept (`E#` stays `E#` in F♯ major).
- `modes.test.ts`, tone indices for 3 tones and 8 slots: up `0 1 2 0 1 2 0 1`; down `2 1 0 2 1 0 2 1`; up-down `0 1 2 1 0 1 2 1`; alberti `0 2 1 2 0 2 1 2`; pedal `0 1 0 2 0 1 0 2`; skip `0 2 1 0 2 1 0 2` (with 6 tones: `0 2 1 3 2 4 3 5`). Up-down with 6 tones and 12 slots: `0 1 2 3 4 5 4 3 2 1 0 1`.
- `arpeggiate.test.ts`:
  - Up, 1/8, normal: 8 notes at steps 0, 2, …, 14, each 1 step long, pitches `72 76 79 72 76 79 72 76`; velocity 0.8 at steps 0, 4, 8 and 12, 0.7 elsewhere.
  - 1/16 short: 16 notes, each 0.25 long; 1/4 long: 4 notes, each 4 long.
  - 6/8 at 1/4: notes at 0, 4 and 8, only step 0 accented; 6/8 at 1/8: accents at 0 and 6.
  - Random with `seededRandom(5)` twice gives the same notes; every pitch is one of the tones; a fixed generator returning 0 always picks the lowest tone.

- [x] **Step 2: Run to verify they fail**

Run: `npx vitest run src/core/arpeggio`. Expected: FAIL.

- [x] **Step 3: Implement.** Tones start from `closeVoicing` moved up an octave (`ARP_OCTAVE_ABOVE`), add whole octaves, then move down by octaves while the top is above the range; if the bottom then falls below it, the top octaves are dropped until it fits. Each mode is a function from (tone count, slot) to a tone index, in a named table.

- [x] **Step 4: Verify and commit**

Run: `npm run check`. Commit: `Add the arpeggiator`.

---

### Task 5: Two parts in one sequence, and the readout

**Files:**
- Modify: `src/core/arrangement/{arrange,index}.ts` and `arrange.test.ts`; `src/playback/player/{schedule,player}.ts` (lengths become `Duration`s: `toNote` takes a `Duration`, and joining a bar hands over the remainder `step + length − loopStep` as a `Duration`, which may be a fraction, never through `stepCount`); `src/playback/fake-engine/fixtures.ts`; `src/ui/conductor.svelte.ts`; `src/ui/app-fixtures.ts` (`chordPitches(chord: VoicedChord | undefined)` keeps its callers in `conductor.test.ts`, `App-edit.test.ts` and `App-follow.test.ts`, and now returns the sorted pitches of `voiceProgression([chord], { style: 'close', voiceLeading: false, range })`)
- Delete: `blockPattern` and its test in `src/core/rhythm` (every caller now passes a `PatternId`)
- Create: `src/core/arrangement/{parts,damper,sounds}.ts` and `{parts,damper,sounds}.test.ts`; `src/core/readout/{index,grid,notes,spans}.ts` and `{grid,notes,spans}.test.ts`

**Interfaces:**
- Consumes: Tasks 1–4; `SoundInfo`, `SoundId` (`$core/sound`).
- Produces:
  - `$core/arrangement`:
    - `type Part = 'chords' | 'arp'`; `PARTS`.
    - `NoteEvent` gains `part: Part` and `name: PitchName`; its `length` becomes a `Duration`. `Sequence` keeps its shape; its doc comment says events are sorted by step, then part (chords first), then pitch.
    - `interface ChordPartInput { readonly sound: SoundInfo; readonly pattern: PatternId }`; `interface ArpPartInput { readonly sound: SoundInfo; readonly settings: ArpSettings }`. The voicing style and voice leading are not inputs here: they are already in the voicings.
    - `arrangeProgression(input: { chords: readonly VoicedChord[]; voicings: readonly (readonly VoicedNote[])[]; meter: Meter; chordPart: ChordPartInput; arp: ArpPartInput | null }): Sequence`: one bar per chord, its voicing (same index) played with `pattern(id, meter)`; the arpeggio (if any) from `arpeggiate` per bar, with the bar's chord (the arpeggio is built from the chord in root position, not from the voicing) and `seededRandom(ARP_SEED + bar)`. The two lists have the same length, else it throws. Then the damper rule: an event followed, before it ends, by an event of the same sound and pitch ends where that one starts; when both start on the same step, the one earlier in sequence order (the chord part's) is dropped, never shortened to 0.
    - `arrangePreview(input: { notes: readonly VoicedNote[]; sound: SoundInfo; meter: Meter }): Sequence`: the notes struck together at step 0 for half a bar, part `chords`, at `BLOCK_VELOCITY`.
    - `interface SoundCatalogue { readonly sounds: readonly SoundInfo[]; readonly defaults: Readonly<Record<Part, SoundId>>; readonly fallback: SoundId }` (`fallback` is the engine's `defaultSound`); `chooseSound(catalogue: SoundCatalogue, part: Part, saved: SoundId | null): { readonly sound: SoundInfo; readonly replaced: boolean }`: the saved sound if the catalogue has it; the part's default for `null`; otherwise the fallback, with `replaced` true (ADR 0022).
  - `$core/readout`:
    - `interface GridCell { readonly step: Step; readonly kind: 'start' | 'held' | 'rest'; readonly names: readonly PitchName[]; readonly whole: boolean; readonly accent: boolean }`: `names` are the notes starting there, lowest first; `whole` when they are every note the part plays in that bar; `accent` when a starting note has velocity at or above `ACCENTED_FROM` (0.8).
    - `gridCells(sequence: Sequence, part: Part, bar: number, meter: Meter): readonly GridCell[]`: one per step of the bar; `bar` counts from 0.
    - `barNotes(sequence: Sequence, part: Part, meter: Meter): readonly (readonly { name: PitchName; pitch: Midi }[])[]`: per bar, the distinct notes of the part, lowest first.
    - `soundingAt(sequence: Sequence, at: Position): readonly NoteEvent[]`: events with `step ≤ at < step + length`, both parts.
    - `pitchSpan(sequence: Sequence): MidiRange | null`: lowest and highest pitch; `null` when empty.
    - `keyboardSpan(span: MidiRange | null): MidiRange`: from the C at or below `low` to the B at or above `high`, at least two octaves (adding an octave above), C3–B4 when `null`.

- [x] **Step 1: Write the failing tests**

Test sound `{36, 96}` for both parts; bars and steps count from 0.
- `arrange.test.ts`:
  - The voicings of C–F–G (voice-led close: `[60,64,67]`, `[60,65,69]`, `[59,62,67]`) in 4/4 with block, no arpeggio: 9 events; bar 2's names `B2 D3 G3`; every event's part is `chords` and its length 16.
  - The same with boom-chick in 3/4: bar 0 holds `C3` at step 0 (bass), `E3 G3` at 4 and 8.
  - With the arpeggiator (up, 1/8, normal): 8 arp events per bar, part `arp`, lengths 1; bar 0's first arp pitch is 72.
  - Random arpeggio: two arrangements give equal sequences; bars 0 and 1 of a C–C progression differ.
  - `arrangePreview` of `[60,64,67]` in 3/4: 3 events at step 0, length 6.
- `damper.test.ts`: with one sound for both parts, an open C (`[60,67,76]`) held for the bar and an arpeggio Up at 1/8 over 1 octave (72, 76, 79, …): the chord's 76 ends at step 2, where the arp's 76 starts; with two sounds nothing is shortened; a pulse pattern's repeated chords are unchanged (they end before the next starts); with one sound, a chord voicing `[69,72,77]` (F) and an arp Up whose first note is 77 at step 0, the chord's 77 is dropped and the arp's kept, and no event has a length of 0.
- `sounds.test.ts`: a known saved id is kept; `null` gives the part's default with `replaced` false; an unknown id for the arpeggiator gives the fallback (not the arpeggiator's default) with `replaced` true.
- `grid.test.ts`: block in 4/4: cell 0 `start`, `whole`, `accent`; cells 1–15 `held`. Boom-chick in 4/4: cell 0 names `['C3']`, not `whole`; cell 4 names `['E3','G3']`; cell 6 `rest`. Arp 1/16 short: every cell `start`. Ballad: cell 6 is `start` (upper) though the bass is held.
- `notes.test.ts`: the C–F–G sequence gives `[['C3','E3','G3'],['C3','F3','A3'],['B2','D3','G3']]` for `chords`; boom-chick gives the same notes as block.
- `spans.test.ts`, on a hand-built sequence of arp events only, 0.25 long at steps 0, 1, 2, …: `soundingAt` at 0.5 is empty, at 0.1 holds one note. `pitchSpan` of C–F–G is `{59, 69}`; `keyboardSpan({59, 69})` is `{48, 71}`; `keyboardSpan({60, 64})` is `{60, 83}`; `keyboardSpan(null)` is `{60, 83}`.

- [x] **Step 2: Run to verify they fail**

Run: `npx vitest run src/core src/playback`. Expected: FAIL.

- [x] **Step 3: Implement**, and update the callers so the page plays exactly what it plays now: until Task 10, the conductor computes `voiceProgression(studio.chords, { style: 'close', voiceLeading: false, range: rig.sound.range })`, arranges with `pattern: 'block'` and `arp: null`, and previews the last of those voicings. The fake engine's fixtures (`loopIn`, `tap`, `pitchesOf`) voice with `voiceLeading: false` too, so the existing player and UI pins hold unchanged.

- [x] **Step 4: Verify and commit**

Run: `npm run check && npm run test:e2e`. Commit: `Arrange two parts and read out what they play`.

---

### Task 6: The player reports its position and changes one sound at a time

**Files:**
- Modify: `src/playback/player/{player,schedule,ledger,engine,index}.ts` and `ledger.test.ts`; `src/playback/fake-engine/{fake-engine,fixtures,doubles,index}.ts` and `fake-engine.test.ts` (`rig({ sounds?, loaded? })`, so the existing `rig({ loaded: false })` calls stay valid; a second test sound, `TEST_SOUND_2`; a helper for a loop with an arpeggio); `src/playback/synth-sounds/engine.ts` (the new `releaseAll` argument)
- Create: `src/playback/player/player-parts.test.ts`

**Interfaces:**
- Consumes: `Position`, `position` (`$core/time`), the new `NoteEvent`.
- Produces:
  - `$playback/player`: `currentPosition(): Position | null`: the loop position in steps, with its fraction (`currentStep()` is its floor); `null` when stopped or before the first step.
  - `SoundEngine.releaseAll(time: Seconds, sound?: SoundId): void`: with a sound, only that sound's notes are released. Without one, the behaviour of ADR 0022 is unchanged (ADR 0024). `NoteLedger.releaseAll` takes the same optional sound; the fake and synth engines pass it on.
  - The bar comparison in `setSequence` keys on sound, pitch, velocity and what is left, as before, but compares each sound on its own: the sounds whose covering events changed are released now (`releaseAll(now, sound)`) and rejoined at the next step; a sound whose events didn't change keeps sounding. `joinBar` takes the set of changed sounds and joins only their events; `run.joined` keeps every sound's joined notes, so a second `setSequence` within the same step still restores the unchanged ones. `part` and `name` don't make two bars differ.

- [x] **Step 1: Write the failing tests**

`ledger.test.ts` and `fake-engine.test.ts`: `releaseAll(t, sound)` releases and ends only that sound's notes; without a sound, all of them, as before.

`player-parts.test.ts`, 96 BPM (0.15625 s a step), `play` at `t = 10` (step 0 at 10.05). The chord part uses `TEST_SOUND`, the arpeggio `TEST_SOUND_2`, unless stated.
- A loop with an arp at 1/16 short: the fake engine receives each arp note with duration 0.0390625 s, 16 per bar, at step times.
- `currentPosition()` at 10.05 + 2.5 steps is close to 2.5 (`toBeCloseTo`); `currentStep()` is 2.
- Arp at 1/16 short; `setSequence` at 10.05 + 3.1 steps to the same loop with the arpeggiator off: the chord keeps sounding (not released, not handed over again), arp notes from step 4 on are cancelled, none doubles.
- The same with the arpeggiator changed to Down: the chord keeps sounding, the new arp notes start at step 4.
- Swapping the chord part's sound at step 3: the old sound's notes are released at the time of the change, the new sound's join at step 4 for the rest of the bar, and the arp's notes are untouched.
- One sound for both parts, an open C (`[60,67,76]`) and an arp Up at 1/8: the arrangement already ends the chord's 76 at step 2, and the fake engine plays exactly the sequence's notes; with a voicing `[69,72,77]` and an arp whose first note is 77, the fake engine plays 77 once at step 0, as the sequence says. With one sound, changing the arpeggio releases the chord too, which rejoins at the next step.
- `setTempo` while a hand-built event of length 1.5 from step 2 covers step 3: it joins at step 3 with a remainder of 0.5 steps at the new tempo.

- [x] **Step 2: Run to verify they fail**

Run: `npx vitest run src/playback`. Expected: FAIL.

- [x] **Step 3: Implement.** `stepAt` keeps its integer meaning; the position is computed from the timeline without rounding.

- [x] **Step 4: Verify and commit**

Run: `npm run check`. Commit: `Report the position and change one sound at a time`.

---

### Task 7: A soft pad and a pluck, listed without Tone.js

**Files:**
- Create: `src/playback/synth-catalogue/{index,catalogue}.ts` and `catalogue.test.ts`
- Modify: `src/playback/synth-sounds/{engine,voices,index}.ts`; every importer of the old catalogue (`src/main.ts` if it names a sound, tests that import `ELECTRIC_PIANO` or `SYNTH_SOUNDS`); delete `src/playback/synth-sounds/catalogue.ts` and `catalogue.test.ts` (moved, with their range check); `vitest.config.ts` only if a new engine file needs an exclusion (by exact path, with its reason)

**Interfaces:**
- Consumes: `SoundInfo`, `soundId` (`$core/sound`); `SoundCatalogue` (`$core/arrangement`); `midi` (`$core/theory`).
- Produces:
  - `$playback/synth-catalogue`: `ELECTRIC_PIANO`, `SOFT_PAD`, `PLUCK` (`SoundId`s `electric-piano`, `soft-pad`, `pluck`), `SYNTH_SOUNDS` in that order with names `Electric piano`, `Soft pad`, `Pluck` and ranges 36–96, 36–84, 48–96, and `SYNTH_CATALOGUE: SoundCatalogue` with defaults `chords: ELECTRIC_PIANO`, `arp: PLUCK` and `fallback: ELECTRIC_PIANO` (the engine's `defaultSound`). It imports nothing from Tone.js.
  - `$playback/synth-sounds`: the engine's `sounds()` returns `SYNTH_CATALOGUE.sounds` and its `defaultSound` is `SYNTH_CATALOGUE.fallback` (the electric piano), so the two can't disagree; `play` builds the voice for `note.sound` from a table of voice factories (electric piano as now; soft pad: a slow attack and a release of about 1.5 s; pluck: a fast attack, short decay, no sustain). Every voice shares `velocityToGain` and `frequencyOf`. Each factory has its own release time, and the engine disposes a voice once *that* voice's release has died away (not the electric piano's 1.2 s for all); `Active.voice` is typed as Tone's common monophonic base, which `Synth` and `FMSynth` share.

- [x] **Step 1: Write the failing tests**

`catalogue.test.ts`: the three ids, names and ranges; every sound has `'sustain'`, no pedal, 0 bytes and no credit; the part defaults and `fallback` are in the list; the module's source imports no `tone` path (read the file and check its imports, as `tests/config` tests do). The range check moves here and grows: for each of the three sounds, every palette chord of every key, scale and kind, voiced with `voiceProgression` in each style with and without voice leading, and `arpTones` over 3 octaves, fits the sound's range.

- [x] **Step 2: Run to verify they fail**

Run: `npx vitest run src/playback`. Expected: FAIL.

- [x] **Step 3: Implement.** Keep each synth's settings in `voices.ts` (the engine file is excluded from coverage by exact path, as now). Listen to each in `npm run dev` on a laptop: mellow and clean (design 5.8), the pluck clearly apart from the electric piano. Run `npm run build` and confirm Tone.js is still in its own chunk, loaded on the first tap.

- [x] **Step 4: Verify and commit**

Run: `npm run check && npm run test:e2e`. Commit: `Add a soft pad and a pluck`.

---

### Task 8: Part settings in state

**Files:**
- Create: `src/state/parts/{index,parts}.ts` and `parts.test.ts`
- Modify: `src/state/session/{session,index}.ts` and `session.test.ts`; `src/state/saved/parse.ts` (`SavedState` gains `parts`, `DEFAULT_STATE` gains `parts: DEFAULT_PARTS`, and `parseState` returns `DEFAULT_PARTS` until Task 9) and the `SavedState` literals in `parse.test.ts` and `session.test.ts`

**Interfaces:**
- Consumes: `VoicingStyle` (`$core/voicing`), `PatternId`, `DEFAULT_PATTERN` (`$core/rhythm`), `ArpSettings`, `DEFAULT_ARP` (`$core/arpeggio`), `SoundId` (`$core/sound`).
- Produces:
  - `$state/parts`:
    - `interface ChordPartSettings { readonly voicing: VoicingStyle; readonly voiceLeading: boolean; readonly pattern: PatternId; readonly sound: SoundId | null }`; `null` means the catalogue's default for the part.
    - `interface ArpPartSettings extends ArpSettings { readonly on: boolean; readonly sound: SoundId | null }`.
    - `interface Parts { readonly chords: ChordPartSettings; readonly arp: ArpPartSettings }`; `DEFAULT_PARTS` (close, voice leading, block, `null`; off, `DEFAULT_ARP`, `null`).
  - `$state/saved`: `SavedState` gains `parts: Parts` (Task 9 parses and saves it).
  - `$state/session`: transitions `setChordPart(s, change: Partial<ChordPartSettings>)` and `setArp(s, change: Partial<ArpPartSettings>)`, each returning the same session when nothing changes.

- [x] **Step 1: Write the failing tests**

- `parts.test.ts`: `DEFAULT_PARTS` as above.
- `session.test.ts`: `setChordPart(s, { voicing: 'open' })` changes only that field; `setChordPart(s, { voicing: 'close' })` on the default returns `s`; `setArp(s, { on: true, rate: '1/16' })` changes both; neither touches the progression or `selected`.

- [x] **Step 2: Run to verify they fail**

Run: `npx vitest run src/state`. Expected: FAIL.

- [x] **Step 3: Implement.**

- [x] **Step 4: Verify and commit**

Run: `npm run check`. Commit: `Keep the part settings in state`.

---

### Task 9: Save the part settings

**Files:**
- Modify: `src/state/saved/{parse,store,index}.ts` and `{parse,store}.test.ts` (`saveState` writes `parts: state.parts` beside the settings and progression)
- Create: `src/state/saved/parse-parts.ts` and `parse-parts.test.ts` (keeps `parse.ts` small)

**Interfaces:**
- Consumes: `VOICING_STYLES`, `PATTERN_IDS`, `ARP_MODES`, `ARP_RATES`, `ARP_OCTAVES`, `ARP_GATES`, `soundId`; `DEFAULT_PARTS`.
- Produces: `parseState` reads `parts` field by field; the stored JSON gains `"parts": { "chords": { "voicing": "close", "voiceLeading": true, "pattern": "block", "sound": null }, "arp": { "on": false, "mode": "up", "rate": "1/8", "octaves": 1, "gate": "normal", "sound": null } }`. `SAVE_VERSION` stays 1.

- [x] **Step 1: Write the failing tests**

- A full record with parts round-trips through `saveState` and `loadState`.
- A package 3 record (no `parts`) keeps its settings and progression and gets `DEFAULT_PARTS`.
- Field by field: voicing `'wide'`, voiceLeading `'yes'`, pattern `'samba'`, on `1`, mode `'chaos'`, rate `'1/32'`, octaves 4 and 1.5, gate `'staccato'` each fall back to their default while the other fields are kept; `parts: []`, `parts.chords: null` give the defaults for that part.
- Sound: `'pluck'` is kept as a `SoundId`; `null` stays `null`; `'Pluck!'`, `42` and `''` become `null` (state can't know the catalogue, so an id of the right shape is kept and the page checks it).

- [x] **Step 2: Run to verify they fail**

Run: `npx vitest run src/state/saved`. Expected: FAIL.

- [x] **Step 3: Implement.**

- [x] **Step 4: Verify and commit**

Run: `npm run check`. Commit: `Save the part settings`.

---

### Task 10: The chord part and arpeggiator controls

**Files:**
- Create: `src/ui/{ChordPartControls,ArpControls,Theme,Settings}.svelte` and `{ChordPartControls,ArpControls}.test.ts`, `src/ui/part-copy.ts` (labels and hints), `src/ui/App-parts.test.ts`
- Modify: `src/ui/studio.svelte.ts` and `studio.test.ts`; `src/ui/conductor.svelte.ts` and `conductor.test.ts`; `src/ui/audio-link.svelte.ts` and `audio-link.test.ts` (the rig carries the engine, not one sound); `src/ui/Transport.svelte` (sticky); `src/ui/App.svelte`; `src/ui/app-fixtures.ts` (`rigOf`, a test catalogue, a `renderApp` helper that passes it, `ledPitches`; `chordPitches` stays for pins on the loop's first chord); every `render(App, …)` in `App.test.ts`, `App-colours.test.ts`, `App-edit.test.ts`, `App-follow.test.ts` and `App-saved.test.ts`, which move to `renderApp`; `src/main.ts`

**Interfaces:**
- Consumes: Tasks 1–9.
- Produces:
  - `App.svelte` props gain `catalogue: SoundCatalogue`; `main.ts` passes `SYNTH_CATALOGUE`. `AudioRig` stays plain data and becomes `{ player, engine, … }`; `buildRig` no longer loads a sound.
  - `Studio(initial, save, catalogue)`: derived `parts`, `chordSound` and `arpSound` (from `chooseSound`), `soundNotices: readonly string[]` (one per part whose saved sound was replaced), `voicings` (from `voiceProgression(chords, { style: parts.chords.voicing, voiceLeading: parts.chords.voiceLeading, range: chordSound.range })`, computed once) and `sequence` (from `arrangeProgression({ chords, voicings, meter, chordPart: { sound: chordSound, pattern }, arp })`, with `arp` null while off); methods `setChordPart(change)` and `setArp(change)`.
  - `Conductor`: `toggle`, `tap` and `partsChanged` first `await engine.load(...)` for `chordSound` and, while the arpeggiator is on, `arpSound` (the synth engine resolves at once), then hand the player `studio.sequence`; a load that rejects leaves the player untouched and `playing` false. `partsChanged()` swaps the loop (same length, so the playhead keeps its place); `tap` previews `studio.voicings.at(-1)` in the chord part's sound; `poll` also sets `position: Position | null` from `currentPosition()`.
  - Test catalogue (`app-fixtures.ts`): `TEST_CATALOGUE` with `TEST_SOUND` as the chord default and fallback and `TEST_SOUND_2` as the arpeggiator's, both in the fake engine (`rig({ sounds: [TEST_SOUND, TEST_SOUND_2] })`). A helper `ledPitches(chords: readonly Chord[], index: number): Midi[]` gives the voice-led pitches of one chord, and the pins of `conductor.test.ts`, `App-edit.test.ts`, `App-follow.test.ts` and `App.test.ts` that follow the loop past its first chord move to it (among them `conductor.test.ts`'s preview of the second chord); pins on the first chord keep `chordPitches`. From this task the chord part is voice-led by default, so the UI tests' expected pitches follow it (C–G–Am: C `[60,64,67]`, G `[59,62,67]`, Am `[60,64,69]`); `App.test`'s "Play stays on Play when the sound is not loaded" becomes "Play stays on Play when loading the sound fails", with a fake `load` that rejects.
  - `Theme.svelte` takes `App.svelte`'s `:global` custom properties and base styles; `Settings.svelte` lays out the key, meter and tempo controls; `App.svelte` composes and wires.

Copy, exactly (in `part-copy.ts`):
- Each section's `<summary>` is at least `--touch-target` tall.
- **Chord part** section: `<details>` with summary `Chord part: ${voicing}, ${pattern}, ${sound}` and `, voice leading` when on (`Chord part: Close, Block, Electric piano, voice leading`).
  - `Voicing` group, toggle buttons `Close`, `Open`, `Spread` (`aria-pressed`); hint `Close keeps the notes within an octave; open spreads them wider; spread puts the root low on its own, like a pianist's left hand.`
  - Switch `Voice leading` (a button with `aria-pressed`); hint `Voice leading: each chord takes the shape nearest the one before, so the notes move as little as possible.`
  - `Rhythm` select with the six names; hint for the chosen one: Block `The whole chord, held for the bar.`; Pulse `The chord on every eighth note, stronger on the beat.`; Offbeat stabs `Short chords between the beats.`; Boom-chick `The low note on the beat, the rest of the chord after it.`; Broken chord `The chord's notes one at a time, from the bottom.`; Ballad `A low note held under soft repeated chords.`
  - `Sound` select with the catalogue's names.
- **Arpeggiator** section: `<details>` with summary `Arpeggiator: off` or `Arpeggiator: ${mode}, ${rate}, ${octaves}, ${gate}, ${sound}` with the octaves as `1 octave`, `2 octaves` or `3 octaves` (`Arpeggiator: Up, 1/8, 1 octave, Normal, Pluck`).
  - Switch `Arpeggiator` (`aria-pressed`); hint `An arpeggiator plays the chord's notes one after another.`
  - `Mode` select: `Up`, `Down`, `Up and down`, `Random`, `Alberti`, `Pedal`, `Skip`; hint for Random `The chord's notes in a shuffled order that repeats every loop.`, Alberti `Low, high, middle, high: a classic piano accompaniment.`, Pedal `The root between each of the other notes.`, Skip `Every other note, stepping up.`; none for the rest.
  - `Rate` toggle buttons `1/4`, `1/8`, `1/16`; hint `Rate: how often a new note starts. 1/16 is the fastest.`
  - `Octaves` toggle buttons `1`, `2`, `3`.
  - `Gate` toggle buttons `Short`, `Normal`, `Long`; hint `Gate: how long each note is held before the next one.`
  - `Sound` select.
  - The controls under the switch are disabled while it is off.
- **Missing sound:** `Your saved sound isn't available, so the ${part} uses ${name}.` (`chord part` or `arpeggiator`), one line per part, in its own `<p class="notice">` below the status line (never inside the `role="status"` paragraph), until the user changes any setting of that part, which saves the replacement sound in its place.
- Transport: `position: sticky; bottom: 0` with the surface colour behind it.

- [x] **Step 1: Write the failing tests**

- `ChordPartControls.test.ts` and `ArpControls.test.ts`: each control shows the given value (`aria-pressed`, the select's value), calls back with the change, shows the copy above, and the summary line follows the settings; the arpeggiator's controls are disabled while it is off.
- `studio.test.ts`: `sequence` changes when a part setting changes and saves it; an unknown saved sound gives the default and the notice, two unknown sounds give two notices, and changing any setting of a part (voicing, rhythm or sound) clears that part's and saves the replacement sound; `voicings` and the sequence's chord-part pitches agree.
- `conductor.test.ts`, with the fakes: `partsChanged` while playing swaps the loop at the same position; a new sound is loaded before the swap; a `load` that rejects leaves the player stopped; `tap` previews the voice-led voicing (after C, tapping F previews `[60,65,69]`).
- `App-parts.test.ts`: turning the arpeggiator on while C–G plays hands arp notes to the fake engine from the next step, in `TEST_SOUND_2`, the arpeggiator's default; choosing `Spread` adds the bass note to what the engine receives; reloading with the same store keeps the parts; with a saved sound `'harpsichord'` the notice shows and the chord part plays `TEST_SOUND`.

- [x] **Step 2: Run to verify they fail**

Run: `npx vitest run --project component`. Expected: FAIL.

- [x] **Step 3: Implement.** Keep every file within 250 lines.

- [x] **Step 4: Verify and commit**

Run: `npm run check && npm run test:e2e`. `src/ui` meets 80% lines and 70% branches; the earlier flows still pass. Commit: `Add the chord part and arpeggiator controls`.

---

### Task 11: Step grids, note list, piano roll and keyboard

**Files:**
- Create: `src/ui/{StepGrid,NoteList,PianoRoll,Keyboard,WhatPlays}.svelte` and `{StepGrid,NoteList,PianoRoll,Keyboard}.test.ts`, `src/ui/App-views.test.ts`
- Modify: `src/ui/App.svelte`, `src/ui/Theme.svelte` (part colours, step and key sizes)

**Interfaces:**
- Consumes: `gridCells`, `barNotes`, `soundingAt`, `pitchSpan`, `keyboardSpan` (`$core/readout`); `displayName` (`$core/theory`); `studio.sequence`, `studio.chords`, `studio.selected`, `conductor.position`, `conductor.currentBar`.
- Produces: `WhatPlays.svelte` takes the sequence, chords, meter, the shown bar and the position, and holds the four views. Each view is display only.

Copy and markup, exactly:
- With an empty progression, `WhatPlays` shows only the hint `Add chords to see the steps, notes, piano roll and keyboard.`
- **Steps** heading `Steps`; one grid per part, captioned (1-based) `Chord part, bar ${n} of ${count}` and `Arpeggiator, bar ${n} of ${count}` (the arpeggiator's grid only while it is on); hint `One square per sixteenth note, as on a step sequencer. The outlined square is playing now.` Squares and keys are plain elements, never buttons. Each square has `data-kind` (`start`, `held`, `rest`), `data-accent` and, for the step at the playhead, `aria-current="step"`; a start shows the chord's name when `whole`, else its notes through `displayName` (`E♭3 G3`). The grid is a list (`role="list"`) of beats, each a row of squares; a container query gives one beat per row below `30rem`.
- **Notes** heading `Notes`; hint `Middle C is C3, as in Ableton Live.`; one line per chord, `${label}: ${notes}` (`C · I: C3 E3 G3`), the line of the chord playing marked `aria-current`.
- **Piano roll** heading `Piano roll`; an SVG with `role="img"` and the label `Piano roll: ${bars} bars, notes from ${lowest} to ${highest}`, the two notes as their events' `PitchName`s through `displayName` (`Piano roll: 3 bars, notes from B2 to A3`); one `rect` per event with `data-part`, x and width from step and length over the loop length, y from the pitch; bar lines; a playhead line while playing; the part colours with a small legend `Chord part` and `Arpeggiator`.
- **Keyboard** heading `Keyboard`; keys as elements with `data-pitch`, `data-lit` (`chords`, `arp`, or both as `chords arp`) and `data-outline`; C keys labelled `C2`, `C3`, …; `aria-label` on the group `Keyboard, ${lit} notes sounding` while playing.
- Colours: `--chord-part: var(--accent)` and `--arp-part: #f0a8e0`, both above 4.5 to 1 against `--surface`; `--min-key-width: 14px`.

Behaviour:
- The shown bar: `conductor.currentBar` while playing, else `studio.selected`, else 0.
- The views read only `studio.sequence` and the position; the keyboard lights `soundingAt(sequence, position)`; when stopped it outlines `barNotes(sequence, 'chords', meter)[shownBar]`.
- Redraw cost: the roll's rectangles and the keyboard's keys are keyed and derived from the sequence; only the playhead, the lit keys and the current square change per frame.

- [x] **Step 1: Write the failing tests**

- `StepGrid.test.ts`: block in 4/4 shows 16 squares in 4 beats, square 0 `start` labelled `C`, squares 1–15 `held`; boom-chick shows `C3` then `E3 G3`; in 6/8, 2 beats of 6; the square at the position has `aria-current`.
- `NoteList.test.ts`: C–F–G voice-led reads `C · I: C3 E3 G3`, `F · IV: C3 F3 A3`, `G · V: B2 D3 G3`; B♭ major's I alone reads `B♭ · I: B♭3 D4 F4`.
- `PianoRoll.test.ts`: one rect per event; an arp rect is narrower than a chord rect; the label names the span; the playhead's x at position 8 in a 32-step loop is a quarter of the width.
- `Keyboard.test.ts`: the span C2–B4 has 36 keys; at a position with C3 E3 G3 (chords) and C4 (arp) sounding, those four keys are lit with their parts; stopped, the outline shows the shown bar's notes and nothing is lit.
- `App-views.test.ts`, with the fakes: for C–F–G with spread, boom-chick and the arpeggiator at 1/8 over 2 octaves, the set of (pitch, step) pairs in the piano roll equals the fake engine's notes over one loop; the note list equals the chord part's pitches; selecting the second chip (`selected` 1) while stopped captions the grid `Chord part, bar 2 of 3`; an empty progression shows only the hint; with the arpeggiator set to the chord part's sound, the piano roll's (pitch, step, length) triples still equal the fake engine's notes over one loop (the damper rule shortens the same notes in both).

- [x] **Step 2: Run to verify they fail**

Run: `npx vitest run --project component`. Expected: FAIL.

- [x] **Step 3: Implement.**

- [x] **Step 4: Verify and commit**

Run: `npm run check && npm run test:e2e`. Commit: `Show the steps, notes, piano roll and keyboard`.

---

### Task 12: Browser flows, then the PR

**Files:**
- Create: `tests/e2e/parts-and-visuals.test.ts`
- Modify: `tests/e2e/helpers.ts` (shared helpers, if any), `tests/e2e/theory-and-keys.test.ts` (its narrow-phone test adds the new sections), `README.md`

- [x] **Step 1: Write the failing browser tests**

Every test asserts no console or page errors; the tests that tap a chord or Play also assert `Sound on.` and one `AudioContext`.
- **Voicing:** add `C · I` and `F · IV`; the note list reads `C3 E3 G3` and `C3 F3 A3`; open `Chord part`, press `Spread`: the first line reads `C2 C3 E3 G3`; switch off `Voice leading`: the second reads `F2 F3 A3 C4`.
- **Pattern and grid:** add `C · I`, open `Chord part`, choose `Boom-chick`: the chord grid's first square reads `C3`, its fifth (step 4) `E3 G3`. Choose `3/4`: the grid has 12 squares and the pattern is still `Boom-chick`.
- **Arpeggiator:** open `Arpeggiator`, switch it on, choose `1/16`: an arpeggiator grid appears with 16 starts; press Play: with Playwright's retrying assertions (`expect(...).toBeVisible`, `toHaveAttribute`, within 2 s), a square has `aria-current`, the keyboard has a lit `arp` key and a lit `chords` key, and the piano roll has a playhead.
- **Sound:** choose `Soft pad` for the chord part while playing: no errors, still `Sound on.`
- **Saved:** set spread, boom-chick, arpeggiator on with `Pedal` and 2 octaves, pad for the chords; reload: all kept. With `localStorage['astrochord']` holding a version 1 record with `"parts": { "chords": { "sound": "harpsichord" } }`, the page opens with the notice and `Electric piano` chosen for the chord part.
- **Narrow phone:** at 320 × 640, with eight seventh chords, spread, the arpeggiator on at 3 octaves and both sections open: no horizontal overflow of the page; every button, select, range input and `summary` at least 44 px tall and every button 44 px wide; the transport stays on screen after scrolling to the keyboard.

- [x] **Step 2: Run to verify they fail, then fix until they pass**

Run: `npm run test:e2e`. Expected first: FAIL only where earlier tasks left gaps; then fix the code, not the assertions. Then `npm run check && npm run test:e2e`: all pass in all six projects.

- [x] **Step 3: Update `README.md`** (what can be tried now: voicings and voice leading, rhythm patterns, the arpeggiator, three sounds, and the step grids, note list, piano roll and keyboard) and commit: `Test the parts and visuals in browsers`.

- [ ] **Step 4: Branch review** (controller)

Get a fresh reviewer (ADR 0014) to check the whole branch against this plan, the spec, ADRs 0006, 0011, 0012, 0022, 0023 and 0024 and the Review Focus, looking especially for pieces missing between tasks. Fix every finding (ADR 0017), and have the fixes re-reviewed. Tick this plan's remaining boxes in the last commit.

- [ ] **Step 5: Push and open the PR** (controller)

Run `git push -u origin v1-parts-and-visuals`, and confirm that both CI jobs pass. Open the PR to `main` with the merge method **merge commit**. Its description asks the owner to try on an iPhone: each voicing and pattern while the loop plays; the arpeggiator at 1/16 over 3 octaves with a spread voicing and *Pulse* (listening for gaps); the three sounds; reading a bar from the step grid into a step sequencer; and the page at 320 px.
