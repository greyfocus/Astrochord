# Package 2: Walking Skeleton Implementation Plan

> **For agentic workers:** Follow the phases in `AGENTS.md` (ADR 0014). With Claude Code, use superpowers:subagent-driven-development (or superpowers:executing-plans) to carry out this plan task by task. Steps use checkbox (`- [ ]`) syntax. Each task's commit ticks that task's boxes.

**Goal:** Tap a chord and hear it on an iPhone. The page shows the seven triads of C major; tapping one plays it and adds it to a progression of up to eight chords, which loops with play and stop, played as close-voiced block chords on a synthesised electric piano, audible with the silent switch on. The slice passes through every layer: `core → state`, `core → playback`, and `ui` on top.

**Architecture:** `core` gains six small pure modules: theory (a wrapper around Tonal), time, sound, voicing, rhythm and arrangement. Arrangement turns chords into the one list of note events that both the screen and the audio use (ADR 0006.7). `state` holds the progression as pure functions over scale degrees. `playback/player` is a lookahead scheduler that hands one note at a time to a `SoundEngine` (ADR 0021, 0022). The interface is tested against `playback/fake-engine` and implemented with Tone.js in `playback/synth-sounds`. `src/main.ts` wires it all together on the first tap. It creates the one `AudioContext`, sets up the iOS audio session, and loads the Tone.js engine lazily, so the first page load stays small.

**Tech Stack:** As in package 1 (Node 24, TypeScript 6.0, Svelte 5, Vite 8, Vitest 5, Playwright 1.66), plus Tonal (`@tonaljs/*`) and Tone.js 15.

**Spec:** `docs/specs/2026-12-13-v1-work-packages.md` (section 2, row 2), within `docs/specs/2026-12-13-astrochord-v1-design.md` (sections 5.2, 5.3, 5.4, 5.8 and 6). Decisions: ADRs 0005, 0006, 0007, 0011, 0012, 0013, 0018, 0021, 0022.

**Branch:** `v1-walking-skeleton`, created from `main` once this plan's PR has merged.

## Preconditions

- ADR 0022's status reads *Accepted* on `main` (PR #8 merged).
- The owner has approved this plan. That approval also counts as the ADR 0013 approval of the four packages listed under Global Constraints.

## Readings of the spec

The work-packages row is one line, so these choices are recorded here for the owner to confirm:

- **"Major keys only"** means `core/theory` handles every major key, with correct spelling (tested on C, B♭ and F♯). The page shows only **C major**. The key picker comes with package 3, where the work-packages spec puts "all 12 keys". That way, package 2 needs no flat or sharp signs in display text.
- **Tempo and metre are fixed** at 96 BPM (the design's default) and 4/4, with 16 steps per bar. Tempo and time-signature controls are in package 3.
- **Progression editing:** append (tapping the palette), remove one chord, and clear. Reordering (design 5.3) is in no package's row. This plan leaves it out, and the PR asks the owner where it belongs.
- **Block pattern:** one held chord per bar, struck on step 1 and held for all 16 steps, at velocity 0.8.
- **Tapping a chord plays it** for half a bar (8 steps), whether or not the loop is playing (design 5.2).
- **Waking audio up:** iOS suspends the context on screen lock, app switch or a call. Every tap on a chord or on Play resumes it again if it isn't running, so the app never goes silent until a reload.
- **Only the electric piano.** The pad and pluck arrive with the parts in package 4. There is no saved state either (package 3), so ADR 0022's fallback for a saved sound id the engine lacks is not needed yet.
- **Silent switch:** set `navigator.audioSession.type = 'playback'` where the browser has it (Safari 17 and later, iOS 17 and later), before creating the context, as WebKit advises. Older iOS versions play only with the switch off. The silent-`<audio>`-loop trick is left out: it costs a media element and a generated file for iOS 16 and older, which few devices still run.

## Global Constraints

- Everything in package 1's Global Constraints still holds: strict TypeScript, no `any`, runes only, the layers and their allowed imports, flat modules with an `index.ts` entry and `$layer/<module>` imports, pure `core`, the coverage thresholds per file, browser tests in all six projects, and the commit rules of ADR 0009, 0010 and 0016.
- New dependencies, exact versions, all MIT (the whole tree is MIT, apart from Tone.js's `tslib`, which is 0BSD):
  - Runtime: `@tonaljs/key@4.14.1`, `@tonaljs/chord@6.8.1`, `@tonaljs/note@4.14.1` (Tonal, ADR 0005; the scoped packages bring 16 small `@tonaljs/*` packages instead of the 26 in the `tonal` bundle), and `tone@15.1.22` (Tone.js, ADR 0005; `latest`, not the `next` prerelease).
  - Each is added to `dependencies.approved.json` with a reason citing `(ADR 0005`. Add no others.
- Tonal is imported only in `src/core/theory`; Tone.js only in `src/playback/synth-sounds` (ADR 0005, 0021; already enforced by lint, which lets only `src/main.ts` and `ui` import an engine). In this package only `src/main.ts` imports it.
- **Tone.js only through deep imports** (`tone/build/esm/...`), never the bare `tone` entry: that entry runs `getContext()` as it loads, which creates a second `AudioContext` and breaks ADR 0022. Task 6 has the paths and a lint rule, and an e2e test counts contexts.
- **One `AudioContext`, created only in `src/main.ts`** (ADR 0022). Task 4 adds the lint rule for it.
- Middle C is C3, MIDI 60 (ADR 0011). Standard terms with a one-line hint (ADR 0012): the palette shows Roman numerals with the hint written out under Task 7.
- Timing constants (ADR 0022: "on the order of 100 ms"): lookahead `0.1` s, ticker interval `25` ms, start delay `0.05` s (from the tap to the first note).
- Tempo `96` BPM; `16` steps per bar, `4` steps per beat; at most `8` chords; electric-piano range MIDI `36`–`96` (C1–C6), chosen by ear and adjustable in Task 6.

## Review Focus

1. **The first tap on an iPhone.** iOS only starts audio inside the gesture. `new AudioContext()`, setting the audio session and `resume()` must all run synchronously in the tap handler, before any `await` (including the dynamic import of Tone.js). Tested in Task 6 (`resumeAudio` calls `resume` before it returns) and Task 7 (`AudioLink.get` calls `connect` synchronously). The e2e test in Task 8 checks for "Sound on." in WebKit.
2. **Audio that won't start, or stops** (no `AudioContext`, a rejected `resume`, a failed chunk import, a context iOS suspended). The page says so, and the progression still works, with no uncaught rejection; a suspended context wakes on the next tap. Task 7 tests this with a failing `connect` and with `wake`.
3. **Editing the progression while it plays:** adding, removing the chord that is sounding, shrinking the progression below the playhead, or clearing it. Nothing doubles or sticks, the playhead stays valid, and what sounds matches the highlighted chord (ADR 0006.7): when an edit changes the bar under the playhead, the old chord is released and the new one joins at the next step. Clearing stops playback. Task 5 tests this.
4. **The same pitch twice:** the same chord in two bars in a row, or a tap on a chord that the loop is playing. The earlier note releases when the later one starts, in both orders of scheduling. Tasks 4 and 5 test this.
5. **Play and stop pressed quickly, or twice:** one ticker only, no doubled notes, and a stop that silences everything already handed to the engine. Task 5 tests this.

---

## File structure

| Path | Responsibility |
|------|----------------|
| `tsconfig.core.json` | Type-checks `src/core` without DOM types, so browser APIs there fail to compile |
| `src/core/theory/` | Wraps Tonal: `NoteName`, `PitchClass`, `Midi`, `MidiRange`, `Degree`, `RomanNumeral`, `ChordSymbol`, `Triad`, `majorTriads` |
| `src/core/time/` | `Step`, `StepCount`, `Bpm`, `Seconds`, bar constants, `secondsPerStep` |
| `src/core/sound/` | `SoundId`, `Velocity`, `Articulation`, `SoundInfo`, `Credit` (ADR 0022) |
| `src/core/voicing/` | `closeVoicing`, kept within a sound's range |
| `src/core/rhythm/` | `Hit`, `Pattern`, `BLOCK_PATTERN` |
| `src/core/arrangement/` | `NoteEvent`, `Sequence`, `arrangeProgression`, `arrangePreview` |
| `src/state/progression/` | `Progression`, `MAX_CHORDS`, `addChord`, `removeChord`, `isFull` |
| `src/playback/player/` | `SoundEngine` and its types, `NoteLedger`, `Player`, `createIntervalTicker` |
| `src/playback/fake-engine/` | `FakeSoundEngine`, the test double of ADR 0021, plus `ManualClock`, `ManualTicker` and `TEST_SOUND`, for player and component tests |
| `src/playback/audio-session/` | `setPlaybackSession`, `resumeAudio`, `wakeAudio`: the iOS audio session, and resuming in the gesture |
| `src/playback/synth-sounds/` | Tone.js engine: catalogue (tested), engine and voices (excluded from coverage) |
| `src/ui/` | `App.svelte`, `ChordPalette.svelte`, `ProgressionStrip.svelte`, `Transport.svelte`, `audio-link.svelte.ts` and their tests |
| `src/main.ts` | Wiring: mounts `App` with a `connectAudio` that builds the context, engine and player |
| `tests/e2e/walking-skeleton.test.ts` | User flows in all six projects |

Keep the `.gitkeep` files: `tests/config/source-files.test.ts` asserts that `src/core/.gitkeep` exists.

---

### Task 1: Music theory in core, with Tonal behind it

**Files:**
- Create: `src/core/theory/{index,types,notes,triads}.ts`, `src/core/theory/{notes,triads}.test.ts`, `tsconfig.core.json`
- Modify: `package.json`, `package-lock.json`, `dependencies.approved.json`, `AGENTS.md`

**Interfaces:**
- Produces (from `$core/theory`):
  - Branded types, each with a checking constructor that throws `RangeError` on bad input:
    - `NoteName` and `noteName(text: string)`. A pitch class with no octave (`'C'`, `'Bb'`, `'F#'`, `'E#'`); rejects `'H'`, `'C4'` and `''`.
    - `PitchClass`: an integer 0–11. `pitchClass(note: NoteName): PitchClass`.
    - `Midi` and `midi(n: number)`: an integer 0–127.
    - `RomanNumeral`, `ChordSymbol`: brands over `string`, made only inside `theory`.
  - `type Degree = 1 | 2 | 3 | 4 | 5 | 6 | 7`; `type TriadQuality = 'major' | 'minor' | 'diminished'`.
  - `interface MidiRange { readonly low: Midi; readonly high: Midi }`.
  - `interface Triad { readonly degree: Degree; readonly roman: RomanNumeral; readonly symbol: ChordSymbol; readonly quality: TriadQuality; readonly notes: readonly [NoteName, NoteName, NoteName] }`. `notes[0]` is the root.
  - `majorTriads(tonic: NoteName): readonly Triad[]`: seven triads in degree order.

- [x] **Step 1: Branch, dependencies, core type-check**

Create `v1-walking-skeleton` from `main` once this plan's PR has merged, so the plan is on it. Run `npm install --save-exact @tonaljs/key@4.14.1 @tonaljs/chord@6.8.1 @tonaljs/note@4.14.1`. Add the three entries to `dependencies.approved.json`, e.g. `"@tonaljs/key": "Keys and their diatonic chords, wrapped in core/theory (ADR 0005)"`.

Add `tsconfig.core.json`, which package 1 deferred:
- the strict flags of `tsconfig.app.json`;
- `lib: ["ES2022"]`, `types: []`, `noEmit`;
- `paths` for `$core/*` only;
- `include: ["src/core/**/*.ts"]` and `exclude: ["src/core/**/*.test.ts"]`.

Append `&& tsc -p tsconfig.core.json` to the `typecheck` script. In `AGENTS.md`, delete the "Deferred:" paragraph and add to the Commands list that `typecheck` also checks `src/core` against `tsconfig.core.json`, with no DOM types.

- [x] **Step 2: Write the failing tests**

`notes.test.ts`:
- `noteName` accepts `'C'`, `'Bb'`, `'F#'`, `'E#'`, `'F##'` and throws `RangeError` for `'H'`, `'C4'`, `''`, and the non-canonical `'c'` and `'Fx'`: it accepts only text equal to Tonal's own name for it.
- `pitchClass`: `C`→0, `Bb`→10, `E#`→5, `Cb`→11.
- `midi(60)` returns 60; `midi(128)`, `midi(-1)` and `midi(60.5)` throw `RangeError`.

`triads.test.ts`:
- C major, symbols: `['C','Dm','Em','F','G','Am','Bdim']`.
- C major, romans: `['I','ii','iii','IV','V','vi','vii°']`.
- C major, qualities: `major, minor, minor, major, major, minor, diminished`.
- Degrees: `[1..7]`.
- B♭ major, symbols: `['Bb','Cm','Dm','Eb','F','Gm','Adim']`. Notes of the IV chord: `['Eb','G','Bb']`.
- F♯ major, vii°: symbol `'E#dim'`, notes `['E#','G#','B']`. This pins the spelling.

- [x] **Step 3: Run to verify they fail**

Run: `npx vitest run src/core/theory`
Expected: FAIL, modules not found.

- [x] **Step 4: Implement**

- `majorTriads` reads `Key.majorKey(tonic).triads` and `Chord.get(symbol)` (notes, quality).
- The Roman numeral comes from the degree and the quality: upper case for major, lower case for minor, lower case plus `°` for diminished.
- `pitchClass` uses `Note.chroma`. `noteName` uses `Note.get`: reject an empty result, one with an octave, or one whose `name` differs from the input.
- Tonal types stay inside the module. `index.ts` exports only the names above.

- [x] **Step 5: Verify and commit**

Run: `npm run check`. Expected: all gates pass. `src/core/theory` meets 95% lines and 90% branches.
Commit: `Add major-key triads to core, wrapping Tonal`.

---

### Task 2: Time, sound identity and close voicing

**Files:**
- Create: `src/core/time/{index,time}.ts` and `time.test.ts`; `src/core/sound/{index,sound}.ts` and `sound.test.ts`; `src/core/voicing/{index,close}.ts` and `close.test.ts`

**Interfaces:**
- Consumes: `Midi`, `midi`, `MidiRange`, `Triad`, `pitchClass` from `$core/theory`; `majorTriads`, `noteName` (in the tests).
- Produces:
  - `$core/time`:
    - Brands with constructors that throw `RangeError`: `Step` (an integer ≥ 0, `step(n)`), `StepCount` (an integer ≥ 0, `stepCount(n)`), `Bpm` (40–200, `bpm(n)`), `Seconds` (finite, ≥ 0, `seconds(n)`).
    - `STEPS_PER_BEAT = 4`, `STEPS_PER_BAR = 16` (as `StepCount`), `DEFAULT_TEMPO = bpm(96)`.
    - `secondsPerStep(tempo: Bpm): Seconds`.
  - `$core/sound`:
    - `SoundId` and `soundId(text)`, which matches `/^[a-z][a-z0-9-]*$/`.
    - `Velocity` and `velocity(n)`, 0 to 1.
    - `type Articulation = 'sustain'` (ADR 0022: a closed union).
    - `interface Credit { readonly author: string; readonly source: string; readonly licence: string }`.
    - `interface SoundInfo { readonly id: SoundId; readonly name: string; readonly range: MidiRange; readonly articulations: readonly Articulation[]; readonly hasPedal: boolean; readonly downloadBytes: number; readonly credit: Credit | null }`.
  - `$core/voicing`: `closeVoicing(triad: Triad, range: MidiRange): readonly Midi[]`.

- [ ] **Step 1: Write the failing tests**

- `time.test.ts`:
  - `secondsPerStep(bpm(96))` is `0.15625`, and `secondsPerStep(bpm(120))` is `0.125`.
  - `bpm(39)` and `bpm(201)` throw; `step(-1)` and `step(1.5)` throw; `seconds(NaN)` throws.
- `sound.test.ts`:
  - `soundId('electric-piano')` passes; `soundId('Electric Piano')` and `soundId('')` throw.
  - `velocity(1.1)` and `velocity(-0.1)` throw.
- `close.test.ts`, with a wide range `{36, 96}` and C-major triads:
  - C gives `[60,64,67]`, Am gives `[69,72,76]` and Bdim gives `[71,74,77]`.
  - Each case is close position: ascending, root first, span under 12.
  - With range `{36, 66}`, C gives `[48,52,55]`, an octave down (67 is above 66).
  - With range `{72, 100}`, C gives `[72,76,79]`.
  - With range `{60, 64}`, C throws `RangeError`: no octave fits.

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run src/core/time src/core/sound src/core/voicing`. Expected: FAIL.

- [ ] **Step 3: Implement**

- `closeVoicing` puts the root at `60 + pitchClass(root)` (between C3 and B3), then each further note at the next MIDI number above the previous one with that note's pitch class.
- It then shifts the whole chord by octaves until every note is within the range: down while the top note is above `high`, up while the bottom note is below `low`. If it still doesn't fit, it throws.
- This is the rule of ADR 0022: every note shown is a note that plays.

- [ ] **Step 4: Verify and commit**

Run: `npm run check`. Commit: `Add timing, sound identity and close voicing`.

---

### Task 3: Rhythm and arrangement into note events

**Files:**
- Create: `src/core/rhythm/{index,patterns}.ts` and `patterns.test.ts`; `src/core/arrangement/{index,arrange}.ts` and `arrange.test.ts`

**Interfaces:**
- Consumes: Task 1 and Task 2 exports.
- Produces:
  - `$core/rhythm`:
    - `interface Hit { readonly step: Step; readonly length: StepCount; readonly velocity: Velocity }`.
    - `interface Pattern { readonly name: string; readonly hits: readonly Hit[] }`, with every hit inside one bar of 16 steps.
    - `BLOCK_PATTERN`: name `'Block'`, one hit `{ step 0, length 16, velocity 0.8 }`.
  - `$core/arrangement`:
    - `interface NoteEvent { readonly step: Step; readonly length: StepCount; readonly pitch: Midi; readonly velocity: Velocity; readonly articulation: Articulation; readonly sound: SoundId }`.
    - `interface Sequence { readonly events: readonly NoteEvent[]; readonly length: StepCount }`. Events are sorted by step, then pitch. `length` is the loop length in steps.
    - `arrangeProgression(input: { chords: readonly Triad[]; sound: SoundInfo; pattern: Pattern }): Sequence`: one bar per chord.
    - `PREVIEW_LENGTH = stepCount(8)`.
    - `arrangePreview(input: { chord: Triad; sound: SoundInfo }): Sequence`: the chord once, at step 0, for `PREVIEW_LENGTH` steps, velocity 0.8, with `length` 8.

- [ ] **Step 1: Write the failing tests**

- `patterns.test.ts`: every hit of `BLOCK_PATTERN` satisfies `step + length <= 16`.
- `arrange.test.ts`, with a test `SoundInfo` (id `'test'`, range `{36, 96}`) and C-major triads:
  - C–F–G–C with `BLOCK_PATTERN`:
    - `length` is 64 and there are 12 events.
    - Steps: `[0,0,0,16,16,16,32,32,32,48,48,48]`.
    - Pitches in bar 2: `[65,69,72]`.
    - Every event has length 16, velocity 0.8, articulation `'sustain'` and sound `'test'`.
  - No event ends after the loop: `step + length <= length` for every event.
  - With range `{36, 66}`, the F chord's pitches are `[53,57,60]`: the range reaches the arrangement.
  - An empty progression gives `{ events: [], length: 0 }`.
  - `arrangePreview` of Am gives 3 events at step 0, length 8, pitches `[69,72,76]`, and the sequence `length` is 8.

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run src/core/rhythm src/core/arrangement`. Expected: FAIL.

- [ ] **Step 3: Implement** both modules.

Voice each chord once with `closeVoicing(chord, sound.range)`, then place one event per pitch per hit, offset by `bar × 16`.

- [ ] **Step 4: Verify and commit**

Run: `npm run check`. Commit: `Arrange a progression into note events`.

---

### Task 4: Progression state, the SoundEngine interface and the fake engine

**Files:**
- Create:
  - `src/state/progression/{index,progression}.ts` and `progression.test.ts`;
  - `src/playback/player/{index,engine,ledger}.ts` and `ledger.test.ts`;
  - `src/playback/fake-engine/{index,fake-engine,doubles}.ts` and `{fake-engine,doubles}.test.ts` (`doubles.ts` holds `ManualClock`, `ManualTicker` and `TEST_SOUND`).
- Modify: `eslint.config.js`, `tests/lint/rows-groups.ts`, `tests/lint/rows.ts` (only to spread the new arrays into `mustFail` and `mustPass`), `AGENTS.md`

**Interfaces:**
- Consumes: `Degree`, `Midi`, `midi` from `$core/theory`; `Seconds`, `seconds` from `$core/time`; `SoundId`, `soundId`, `SoundInfo`, `Velocity`, `velocity`, `Articulation` from `$core/sound`.
- Produces:
  - `$state/progression`:
    - `type Progression = readonly Degree[]` and `MAX_CHORDS = 8`.
    - `addChord(p: Progression, d: Degree): Progression`: returns `p` itself when it is full.
    - `removeChord(p: Progression, index: number): Progression`: returns `p` itself for an index out of range.
    - `isFull(p: Progression): boolean`.
  - `$playback/player` (types, in `engine.ts`), the shape of ADR 0022:

    ```ts
    interface SoundNote { readonly sound: SoundId; readonly pitch: Midi; readonly velocity: Velocity;
      readonly time: Seconds; readonly duration: Seconds; readonly articulation: Articulation }
    interface LoadOptions { readonly onProgress?: (fraction: number) => void; readonly signal?: AbortSignal }
    interface SoundEngine {
      readonly defaultSound: SoundId;
      sounds(): readonly SoundInfo[];
      load(sound: SoundId, options?: LoadOptions): Promise<void>;
      unload(sound: SoundId): void;
      isLoaded(sound: SoundId): boolean;
      play(note: SoundNote): void;      // throws Error if the sound is not loaded
      cancelFrom(time: Seconds): void;  // drops notes whose time >= time
      releaseAll(time: Seconds): void;  // releases notes sounding at time, as if they ended then
      dispose(): void;
    }
    interface EngineSetup { readonly context: AudioContext; readonly output: AudioNode }
    ```

    The pedal, which v1 doesn't produce, is left out; ADR 0022 adds it later as an optional method.
  - `$playback/player` (`ledger.ts`): `class NoteLedger<H>`. This is the shared bookkeeping that makes every engine treat repeated notes alike:
    - `add(entry: { sound: SoundId; pitch: Midi; time: Seconds; end: Seconds; handle: H }): readonly { handle: H; at: Seconds }[]` returns the early releases the engine must apply, and sets each released entry's `end` to `at`, so later calls never report a note that was already released.
    - A cancelled note's early release of another note is not undone: the earlier note stays released. That leaves at most a short gap, and only when the loop is edited.
    - `cancelFrom(time: Seconds): readonly H[]` removes and returns the entries with `time >= time`.
    - `releaseAll(time: Seconds): readonly H[]` removes and returns the entries sounding at `time` (`start < time < end`).
    - `prune(time: Seconds): void` forgets the entries that ended at or before `time`.
  - `$playback/fake-engine`: `class FakeSoundEngine implements SoundEngine`.
    - `constructor(sounds: readonly SoundInfo[], options?: { loaded?: boolean })`. The first sound is the default. `loaded` defaults to `true`.
    - `played: readonly SoundNote[]`: every note handed to it, cancelled ones included.
    - `soundingAt(time: Seconds): readonly Midi[]`, sorted. A pitch counts while `time` is between a note's start and its effective end, where the effective end takes early releases, `releaseAll` and `cancelFrom` into account.
  - `$playback/fake-engine` also exports the shared test doubles, so neither the player tests (node) nor the component tests (Chromium) write their own:
    - `class ManualClock implements Clock`, with `now()` and a settable `time: Seconds`;
    - `class ManualTicker implements Ticker`, with `tick(): void` and `starts`/`stops` counters;
    - `TEST_SOUND: SoundInfo`, with id `'test'` and range `{36, 96}`.
    The player (Task 5) consumes `interface Clock { now(): Seconds }` and `interface Ticker { start(tick: () => void): void; stop(): void }`; define both in `engine.ts` in this task and export them from `$playback/player`, so the doubles can implement them.

- [ ] **Step 1: Write the failing tests**

- `progression.test.ts`:
  - `addChord` appends, and the input is not mutated (pass a frozen array).
  - At 8 chords, `addChord` returns the same instance.
  - `removeChord([1,4,5], 1)` gives `[1,5]`. `removeChord(p, 9)` and `removeChord(p, -1)` return `p`.
  - `isFull` is true at 8.
- `ledger.test.ts`:
  - A note on the same sound and pitch that starts while an earlier one sounds releases the earlier one at the new start: `[{ handle: 'a', at: 2 }]`.
  - In the other order, a note added after a later-starting note on the same pitch is released at that later start. A tap while the loop has the next bar queued hits this case.
  - A note that starts exactly at the earlier note's end releases nothing.
  - Two notes on the same sound and pitch with exactly the same start: the one added earlier is released at that start, so the pitch never sounds twice.
  - A different pitch, or a different sound, releases nothing.
  - `cancelFrom(3)` returns only the notes with `time >= 3`, and they are gone afterwards.
  - `releaseAll(2)` returns the notes sounding at 2, but not the future ones.
  - `prune` forgets the notes that have ended.
  - After an early release at 2, `releaseAll(2.5)` does not return the released note, and a new note at 2.5 on that pitch releases nothing.
- `fake-engine.test.ts`:
  - `load` calls `onProgress(1)` and resolves.
  - `load` with an aborted signal rejects with an `AbortError` `DOMException`.
  - `load` of an unknown id rejects.
  - `isLoaded` reflects `load` and `unload`.
  - `play` on an unloaded sound throws.
  - A repeated pitch is cut at the new start, according to `soundingAt`.
  - `cancelFrom` silences future notes. `releaseAll(t)` makes `soundingAt(t + ε)` empty.

- [ ] **Step 2: Add the AudioContext lint rule** (ADR 0022: one context, owned by the wiring)

Write the rows first and watch them fail (`npx vitest run tests/lint`), then add the rule.

- In `eslint.config.js`, define one entry, `AUDIO_CONTEXT = { selector: 'NewExpression[callee.name=/^(webkit)?(Offline)?AudioContext$/], NewExpression[callee.property.name=/^(webkit)?(Offline)?AudioContext$/]', message: 'Only src/main.ts creates the AudioContext; engines and the player receive it (ADR 0022).' }`.
- Pass `extraSyntax: [AUDIO_CONTEXT]` to `restrictImports` in four blocks: the general `src/**/*.{ts,svelte}` block (which covers `ui`), the `src/state` block, the `src/playback` block and the `src/playback/?*-sounds` block. Each later block replaces `no-restricted-syntax` as a whole, so every one of them needs it.
- Right after the general block, add a block for `files: ['src/main.ts']` with `restrictImports([UP, INTERNALS, TONAL, TONE])`, so `src/main.ts` keeps the import rules without the new selector.
- `core` needs no row: its `no-restricted-globals` bans `AudioContext`, and `tsconfig.core.json` (no DOM types) rejects `OfflineAudioContext` and the rest.
- The rows also cover the member forms `new window.AudioContext()` and `new globalThis.AudioContext()`.
- In `tests/lint/rows-groups.ts`, add `audioContextRows` (failing in `src/ui/x.ts`, `src/state/s/x.ts`, `src/playback/p/x.ts` and `src/playback/synth-sounds/x.ts`, both `new AudioContext()` and `new OfflineAudioContext(1, 1, 44100)`) and an `audioContextPassRows` row for `src/main.ts`. Spread them into `mustFail` and `mustPass` in `rows.ts`, which is near its 250-line limit.
- In `AGENTS.md`, add to the Tone.js sentence in Architecture: "and only `src/main.ts` creates an `AudioContext` (ADR 0022)".

- [ ] **Step 3: Run to verify the module tests fail**

Run: `npx vitest run src/state src/playback`. Expected: the new tests FAIL (the lint rows already pass after Step 2).

- [ ] **Step 4: Implement**

The fake engine's catalogue, loading and `play` check follow the interface, and its repeated-note, cancel and release behaviour comes from a `NoteLedger` that holds the played notes' indices as handles. The fake engine is a module in `src/playback` rather than a file under a test folder because ADR 0021 calls for it, the player tests (playback) and the component tests (ui) both need it, and only an entry can be imported across modules.

- [ ] **Step 5: Verify and commit**

Run: `npm run check`. Commit: `Add progression state and the sound engine seam`.

---

### Task 5: The lookahead player

**Files:**
- Create: `src/playback/player/{player,ticker}.ts`, `src/playback/player/{player,ticker}.test.ts`
- Modify: `src/playback/player/index.ts`

**Interfaces:**
- Consumes: `Sequence`, `NoteEvent` from `$core/arrangement`; `Bpm`, `Seconds`, `seconds`, `Step`, `secondsPerStep` from `$core/time`; `SoundEngine`, `Clock`, `Ticker` (Task 4); in the tests, `FakeSoundEngine`, `ManualClock`, `ManualTicker`, `TEST_SOUND`, `arrangeProgression`, `arrangePreview`, `BLOCK_PATTERN`, `majorTriads`, `noteName` and `DEFAULT_TEMPO`.
- Produces (`$playback/player`):
  - `type PlayOutcome = 'started' | 'empty' | 'not-loaded'`.
  - `LOOKAHEAD = seconds(0.1)`, `START_DELAY = seconds(0.05)`, `TICK_INTERVAL_MS = 25`.
  - `class Player`:
    - `constructor(setup: { engine: SoundEngine; clock: Clock; ticker: Ticker })`.
    - `play(sequence: Sequence, tempo: Bpm): PlayOutcome`: loops `sequence` from step 0 at `now + START_DELAY`, and runs one scheduling pass at once, without waiting for a tick. While playing, it stops first, then starts again.
    - `setSequence(sequence: Sequence): void`: while playing, swaps the loop without moving the beat, and runs one scheduling pass at once; an empty sequence stops. When stopped, it does nothing.
    - `stop(): void`.
    - `preview(sequence: Sequence, tempo: Bpm): PlayOutcome`: hands every event to the engine once, from `now + START_DELAY`, without using the ticker.
    - `isPlaying(): boolean`.
    - `currentStep(): Step | null`: the loop step sounding now; `null` when stopped or before the first step.
  - `createIntervalTicker(intervalMs: number): Ticker`, using `setInterval`. Calling `start` twice keeps one interval.

- [ ] **Step 1: Write the failing tests**

Use `FakeSoundEngine` with `TEST_SOUND`, a `ManualClock` and a `ManualTicker`. Check "no note doubled" with `soundingAt`, never by counting `played`, which keeps cancelled notes. At 96 BPM a step is 0.15625 s and a bar 2.5 s. The sequence is C–G with `BLOCK_PATTERN`.

- `play` of an unloaded sound returns `'not-loaded'`, plays nothing and never starts the ticker. `play` of an empty sequence returns `'empty'`.
- At `t = 10`, `play` alone, with no `tick()`, hands over C's 3 notes at `time` 10.05 with `duration` 2.5, and nothing of G.
- At `t = 12.44`, `tick()` hands over nothing. At `t = 12.46`, G's notes arrive at 12.55: the lookahead is 0.1 s.
- Looping: ticking every 0.025 s up to `t = 15.0` hands over C again at 15.05, and each chord exactly once per bar (no duplicates).
- Repeated chord (C–C): `soundingAt(12.56)` holds the second C's three pitches, each once, with no gap at 12.55.
- A tap during the loop (Review Focus 4): playing C–G, a `preview` of C at `t = 11` gives `soundingAt(11.1)` C's three pitches, each once.
- The other order: playing C–G, the tick at 12.46 hands over G at 12.55. A `preview` of G at `t = 12.47` (notes at 12.52) then gives `soundingAt(12.6)` G's three pitches, each once.
- A preview survives an edit: playing C–G, at `t = 11` call `setSequence` (C–G–Am) and then `preview` of Am; `soundingAt(11.06)` includes Am's three pitches. (The UI calls them in that order; see Task 7.)
- `stop` at `t = 12.5`, after the tick at 12.46 handed G over, stops the ticker. `soundingAt(12.51)` and `soundingAt(12.6)` are empty: C is released and G never starts.
- `play`, `play` again at the same `t`, then one `tick()`: the ticker has one more start than stops, and `soundingAt(10.06)` holds C's three pitches, each once.
- `setSequence` at `t = 11` (in bar 1 of C–G) to C–G–Am: ticking on to `t = 15.1` sounds Am at 15.05. No note between 11 and 15.1 is doubled, and the C sounding at 11 keeps sounding.
- `setSequence` at `t = 16` (in bar 3 of C–G–Am, step 38) to C alone: `currentStep()` stays within `0..15`; Am is released at 16, and C joins at the next step, 16.14375, for the rest of its bar (until 17.55). `soundingAt(16.2)` holds C's pitches only, and the next full C starts at 17.55.
- Removing the chord that is sounding: playing C–G, at `t = 11` `setSequence` to G alone. `soundingAt(11.05)` is empty of C, `soundingAt(11.2)` holds G's pitches (joined at the next step), and `currentStep()` points into G's bar, so the highlight and the sound agree.
- `setSequence` at `t = 12.46` to the same C–G, with no `tick()`, hands G over again at once (`setSequence` cancelled it), and `soundingAt(12.56)` holds G once.
- `setSequence` with an empty sequence stops playback, and `isPlaying()` is false.
- `setSequence` before the first step: `play` C–G at `t = 10`, then at `t = 10.01` `setSequence` to G–C. `soundingAt(10.06)` holds G's pitches, each once, and no C.
- `currentStep()`: `null` before `play`, `null` at `t = 10.01` (before the start), `0` at 10.05, `16` at 12.55, `0` again at 15.05.
- `preview` of Am at `t = 3` hands 3 notes at 3.05 with `duration` 1.25 (8 steps), starts no ticker, and returns `'not-loaded'` for an unloaded sound.
- `ticker.test.ts`, with `vi.useFakeTimers()`: the ticker ticks every 25 ms after `start`, not after `stop`, and calling `start` twice still ticks once per interval.

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run src/playback/player`. Expected: FAIL.

- [ ] **Step 3: Implement**

- The player keeps `startTime`, `tempo`, the `sequence`, and `nextStep`, an absolute step count that never wraps.
- On each tick it schedules every step whose time is before `now + LOOKAHEAD`, reading that step's events at `nextStep mod length`. Group events by step once per sequence.
- `setSequence`:
  1. calls `engine.cancelFrom(now)`;
  2. sets `nextStep` to the first absolute step whose time is at or after `now`;
  3. keeps `startTime`;
  4. if the events covering the current step differ between the old and the new sequence (compare pitch, velocity and sound of the events sounding at that step), calls `engine.releaseAll(now)` and hands over each new event that covers step `nextStep` but started earlier in its bar, at `nextStep`'s time, with its remaining length. When the current bar is unchanged (adding a chord), nothing is released, so the sounding chord rings on;
  5. runs one scheduling pass.

  When `currentStep()` is `null` (before the first step), skip step 4: `cancelFrom` and the pass hand step 0 over again.

  Because `currentStep` and the scheduling both take the absolute step modulo the new length, shrinking the loop below the playhead stays valid.
- `stop` calls `ticker.stop()`, `engine.cancelFrom(now)` and `engine.releaseAll(now)`.
- `play` and `preview` refuse (`'not-loaded'`) unless every sound in the sequence is loaded.
- Turn times into steps with a small tolerance (1e-9 s), so floating-point error never drops or repeats a step (for example at 12.55, which is exactly step 16).
- Split the work into functions within the lint limits. A pure helper for "steps due before a time" is fine in its own file.

- [ ] **Step 4: Verify and commit**

Run: `npm run check`. Commit: `Schedule note events ahead with a looping player`.

---

### Task 6: Audio session and the Tone.js electric piano

**Files:**
- Create:
  - `src/playback/audio-session/{index,start-audio}.ts`, `start-audio.test.ts` and `navigator.ts`;
  - `src/playback/synth-sounds/{index,catalogue,engine,voices}.ts` and `catalogue.test.ts`.
- Modify: `package.json`, `package-lock.json`, `dependencies.approved.json`, `vitest.config.ts` (`COVERAGE_EXCLUSIONS`), `tsconfig.app.json` (`skipLibCheck`), `eslint.config.js`, `tests/lint/rows-groups.ts`, `AGENTS.md`
- Delete: `src/ui/vitest-browser.d.ts`

**Interfaces:**
- Consumes: `SoundEngine`, `SoundNote`, `LoadOptions`, `EngineSetup`, `NoteLedger` from `$playback/player`; `SoundInfo`, `SoundId`, `soundId`; `midi`; `Seconds`, `seconds`; `closeVoicing`, `majorTriads` and `noteName` (in the test).
- Produces:
  - `$playback/audio-session`:
    - `interface AudioHost { readonly audioSession?: { type: string } }` (the shape of `navigator`).
    - `navigator.ts` declares (with `export {}; declare global { … }`) the global `interface Navigator { readonly audioSession?: AudioSession }` with `interface AudioSession { type: string }`, because TypeScript 6.0's DOM library lacks it. Without it, passing `navigator` as an `AudioHost` fails with TS2559 (no properties in common). No cast.
    - `setPlaybackSession(host: AudioHost): void` sets `host.audioSession.type = 'playback'` when `audioSession` is present. The wiring calls it before creating the context, as WebKit advises.
    - `interface ResumableContext { readonly state: string; resume(): Promise<void> }`.
    - `resumeAudio(context: ResumableContext): Promise<void>` calls `context.resume()` synchronously and returns that promise.
    - `wakeAudio(context: ResumableContext): void`: when `state` is not `'running'`, calls `resumeAudio` and swallows a rejection, so a later tap simply tries again.
  - `$playback/synth-sounds`:
    - `SYNTH_SOUNDS: readonly SoundInfo[]`: one entry, `{ id 'electric-piano', name 'Electric piano', range {36, 96}, articulations ['sustain'], hasPedal false, downloadBytes 0, credit null }`.
    - `createSynthEngine(setup: EngineSetup): SoundEngine`, whose `defaultSound` is `'electric-piano'`.

- [ ] **Step 1: Write the failing tests**

- `start-audio.test.ts`:
  - `setPlaybackSession` sets the type to `'playback'` on a host that has `audioSession`, and does nothing (without throwing) on a host without it.
  - `resume` has been called when `resumeAudio` returns, before the returned promise is awaited.
  - A rejected `resume` rejects `resumeAudio`.
  - `wakeAudio` calls `resume` for a `'suspended'` or `'interrupted'` context and not for a `'running'` one; a rejected `resume` there causes no unhandled rejection.
- `catalogue.test.ts`:
  - The ids are unique, and the default `'electric-piano'` is in the catalogue.
  - Each range has `low <= high`.
  - `closeVoicing` succeeds for every C-major triad within each sound's range.

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run src/playback/audio-session src/playback/synth-sounds`. Expected: FAIL.

- [ ] **Step 3: Implement the audio-session functions and the catalogue**

- [ ] **Step 4: Add Tone.js and implement the engine**

Run `npm install --save-exact tone@15.1.22`. Add the entry `"tone": "Synthesised sounds in src/playback/synth-sounds (ADR 0005, ADR 0021)"`.

Make the deep-import rule a lint rule, since package 4 adds sounds to the same module. Three names reach Tone's whole entry: `tone`, `tone/build/esm/index.js` and `tone/build/Tone.js` (the package has no `exports` map).
- Extend `restrictImports` to `{ dynamic, extraSyntax, paths = [] }`, emitting `{ paths, patterns: groups }`, and add `paths?: { name: string; message: string }[]` to its JSDoc `@param` type (`eslint.config.js` is type-checked with `checkJs`).
- In the `src/playback/?*-sounds` block, pass `paths` with those three names and the message `Import Tone.js by deep path (tone/build/esm/<file>.js): the whole entry creates its own AudioContext (ADR 0022).`
- Add `BARE_TONE`, two exact selectors spelled out, not built with `patternToRegex` (which would also match deep paths): `ImportExpression[source.value=/^tone(?:\/build\/(?:esm\/index|Tone)\.js)?$/]` and the same for `TSImportType`. Pass them as `extraSyntax: [AUDIO_CONTEXT, ...BARE_TONE]` in that block, since it replaces `no-restricted-syntax` as a whole.
- In `tests/lint/rows-groups.ts`, change `enginePassRows` to pass `tone/build/esm/core/Global.js`, and append failing rows to `groupRows` for `tone` and `tone/build/esm/index.js` in `src/playback/synth-sounds/x.ts`, in all three import forms, so they run through the existing `mustFail` spread. In `AGENTS.md`, add to the Tone.js sentence: "engines import it by deep path, never the bare `tone` entry, which creates its own `AudioContext` (ADR 0022)".

Add `"skipLibCheck": true` to `tsconfig.app.json`: Tone's own `.d.ts` files (`tone/build/esm/core/type/*.d.ts`) fail with TS2865 under `isolatedModules`, which would fail `npm run typecheck`. Say so in the commit body. With it, `src/ui/vitest-browser.d.ts` (package 1's `BufferEncoding` workaround) is no longer needed: delete it. The `Navigator` augmentation is a `.ts` file, not a `.d.ts`, because `.d.ts` files are no longer checked; it measures 0/0 in coverage.

**Import Tone.js only through deep paths**, never `from 'tone'`. The bare entry runs `getContext().transport`, `.destination` and the like as it loads, and `getContext()` creates a second `AudioContext` (measured: two contexts after one tap). Use:
- `setContext` from `tone/build/esm/core/Global.js`;
- `Gain` from `tone/build/esm/core/context/Gain.js`;
- `FMSynth` from `tone/build/esm/instrument/FMSynth.js`;
- and other deep paths in the same way if needed. The review measured a single context and a 211 kB chunk.

`engine.ts`:
- **Shared context:** `setContext(setup.context)` adopts the shared context. A spike confirmed in Chromium and WebKit that Tone's `rawContext` is then the same object, with no warnings. Never create a context; the e2e test in Task 8 counts them.
- **Output:** a `Tone.Gain` per loaded sound, connected to `setup.output`.
- **One voice per note:** `voices.ts` builds an electric piano from `Tone.FMSynth`, mellow and clean (ADR 0005); the settings are left to the builder. Schedule `triggerAttack(frequency, time, gain)` and `triggerRelease(time + duration)`. Map velocity to gain with a curve of the builder's choice.
- **Bookkeeping:** register each voice in a `NoteLedger`.
  - For each early release it returns, call `voice.triggerRelease(at)`. Tone's envelope cancels and holds at that time, so the later scheduled release is superseded.
  - `cancelFrom` disposes the returned voices.
  - `releaseAll` calls `triggerRelease(time)` on the returned voices.
- **Clean-up:** dispose each voice after its release has died away, with `setTimeout` measured against `context.currentTime`, and `prune` the ledger, so voices don't pile up. Each voice is disposed exactly once: `cancelFrom`, `unload` and `dispose` clear a voice's pending timer before disposing it.
- **Loading:** `load` calls `onProgress(1)` and resolves, honours an already aborted `signal`, and rejects for an unknown id. `unload` disposes that sound's gain. `dispose` disposes everything.

`index.ts` exports only `SYNTH_SOUNDS` and `createSynthEngine`.

Add `src/playback/synth-sounds/engine.ts` and `src/playback/synth-sounds/voices.ts` to `COVERAGE_EXCLUSIONS` (the `index.ts` barrel counts as fully covered and needs no exclusion), with the reason: "Tone.js adapter: needs real audio (ADR 0018, 0021); its bookkeeping is NoteLedger, tested in player; the browser tests run it". The catalogue stays measured.

- [ ] **Step 5: Verify and commit**

Run: `npm run check`. Commit: `Play an electric piano through Tone.js`.

---

### Task 7: The page: palette, progression and transport

**Files:**
- Create:
  - `src/ui/{ChordPalette,ProgressionStrip,Transport}.svelte` and `src/ui/{ChordPalette,ProgressionStrip,Transport}.test.ts`;
  - `src/ui/audio-link.svelte.ts` and `src/ui/audio-link.test.ts`.
- Modify: `src/ui/App.svelte`, `src/ui/App.test.ts` (its tagline test is replaced; the "Coming soon" tagline goes), `src/main.ts` (a stand-in `connectAudio`), `tests/e2e/smoke.test.ts` (rename the test to `shows the page cleanly`)

**Interfaces:**
- Consumes: `majorTriads`, `noteName`, `Triad`, `Degree` (`$core/theory`); `arrangeProgression`, `arrangePreview` (`$core/arrangement`); `BLOCK_PATTERN`; `DEFAULT_TEMPO`, `STEPS_PER_BAR`; `Progression`, `addChord`, `removeChord`, `isFull`, `MAX_CHORDS` (`$state/progression`); `Player`, `PlayOutcome` (`$playback/player`); `SoundInfo` (`$core/sound`); `FakeSoundEngine`, `ManualClock`, `ManualTicker`, `TEST_SOUND` (tests only).
- Produces:
  - `audio-link.svelte.ts`:
    - `interface AudioRig { readonly player: Player; readonly sound: SoundInfo; wake(): void }` and `type ConnectAudio = () => Promise<AudioRig>`. `wake` resumes a context that iOS suspended; it must be synchronous, because it runs inside the tap.
    - `type AudioStatus = 'off' | 'starting' | 'on' | 'failed'`.
    - `class AudioLink`: `constructor(connect: ConnectAudio)`, `status: AudioStatus` (a `$state`), `rig: AudioRig | null` (set once `connect` resolves), and `get(): Promise<AudioRig | null>`.
      - When `rig` is already set, `get` calls `rig.wake()` synchronously before returning. That is how every later tap wakes a suspended context, inside the gesture.
      - The first `get` calls `connect` synchronously and keeps the promise.
      - Later calls reuse it.
      - A failure sets `'failed'` and resolves `null`, never rejecting. A failed link doesn't retry in this package.
  - `App.svelte` props: `{ connectAudio: ConnectAudio }`. Import the link as `./audio-link.svelte.js` (Svelte's convention for `.svelte.ts` modules).
  - `src/main.ts`, until Task 8: `mount(App, { target, props: { connectAudio: () => Promise.reject(new Error('Sound is wired in the next task')) } })`, so typecheck and the hook pass. The page then shows the failure text, which is correct for this commit.

Copy, exactly:
- Under the title: `C major · 96 BPM`.
- Palette:
  - buttons labelled `${symbol} · ${roman}` (e.g. `Am · vi`, `Bdim · vii°`);
  - the hint line `Roman numerals count the chord's step in the key: I is home; capitals are major, small letters minor, ° diminished.`, which covers everything the labels show (ADR 0012);
  - the instruction `Tap a chord to hear it and add it to your progression.`.
- Progression:
  - heading `Your progression`;
  - one chip per chord, labelled like its palette button;
  - empty text `Tap a chord to start.`;
  - remove buttons with the accessible name `Remove ${symbol}, chord ${n}`;
  - a `Clear` button;
  - when full, `Eight chords is the most.`.
- Transport: one button, `Play` or `Stop`, disabled while the progression is empty.
- Sound status:
  - `off`: `Sound starts with your first tap.`
  - `starting`: `Starting sound…`
  - `on`: `Sound on.`
  - `failed`: `Sound couldn't start. You can still build a progression.`

Behaviour:
- **Every tap on a chord or on Play** first calls `link.get()` synchronously, before anything else in the handler (which also wakes an existing rig).
- **Tapping a chord:** add the degree (ignored when full; the buttons are disabled then). Once the rig resolves:
  1. while playing, `setSequence` with the new arrangement, **before** the preview, since `setSequence` cancels notes not yet started;
  2. `preview` the chord, but only for the latest tap: when several taps arrive before the rig resolves, the earlier ones only add their chords.
- **Play:** `player.play(arrangeProgression(...), DEFAULT_TEMPO)` once the rig resolves. **Stop:** `player.stop()`.
- **Remove:** while playing, `setSequence`. **Clear:** stop, and empty the progression.
- **Play button state:** after every action, read `player.isPlaying()` rather than keeping a separate flag. Removing the last chord while playing, or a `play` that returns `'not-loaded'` or `'empty'`, leaves the button on `Play`.
- **Following the music:** while playing, a `requestAnimationFrame` loop in an `$effect` with clean-up reads `player.currentStep()`. The chip of bar `floor(step / 16)` gets `aria-current="true"` and a visible highlight.
- **Layout:** fits a 320 px wide phone without horizontal scrolling. The palette wraps. Tap targets are at least 44 px. Keep the package 1 colours.

- [ ] **Step 1: Write the failing component tests**

Use `FakeSoundEngine`, `ManualClock`, `ManualTicker` and `TEST_SOUND` with a real `Player`, through a `connect` stub whose rig has a spy `wake`.

- `audio-link.test.ts`:
  - `connect` has been called when `get()` returns.
  - Two `get` calls call `connect` once.
  - A rejecting `connect` gives status `'failed'` and resolves `null`.
  - Once `connect` has resolved, `rig` is set, and each further `get` calls `rig.wake` once, synchronously.
- `App.test.ts`:
  - The heading and all seven labels from `C · I` to `Bdim · vii°` are present, with the hint text.
  - Tapping `Am · vi` adds a chip and plays three notes (fake `played`). The status goes from `off` to `Sound on.`.
  - After 8 taps, the palette buttons are disabled and the full text shows.
  - Play is disabled while empty. With chords, Play shows `Stop` and Stop shows `Play`.
  - Remove deletes the right chip. Clear empties the progression and stops.
  - With a rejecting `connect`, tapping still adds the chord and shows the failure text.
  - Once the rig exists, each further chord tap and Play calls `wake` once.
  - While playing, a tap's preview notes still sound 0.06 s later (`soundingAt`): the preview comes after `setSequence`.
  - Three taps before the rig resolves add three chips but preview only the last chord.
  - Removing the last chord while playing turns the button back to `Play`.
- `ChordPalette`, `ProgressionStrip` and `Transport` tests cover their props: labels, disabled state, `aria-current` on the given chip, the callbacks and the empty text.

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run --project component`. Expected: FAIL.

- [ ] **Step 3: Implement** the components and `App`.

- [ ] **Step 4: Verify and commit**

Run: `npm run check`. `src/ui` meets 80% lines and 70% branches.
Commit: `Build the chord palette, progression and transport`.

---

### Task 8: Wire it up and test the flows in browsers

**Files:**
- Modify: `src/main.ts`, `vitest.config.ts` (the reason for `src/main.ts`), `README.md`, `AGENTS.md` (only if the e2e notes need it)
- Create: `tests/e2e/walking-skeleton.test.ts`

**Interfaces:**
- Consumes: `App` (`connectAudio` prop) and the `ConnectAudio` type from `$ui/audio-link.svelte.js`; `setPlaybackSession`, `resumeAudio`, `wakeAudio`; `Player`, `createIntervalTicker`, `TICK_INTERVAL_MS`; `createSynthEngine` (dynamic import); `seconds`.

- [ ] **Step 1: Write the failing browser tests** in `tests/e2e/walking-skeleton.test.ts`

Collect console errors and page errors as in `smoke.test.ts`, and assert that there are none at the end of each test. Count `AudioContext` constructions with `page.addInitScript` (wrap `window.AudioContext` in a subclass that increments a counter), and assert exactly 1 after the flow: this keeps Tone.js from ever creating its own (ADR 0022).

- **Tap and loop:**
  1. Tap `C · I`, `F · IV`, `G · V`.
  2. Three chips show, and `Sound on.` appears.
  3. Press `Play`: within 1 s the first chip has `aria-current="true"`, and within 4 s the second has.
  4. Press `Stop`: no chip is current, and the button reads `Play`.
- **Edit:** add 8 chords; the palette is disabled and the full text shows. Remove one, and the palette is enabled again. Press `Clear`: `Tap a chord to start.` shows, and `Play` is disabled.
- **Narrow phone:** at `page.setViewportSize({ width: 320, height: 640 })`, after adding 8 chords, no horizontal overflow, measured as in the smoke test.

- [ ] **Step 2: Run to verify they fail**

Run: `npm run test:e2e`. Expected: FAIL. The stand-in `connectAudio` from Task 7 rejects, so `Sound on.` never shows.

- [ ] **Step 3: Implement `src/main.ts`**

```ts
const connectAudio: ConnectAudio = async () => {
  setPlaybackSession(navigator); // before the context exists
  const context = new AudioContext({ latencyHint: 'interactive' }); // in the tap, before any await
  const [{ createSynthEngine }] = await Promise.all([
    import('$playback/synth-sounds'), // Tone.js in its own chunk
    resumeAudio(context), // both promises handled, so no rejection goes unhandled
  ]);
  // create the engine with { context, output: context.destination }, load its defaultSound,
  // find its SoundInfo (throw if missing), build a Player with
  // { now: () => seconds(context.currentTime) } and createIntervalTicker(TICK_INTERVAL_MS),
  // and return { player, sound, wake: () => wakeAudio(context) }
};
mount(App, { target, props: { connectAudio } });
```

The comments in this code block are notes for the implementer; the code itself needs no comment. Change the `src/main.ts` reason in `COVERAGE_EXCLUSIONS` to "App wiring: creates the AudioContext and the engine, covered by the browser tests". In `README.md`, add one line after the description on what can be tried so far: tap chords in C major, then loop them.

- [ ] **Step 4: Run to verify they pass**

Run: `npm run check && npm run test:e2e`. Expected: all gates pass, and every e2e test passes in all six projects.

If WebKit in CI cannot start audio, report it to the owner rather than loosening the assertion. A spike showed `AudioContext` resuming in Playwright's Linux WebKit.

- [ ] **Step 5: Commit**

Commit: `Wire the sound engine into the page`.

- [ ] **Step 6: Branch review** (controller)

Get a fresh reviewer (ADR 0014) to check the whole branch against this plan, the spec and ADRs 0021 and 0022, looking especially for pieces missing between tasks. Fix every finding, and have the fixes re-reviewed. Tick this plan's remaining boxes in the last commit.

- [ ] **Step 7: Push and open the PR** (controller)

Run `git push -u origin v1-walking-skeleton`, and confirm that both CI jobs pass. Open the PR to `main` with the merge method **merge commit**. Its description asks the owner to open the Cloudflare preview on an iPhone and check three things:
- tapping a chord plays it;
- the loop plays and stops;
- sound comes through with the silent switch on (iOS 17 or later).

It also asks where reordering the progression belongs, and asks for a check that sound comes back after locking and unlocking the phone.
