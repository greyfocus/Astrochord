# Package 3: Theory and Keys Implementation Plan

> **For agentic workers:** Follow the phases in `AGENTS.md` (ADR 0014). With Claude Code, use superpowers:subagent-driven-development (or superpowers:executing-plans) to carry out this plan task by task. Steps use checkbox (`- [ ]`) syntax. Each task's commit ticks that task's boxes.

**Goal:** Pick any of the 12 keys and the 6 scales, with every note spelled correctly; play triads or seventh chords, plus the common borrowed chords, each coloured by harmonic function with a hint; set the tempo and the time signature; reorder the progression; and find it all again on the next visit.

**Architecture:** `core/theory` grows from major triads to the chords of six scales, as triads or sevenths, still wrapping Tonal. A new `core/harmony` module adds what Tonal doesn't decide: harmonic function, the borrowed-chord row and the `ChordRef` that a progression stores. `core/time` gains the three meters, and rhythm, voicing and arrangement follow them. `state` gains settings and a versioned saved record behind an injected store. The player learns to change tempo and to follow a moved bar without losing its beat. `state` also holds the session's pure transitions (settings, progression edits, selection) and the position maps an edit hands the player. In `ui`, a thin `Studio` class wraps the session in runes and saves it, and a `Conductor` keeps the player in step; the components stay display and input.

**Tech Stack:** As in package 2 (Node 24, TypeScript 6.0, Svelte 5, Vite 8, Vitest 5, Playwright 1.66, Tonal, Tone.js 15). **No new dependencies:** `@tonaljs/key`, `@tonaljs/chord` and `@tonaljs/note` already cover every scale (see Task 1).

**Spec:** `docs/specs/2026-12-13-v1-work-packages.md` (section 2, row 3), within `docs/specs/2026-12-13-astrochord-v1-design.md` (sections 5.1, 5.2, 5.3, 5.6, 5.7 first bullet, 5.9 and 6). Decisions: ADRs 0006, 0007, 0011, 0012, 0013, 0018, 0021, 0022.

**Branch:** `v1-theory-and-keys`, created from `main` once this plan's PR has merged.

## Preconditions

- The owner has approved this plan and answered the questions in its PR (listed under "Questions for the owner" below). The plan is written for the recommended answers; a different answer changes only the task named next to the question.

## Readings of the spec

The work-packages row is one line, so these choices are recorded here for the owner to confirm.

- **Spelling.** Each of the 12 roots is spelled for the chosen scale so that its key signature has the fewest accidentals (B♭ major, not A♯; G♯ minor, not A♭). A tie goes to the spelling whose parallel key has fewer accidentals (F♯ major, since F♯ minor has 3 sharps and G♭ minor 9 flats); there are six ties across the 72 keys, and this settles all of them. Chords follow the key, so double accidentals appear where theory needs them, in chord notes and sometimes in a borrowed chord's root: D♭ major borrows F♭, G♭m (G♭ B♭♭ D♭), B♭♭ and C♭. See question 9. The page shows ♭ and ♯ (and ♭♭, ♯♯), never `b` or `#`.
- **Roman numerals in every scale** are counted from the tonic and compared with the major scale: a lowered root gets ♭ (dorian: i ii ♭III IV v vi° ♭VII). Sevenths add the standard marks: `Imaj7`, `ii7`, `V7`, `viiø7`.
- **Harmonic function by scale degree:** I, iii and vi are tonic; ii and IV subdominant; V and vii dominant, in every scale, by the root's degree (so ♭II in phrygian is subdominant). Borrowed chords follow the same rule, except that ♭VI and ♭VII borrowed from minor are subdominant, as modal-interchange teaching groups them with iv ("subdominant minor"). See question 10.
- **Borrowed chords.** A scale with a major tonic chord (major, lydian, mixolydian) borrows from the parallel natural minor: ♭III, iv, ♭VI, ♭VII. A scale with a minor tonic chord (natural minor, dorian, phrygian) borrows from the parallel major: I, ii, IV, V. A chord the scale already has, compared as triads, is left out of the row (mixolydian already has ♭VII; dorian already has ii and IV), so the row has the same degrees whether triads or sevenths are showing.
- **Triads or sevenths** is one toggle for the palette. Each chord in the progression keeps what was tapped, so a progression can mix them.
- **Changing key** transposes the progression. **Changing scale** keeps each chord's degree and reads it in the new scale (I–IV–V in major becomes i–iv–v in natural minor). A borrowed chord whose degree isn't in the new scale's borrowed row becomes that scale's own chord at the degree, so every chord in the progression is one the palette offers (♭VI borrowed in major becomes the natural minor's own ♭VI). See questions 5 and 8.
- **The triads-or-sevenths toggle** changes only the palette; the loop doesn't change.
- **Tempo** is counted in quarter notes in every time signature, as Ableton Live and the MPC do, so the number matches the DAW the user copies into. A step stays a sixteenth note. 4/4 has 16 steps per bar; 3/4 and 6/8 have 12 (design 5.6).
- **The block pattern** in every meter is one chord held for the whole bar. The curated rhythm patterns per meter family arrive with package 4.
- **Saved state** (design 5.9) is key, scale, tempo, time signature, the triads-or-sevenths toggle and the progression. There are no part settings yet (package 4) and no sound choice, so ADR 0022's fallback for a missing saved sound id still isn't needed. The record carries a version; anything unreadable falls back to the defaults, field by field.
- **Reordering** (design 5.3) comes into this package, without dragging: tap a chord in the progression to select it, then use *Move earlier*, *Move later* or *Remove*. The selection is also what package 5's "Where next?" will work on. See question 1.

## Questions for the owner

Asked in this plan's PR. Items 1 to 4 come from the package 2 PR.

1. **Reordering** belongs here (Tasks 5 and 7), as select-then-move buttons. Otherwise Task 7 drops the move buttons and Task 5 `moveChord`.
2. **Removing a chord before the one sounding** keeps the sounding chord playing (recommended; Tasks 4, 5 and 7), instead of the loop jumping to the next chord as it does now.
3. **The damper rule** stays as ADR 0022 requires: tapping Am over a sounding C releases the shared C and E. No change is planned; changing it needs a new ADR.
4. **Copy kept from package 2:** "Sound is paused. Tap a chord or Play to wake it." and "BPM is beats per minute: how fast the music goes." (Tasks 6 and 7.)
5. **Changing scale keeps the degrees** (recommended): the progression keeps its shape and changes mood. The alternative, keeping the exact chords, leaves chords that the new scale doesn't have, which would need a third kind of chord ("outside the key"). Task 6 would change.
6. **Tempo counts quarter notes in 6/8 too**, so 96 BPM here is 96 BPM in Ableton (Task 3).
7. **A tempo change while playing** takes effect at the next step; a held chord is struck again there once. The slider shows the value while it is dragged and applies it when it is let go, so dragging doesn't stutter (Tasks 4 and 6).
8. **A borrowed chord after a scale change** becomes the new scale's own chord when the new scale doesn't borrow at that degree (Task 5, `setScale`). The alternative keeps it borrowed, showing a chord the palette doesn't offer.
9. **Double flats in chord names** (B♭♭ in D♭ major's borrowed row) are correct theory but look odd. The alternative respells them enharmonically (A), which is wrong theory (Task 1).
10. **Borrowed ♭VI and ♭VII count as subdominant**; diatonic ones follow the degree rule. Package 5's explorer builds on these functions (Task 2).

## Global Constraints

- Everything in package 1's and package 2's Global Constraints still holds: strict TypeScript, no `any`, runes only, the layers and their allowed imports, flat modules with an `index.ts` entry and `$layer/<module>` imports, pure `core`, coverage per file, browser tests in all six projects, lint limits, the commit rules of ADR 0009, 0010 and 0016, Tonal only in `src/core/theory`, Tone.js only by deep path in `src/playback/*-sounds`, one `AudioContext` created in `src/main.ts`.
- **No new packages.** If a step seems to need one, stop and ask the owner (ADR 0013).
- **No magic numbers (ADR 0023, enforced by `astrochord/no-magic-numbers`).** Every number other than `-1`, `0`, `1` and `2` gets a name next to the code that owns it (`STEPS_PER_BAR_BY_METER`, `BLOCK_VELOCITY`, `SAVE_VERSION`, …), exported only when a second module needs it, from the lowest layer that owns the concept; no global constants file. Package 3 exports the existing `SLOWEST_TEMPO` and `FASTEST_TEMPO` from `$core/time`, since the tempo slider needs them, and reuses `SEMITONES_PER_OCTAVE` and `MIDDLE_C` from `$core/theory` (the modulo-12 comparisons in Task 1 use it). Layers below never reach up for a constant: the UI reads the chord cap from `$state/progression`. CSS uses the existing custom properties (`--touch-target` for the 44 px minimum, `--radius`, `--space-s`), and the function colours join them on the app's root. A new domain-type constructor, if any, is added to the rule's list in `scripts/lint/magic-numbers.ts`.
- **Dependency inversion for the browser.** `state` never touches `localStorage` directly: it takes a `KeyValueStore`, and `src/main.ts` passes the real one.
- Middle C is C3, MIDI 60 (ADR 0011). Standard terms with a one-line hint (ADR 0012); the exact copy is under Tasks 6 and 7.
- Values: tempo `40`–`200` BPM, default `96`, slider step `1`; meters `4/4` (16 steps), `3/4` (12), `6/8` (12), default `4/4`; at most `8` chords; block velocity `0.8`; preview half a bar; storage key `'astrochord'`, `SAVE_VERSION = 1`.

## Review Focus

1. **Spelling across all 72 keys.** No chord in any key and scale shows a wrong letter (A♯ where B♭ is meant) and the page never shows `b` or `#`. Task 1 tests the 12 tonics of every scale and every chord's letters against its scale's letters; Task 7 tests the display glyphs.
2. **A saved record that is old, broken or hostile** (invalid JSON, a wrong version, a tempo of 999, an unknown scale, nine chords, a degree of 8, a store that throws as in Safari private mode). The page opens with the valid fields kept and the rest at their defaults, and never throws. Task 5 tests each case.
3. **Changing settings while the loop plays** (key, scale, meter, tempo). The highlighted chip and the sound stay in step, nothing doubles or sticks, and the beat doesn't jump. Tasks 4 and 6 test this.
4. **Editing around the sounding chord** (moving it, moving another past it, removing one before it, removing it). The sounding chord carries on unless it was removed; the highlight follows it. Tasks 4, 5 and 7 test this.
5. **The narrow phone** with every new control: 320 px wide, no horizontal scrolling, tap targets at least 44 px. Task 8 tests this with eight seventh chords and the borrowed row showing.

---

## File structure

| Path | Responsibility |
|------|----------------|
| `src/core/theory/` | Wraps Tonal: notes, scales, spelling of tonics, the chords of a scale as triads or sevenths, Roman numerals, `displayName` |
| `src/core/harmony/` | `Key`, `ChordRef`, `Chord`, harmonic function, borrowed chords, `palette`, `resolveChord` |
| `src/core/time/` | Adds `Meter`, `METERS`, `stepsPerBar`, tempo limits |
| `src/core/rhythm/` | `Pattern` gains its meter; `blockPattern(meter)` |
| `src/core/voicing/` | Close voicing of three or four notes |
| `src/core/arrangement/` | Bars of the pattern's meter; the preview lasts half a bar |
| `src/core/arrangement/` (also) | `PositionMap`, the type of a loop-position mapping |
| `src/playback/player/` | `setTempo`, and `setSequence` with a `PositionMap` |
| `src/state/progression/` | A progression of `ChordRef`s; `moveChord`; bar mappings and the position maps (`follow…`) for edits |
| `src/state/session/` | `Session` and its pure transitions: settings, progression edits, selection |
| `src/state/settings/` | `Settings`, `DEFAULT_SETTINGS`, `keyOf` |
| `src/state/saved/` | `KeyValueStore`, `SavedState`, `loadState`, `saveState` |
| `src/ui/studio.svelte.ts` | `Studio`: the session as a rune, saved on change |
| `src/ui/conductor.svelte.ts` | `Conductor`: taps, play and stop, and every change passed on to the player |
| `src/ui/KeyControls.svelte`, `TempoControl.svelte`, `MeterControl.svelte` | Key and scale pickers, tempo slider, time signature buttons |
| `src/ui/ChordPalette.svelte`, `FunctionLegend.svelte` | Diatonic and borrowed rows, triads or sevenths, function colours and hints |
| `src/ui/ProgressionStrip.svelte` | Selectable chips, move and remove actions, clear |
| `src/main.ts` | Passes the browser's `localStorage` (or `null`) to `App` |
| `tests/e2e/theory-and-keys.test.ts` | The new user flows in all six projects |

---

### Task 1: Six scales, sevenths and spelling in theory

**Files:**
- Create: `src/core/theory/{scales,spelling,chords,roman,display}.ts` and `{spelling,chords,roman,display}.test.ts`
- Delete: `src/core/theory/triads.ts`, `src/core/theory/triads.test.ts`
- Modify: `src/core/theory/{index,types}.ts`, and every caller of `Triad` and `majorTriads` (voicing, arrangement, fixtures, `ui`), so that the page still shows C major triads

**Interfaces:**
- Consumes: `NoteName`, `PitchClass`, `Midi`, `noteName`, `pitchClass`, `midi`, `Degree`, `RomanNumeral`, `ChordSymbol` (already in `$core/theory`).
- Produces (from `$core/theory`; `Triad`, `TriadQuality` and `majorTriads` are removed):
  - `type ScaleName = 'major' | 'minor' | 'dorian' | 'mixolydian' | 'lydian' | 'phrygian'` (`'minor'` is natural minor) and `SCALE_NAMES: readonly ScaleName[]` in that order.
  - `type ChordKind = 'triad' | 'seventh'`.
  - `type ChordQuality = 'major' | 'minor' | 'diminished' | 'major-seventh' | 'minor-seventh' | 'dominant-seventh' | 'half-diminished'`.
  - `type ChordNotes = readonly [NoteName, NoteName, NoteName, ...NoteName[]]`: three or four notes, root first (a tuple, so the root reads without a check under `noUncheckedIndexedAccess`).
  - `interface ScaleChord { readonly degree: Degree; readonly roman: RomanNumeral; readonly symbol: ChordSymbol; readonly quality: ChordQuality; readonly notes: ChordNotes }`.
  - `scaleChords(tonic: NoteName, scale: ScaleName, kind: ChordKind): readonly ScaleChord[]`: seven chords in degree order.
  - `tonicOf(pc: PitchClass, scale: ScaleName): NoteName`: the spelling rule under "Readings".
  - `PITCH_CLASSES: readonly PitchClass[]`: 0 to 11.
  - `displayName(text: NoteName | ChordSymbol | RomanNumeral): string`: accidentals as glyphs.

- [ ] **Step 1: Write the failing tests**

`spelling.test.ts`:
- `PITCH_CLASSES.map((pc) => tonicOf(pc, 'major'))` is `['C','Db','D','Eb','E','F','F#','G','Ab','A','Bb','B']`.
- For `'minor'`: `['C','C#','D','Eb','E','F','F#','G','G#','A','Bb','B']`.
- Dorian: `['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B']`; phrygian: `['C','C#','D','D#','E','F','F#','G','G#','A','Bb','B']`; lydian: `['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B']`; mixolydian: `['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B']`.
- For every scale, every tonic's chords use seven different letters across their roots (no A♯ next to B♭).

`chords.test.ts`, with tonic C unless stated:
- Triad symbols: major `['C','Dm','Em','F','G','Am','Bdim']`; minor `['Cm','Ddim','Eb','Fm','Gm','Ab','Bb']`; dorian `['Cm','Dm','Eb','F','Gm','Adim','Bb']`; mixolydian `['C','Dm','Edim','F','Gm','Am','Bb']`; lydian `['C','D','Em','F#dim','G','Am','Bm']`; phrygian `['Cm','Db','Eb','Fm','Gdim','Ab','Bbm']`.
- Seventh symbols in C major: `['Cmaj7','Dm7','Em7','Fmaj7','G7','Am7','Bm7b5']`; qualities `major-seventh, minor-seventh, minor-seventh, major-seventh, dominant-seventh, minor-seventh, half-diminished`.
- `G7` notes are `['G','B','D','F']`; triads have three notes, sevenths four.
- B♭ major, IV: `['Eb','G','Bb']`; F♯ major, vii°: `'E#dim'` (package 2's pins still hold).
- D♭ major's parallel minor is spelled with a double flat where theory needs one: `scaleChords('Db','minor','triad')[3].notes` is `['Gb','Bbb','Db']`.

`roman.test.ts`:
- C major triads `['I','ii','iii','IV','V','vi','vii°']`; sevenths `['Imaj7','ii7','iii7','IVmaj7','V7','vi7','viiø7']`.
- C minor triads `['i','ii°','♭III','iv','v','♭VI','♭VII']`; dorian `['i','ii','♭III','IV','v','vi°','♭VII']`; lydian `['I','II','iii','♯iv°','V','vi','vii']`; phrygian `['i','♭II','♭III','iv','v°','♭VI','♭vii']`.
- C minor sevenths: `['i7','iiø7','♭IIImaj7','iv7','v7','♭VImaj7','♭VII7']`.
- Across the octave boundary: D♭ minor's seventh-degree chord `Cb` is `♭VII` (C♭ is pitch class 11 against C's 0), and F♯ lydian's fourth-degree chord `B#dim` is `♯iv°`.

`display.test.ts`: `'Bb'` → `'B♭'`, `'F#'` → `'F♯'`, `'Bbb'` → `'B♭♭'`, `'F##'` → `'F♯♯'`, `'Bbm7b5'` → `'B♭m7♭5'`, `'Ebmaj7'` → `'E♭maj7'`, `'C'` → `'C'`, `'♭VII'` unchanged.

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run src/core/theory`. Expected: FAIL, modules not found.

- [ ] **Step 3: Implement**

- **Scales as modes of a parent major key.** Each scale is a rotation of the major scale: major 0, dorian 1, phrygian 2, lydian 3, mixolydian 4, minor 5 (a named table, `MODE_OFFSET`). The parent major tonic is the tonic transposed down by the major-scale interval of that degree (`transpose` from `@tonaljs/note`, intervals from `majorKey('C')`'s scale, or a fixed table of interval names). `scaleChords` rotates `majorKey(parent).triads` or `.chords` by the offset; the spelling then follows the parent key.
- **Quality** comes from the chord type, mapped by a named table from the symbol's suffix after the root (`''`, `'m'`, `'dim'`, `'maj7'`, `'m7'`, `'7'`, `'m7b5'`); anything else throws. Notes come from `Chord.get(symbol).notes`.
- **Roman numerals:** upper case for major, dominant-seventh and major-seventh; lower case for the rest; then the suffix (`°`, `maj7`, `7`, `ø7`). The prefix is `♭` or `♯` when the root's pitch class is a semitone below or above the major scale's note at that degree, compared modulo 12 (C♭ against C is a semitone below, not eleven above).
- **Spelling of tonics:** candidates are the natural, sharp and flat names with the pitch class (one accidental at most). Score by `Math.abs(majorKey(parent).alteration)`, then by the same for the parallel key (natural minor for major, lydian and mixolydian; major for the rest). No tie survives the second score, so there is no third rule.
- **`displayName`** replaces `#` with `♯` and `b` with `♭`, except the `b` that is the letter B: only a `b` after a note letter or another accidental, or after a digit in a chord suffix (`m7b5`), is a flat.
- Split files to keep within the lint limits; Tonal types stay inside the module.
- Update callers: the voicing and arrangement take a `ScaleChord` where they took a `Triad` (Task 3 generalises them further); `ui` builds its seven chords with `scaleChords(noteName('C'), 'major', 'triad')`, and `chordLabel` shows the symbol through `displayName` from now on.

- [ ] **Step 4: Verify and commit**

Run: `npm run check`. `src/core/theory` meets 95% lines and 90% branches; the e2e flows are unchanged.
Commit: `Spell the chords of six scales in any key`.

---

### Task 2: Harmonic function, borrowed chords and the palette

**Files:**
- Create: `src/core/harmony/{index,types,function,borrowed,palette}.ts` and `{function,borrowed,palette}.test.ts`

**Interfaces:**
- Consumes: `ScaleChord`, `ScaleName`, `ChordKind`, `NoteName`, `Degree`, `scaleChords`, `noteName` from `$core/theory`.
- Produces (`$core/harmony`):
  - `type HarmonicFunction = 'tonic' | 'subdominant' | 'dominant'`.
  - `interface Key { readonly tonic: NoteName; readonly scale: ScaleName }`.
  - `interface ChordRef { readonly degree: Degree; readonly borrowed: boolean; readonly seventh: boolean }`: what a progression stores, independent of key and scale.
  - `interface Chord extends ScaleChord { readonly ref: ChordRef; readonly harmonicFunction: HarmonicFunction }`. `ref` is always normalised, so `ref.borrowed` says whether the chord is borrowed.
  - `functionOf(ref: ChordRef, scale: ScaleName): HarmonicFunction`: by degree, with the ♭VI and ♭VII override for a ref borrowed from minor.
  - `parallelScale(scale: ScaleName): 'major' | 'minor'`.
  - `borrowedDegrees(scale: ScaleName): readonly Degree[]`: the degrees of the borrowed row, the same for triads and sevenths.
  - `resolveChord(key: Key, ref: ChordRef): Chord`: applies `normaliseRef(key.scale, ref)` first; a ref still borrowed reads the degree in the parallel scale, any other in the scale itself.
  - `normaliseRef(scale: ScaleName, ref: ChordRef): ChordRef`: a borrowed ref whose degree isn't in `borrowedDegrees(scale)` becomes `{ ...ref, borrowed: false }`; otherwise the same object.
  - `palette(key: Key, kind: ChordKind): { readonly diatonic: readonly Chord[]; readonly borrowed: readonly Chord[] }`.

- [ ] **Step 1: Write the failing tests**

- `function.test.ts`: diatonic refs of degrees 1–7 in C major give `tonic, subdominant, tonic, subdominant, dominant, tonic, dominant`; borrowed into C major, `♭III, iv, ♭VI, ♭VII` give `tonic, subdominant, subdominant, subdominant`; borrowed into C minor, `I, ii, IV, V` give `tonic, subdominant, subdominant, dominant`.
- `borrowed.test.ts`, tonic C, triads, symbols of the borrowed row:
  - major `['Eb','Fm','Ab','Bb']` with romans `['♭III','iv','♭VI','♭VII']`;
  - lydian the same four; mixolydian `['Eb','Fm','Ab']`;
  - minor `['C','Dm','F','G']`; dorian `['C','G']`; phrygian `['C','Dm','F','G']`.
  - Major with sevenths: `['Ebmaj7','Fm7','Abmaj7','Bb7']`; dorian with sevenths: `['Cmaj7','G7']`; mixolydian with sevenths: `['Ebmaj7','Fm7','Abmaj7']` (the degrees don't change with the toggle).
  - D♭ major, triads: `['Fb','Gbm','Bbb','Cb']` with romans `['♭III','iv','♭VI','♭VII']`.
  - Every borrowed chord's `ref` has `borrowed: true` and the right degree.
- `palette.test.ts`:
  - `palette({ tonic: C, scale: 'major' }, 'triad').diatonic` symbols are C major's seven, with `harmonicFunction` per degree, `ref.borrowed` false, and `ref.seventh` false.
  - With `'seventh'`, every `ref.seventh` is true.
  - `resolveChord` of `{ degree: 2, borrowed: true, seventh: false }` in C dorian gives `Dm` with `ref.borrowed` false (dorian already has it); `{ degree: 6, borrowed: true, seventh: false }` in C minor gives `Ab`, not borrowed.
  - `normaliseRef('minor', { degree: 6, borrowed: true, seventh: false })` is `{ degree: 6, borrowed: false, seventh: false }`; `normaliseRef('minor', { degree: 5, borrowed: true, … })` returns the same object.
  - `resolveChord` of `{ degree: 6, borrowed: false, seventh: false }` in B♭ major gives `Gm`; in B♭ minor, `Gb`.

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run src/core/harmony`. Expected: FAIL.

- [ ] **Step 3: Implement**

- Named tables: `FUNCTION_BY_DEGREE`, `BORROWED_FROM_MINOR_FUNCTION` (the ♭VI and ♭VII overrides), `CANDIDATE_DEGREES` (`[3, 4, 6, 7]` from minor, `[1, 2, 4, 5]` from major), and which scales have a major tonic (`major`, `lydian`, `mixolydian`).
- `borrowedDegrees` keeps the candidate degrees whose parallel **triad** differs from the scale's own triad, in degree order.

- [ ] **Step 4: Verify and commit**

Run: `npm run check`. Commit: `Add harmonic function and borrowed chords`.

---

### Task 3: Meters, the block pattern and seventh-chord voicing

**Files:**
- Modify: `src/core/time/{time,index}.ts` and `time.test.ts`; `src/core/rhythm/patterns.ts` and `patterns.test.ts`; `src/core/voicing/close.ts` and `close.test.ts`; `src/core/arrangement/arrange.ts` and `arrange.test.ts`; callers of `STEPS_PER_BAR` and `BLOCK_PATTERN` (player tests, fixtures, `ui`)

**Interfaces:**
- Consumes: `ScaleChord`, `ChordNotes` from `$core/theory` (the arrangement and voicing need only `notes` and `symbol`, so they take `Pick<ScaleChord, 'notes' | 'symbol'>`).
- Produces:
  - `$core/time`: `type Meter = '4/4' | '3/4' | '6/8'`, `METERS: readonly Meter[]`, `DEFAULT_METER: Meter = '4/4'`, `stepsPerBar(meter: Meter): StepCount` (16, 12, 12), `SLOWEST_TEMPO = 40`, `FASTEST_TEMPO = 200`, `TEMPO_STEP = 1` (`SLOWEST_TEMPO` and `FASTEST_TEMPO` already exist, unexported; export them). `STEPS_PER_BAR` is removed; `STEPS_PER_BEAT` stays 4 (a beat is a quarter note in every meter, see "Readings").
  - `$core/rhythm`: `interface Pattern { readonly name: string; readonly meter: Meter; readonly hits: readonly Hit[] }`; `blockPattern(meter: Meter): Pattern`; `BLOCK_VELOCITY = velocity(0.8)`. `BLOCK_PATTERN` is removed.
  - `$core/voicing`: `closeVoicing(chord: Pick<ScaleChord, 'notes' | 'symbol'>, range: MidiRange): readonly Midi[]`, for three or four notes.
  - `$core/arrangement`: `arrangeProgression(input: { chords: readonly Pick<ScaleChord, 'notes' | 'symbol'>[]; sound: SoundInfo; pattern: Pattern }): Sequence`, with bars of `stepsPerBar(pattern.meter)`; `previewLength(meter: Meter): StepCount` (half a bar); `arrangePreview(input: { chord: Pick<ScaleChord, 'notes' | 'symbol'>; sound: SoundInfo; meter: Meter }): Sequence`. `PREVIEW_LENGTH` is removed.
    - `type PositionMap = (position: Step) => Step | null`: maps a loop position in an old sequence to one in its replacement; `null` means no match. It lives here, beside `Sequence`, so `state` can build one and `playback` consume it.

- [ ] **Step 1: Write the failing tests**

- `time.test.ts`: `stepsPerBar` gives 16, 12, 12; `bpm(SLOWEST_TEMPO)` and `bpm(FASTEST_TEMPO)` pass, one below and above throw; `METERS` is `['4/4','3/4','6/8']`.
- `patterns.test.ts`: for each meter, `blockPattern` has one hit at step 0, of length `stepsPerBar(meter)`, velocity 0.8, and its `meter` is that meter.
- `close.test.ts`: Cmaj7 in `{36, 96}` gives `[60,64,67,71]`; G7 in `{36, 66}` gives `[55,59,62,65]`; package 2's triad cases still pass.
- `arrange.test.ts`:
  - C–F–G in 3/4 has `length` 36 and its chords start at steps 0, 12 and 24, each held 12 steps.
  - In 6/8, the same.
  - Cmaj7–G7 in 4/4 gives 8 events, 4 per bar.
  - `arrangePreview` in 3/4 has length 6; in 4/4, 8.

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run src/core`. Expected: the new tests FAIL.

- [ ] **Step 3: Implement**, and update the callers so the page still plays C major block chords in 4/4.

`stepsPerBar` reads a named table `STEPS_PER_BAR_BY_METER`. The preview's "half" is a named constant (`PREVIEW_BAR_FRACTION = 0.5`).

- [ ] **Step 4: Verify and commit**

Run: `npm run check`. Commit: `Arrange bars in three meters and voice sevenths`.

---

### Task 4: The player changes tempo and follows a moved bar

**Files:**
- Modify: `src/playback/player/{player,schedule,index}.ts`; `src/playback/fake-engine/fixtures.ts` (a meter-aware loop helper, `loopIn(meter, ...degrees)`)
- Create: `src/playback/player/player-tempo.test.ts`, and add cases to `player-edit.test.ts`

**Interfaces:**
- Consumes: `Bpm`, `Step` from `$core/time`; the fakes from `$playback/fake-engine`.
- Produces (`$playback/player`):
  - `setSequence(sequence: Sequence, follow?: PositionMap): void` (`PositionMap` from `$core/arrangement`). `follow` maps the playhead's loop position in the old sequence to its position in the new one; without it, or when it returns `null`, package 2's behaviour holds (the same position, modulo the new length). With a `follow` that returns a position, the timeline is re-based so that the loop position sounding now becomes that position, and the step under the playhead keeps its time.
  - The bar comparison counts what is left of each sounding event: two bars match only if the same pitches, velocities and sounds cover the playhead **and end at the same step**. Otherwise they are released and rejoined, so a meter change never leaves a chord ringing into the next bar or stopping short.
  - `setTempo(tempo: Bpm): void`: while playing, the next step keeps its time and every step after it follows the new tempo. Notes already handed over that start at or after now are cancelled and handed over again; the notes sounding now are released at the next step, and their remainder joins there with the new length. Stopped, it does nothing.

- [ ] **Step 1: Write the failing tests**

At 96 BPM a step is 0.15625 s; at 120 BPM, 0.125 s. Use the C–G–Am sequence of package 2's tests, `play` at `t = 10` (step 0 at 10.05). "Tick through a to b" means: set the clock every 0.025 s from a to b and `tick()` at each, as package 2's tests do.

`player-tempo.test.ts`:
- Tick through 10 to 11, then `setTempo(120)` at `t = 11`, then tick through 11 to 12.3: step 7 still starts at 11.14375, step 8 at 11.26875, step 16 (G) at 12.26875. `soundingAt(12.3)` holds G's pitches only, each once. `currentStep()` at 11.2 is 7.
- The chord sounding at 11 sounds until 11.14375, then again from 11.14375 until 12.26875; `soundingAt(12.27)` holds no C pitch that isn't in G.
- Two `setTempo` calls within one step leave one set of notes from the next step (no doubles), and the last tempo wins.
- `setTempo` while stopped does nothing; a later `play` uses the tempo it is given.
- `setTempo` before the first step: `play` at `t = 10`, `setTempo(120)` at `t = 10.01`; step 0 still starts at 10.05 and step 1 at 10.175.

`player-edit.test.ts`, new cases:
- **Removing a chord before the sounding one:** playing C–G–Am, tick through 10 to 15.5; at `t = 15.5` (step 34, Am's bar) call `setSequence(G–Am, follow)` where `follow` maps 34 to 18. Nothing is released (`soundingAt(15.51)` is Am's pitches), `currentStep()` is 18, and after ticking through to 17.6, G sounds from 17.55, where C would have been.
- **Moving the sounding chord:** playing C–G–Am, tick through 10 to 11 (step 6); `setSequence(G–C–Am, follow)` with 6 → 22: C keeps sounding, `currentStep()` is 22, and after ticking through to 12.6, Am sounds from 12.55.
- **Changing meter under a sounding chord:** C–G in 4/4, tick through 10 to 10.4 (step 2), then `setSequence(C–G in 3/4, 2 → 2)` and tick through to 12.0: `soundingAt(11.95)` is G only (C ended with the shorter bar at 11.925). In reverse, C–G in 3/4 to 4/4 at step 2: `soundingAt(12.2)` is still C.
- **`follow` returns null:** package 2's removal behaviour is unchanged.

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run src/playback/player`. Expected: the new tests FAIL.

- [ ] **Step 3: Implement**

The timeline needs an anchor that can lie before the clock's zero once the tempo slows or a bar moves, so let `Timeline` hold an anchor step and its time (or a start that may be negative, with its own type: `Seconds` stays non-negative). Keep each function within the lint limits; `schedule.ts` takes the pure time helpers.

- [ ] **Step 4: Verify and commit**

Run: `npm run check`. Commit: `Let the player change tempo and follow a moved bar`.

---

### Task 5: Progression of chord references, settings and the saved record

**Files:**
- Modify: `src/state/progression/{progression,index}.ts` and `progression.test.ts`
- Create: `src/state/settings/{index,settings}.ts` and `settings.test.ts`; `src/state/saved/{index,store,parse}.ts` and `{store,parse}.test.ts`; `src/state/session/{index,session}.ts` and `session.test.ts`

**Interfaces:**
- Consumes: `ChordRef`, `Key`, `normaliseRef` from `$core/harmony`; `PositionMap` from `$core/arrangement`; `ScaleName`, `SCALE_NAMES`, `ChordKind`, `PitchClass`, `Degree`, `tonicOf` from `$core/theory`; `Meter`, `METERS`, `Bpm`, `bpm`, `step`, `stepsPerBar`, `DEFAULT_TEMPO`, `DEFAULT_METER`, `SLOWEST_TEMPO`, `FASTEST_TEMPO`, `TEMPO_STEP` from `$core/time`.
- Produces:
  - `$state/progression`:
    - `type Progression = readonly ChordRef[]`; `MAX_CHORDS = 8`; `addChord(p, ref: ChordRef)`, `removeChord(p, index)`, `isFull(p)` as before.
    - `moveChord(p: Progression, from: number, to: number): Progression`: returns `p` itself when either index is out of range or they are equal.
    - `barAfterRemoval(bar: number, removed: number): number | null`: `null` for the removed bar, `bar - 1` after it, `bar` before it.
    - `barAfterMove(bar: number, from: number, to: number): number`: where a bar ends up after a move.
    - Position maps (`PositionMap` from `$core/arrangement`), each keeping the step within the bar: `followRemoval(removed: number, meter: Meter)`, `followMove(from: number, to: number, meter: Meter)`, and `followMeter(before: Meter, after: Meter)`, which keeps the bar and clamps the step to the new bar's last step.
  - `$state/session`:
    - `interface Session { readonly saved: SavedState; readonly selected: number | null }`; `sessionFrom(saved: SavedState): Session`.
    - Pure transitions, each returning a new `Session` (or the same object when nothing changes): `setTonic(s, pc)`, `setScale(s, scale)` (normalises every ref with `normaliseRef`), `setMeter(s, meter)`, `setTempo(s, tempo)`, `setChordKind(s, kind)`, `add(s, ref)`, `remove(s, index)`, `move(s, from, to)`, `clear(s)`, `select(s, index | null)`. `remove` and `move` keep `selected` on the same chord with `barAfterRemoval` and `barAfterMove`; `clear` sets it to `null`; `select` changes only `selected`.
  - `$state/settings`:
    - `interface Settings { readonly tonic: PitchClass; readonly scale: ScaleName; readonly meter: Meter; readonly tempo: Bpm; readonly chordKind: ChordKind }`.
    - `DEFAULT_SETTINGS`: C, `'major'`, `'4/4'`, 96, `'triad'`.
    - `keyOf(settings: Settings): Key` (spells the tonic with `tonicOf`).
  - `$state/saved`:
    - `interface KeyValueStore { getItem(key: string): string | null; setItem(key: string, value: string): void }`.
    - `interface SavedState { readonly settings: Settings; readonly progression: Progression }`.
    - `STORAGE_KEY = 'astrochord'`, `SAVE_VERSION = 1`, `DEFAULT_STATE`.
    - `parseState(json: unknown): SavedState`: field by field, keeping what is valid; every progression ref is normalised against the parsed scale with `normaliseRef`.
    - `loadState(store: KeyValueStore | null): SavedState` and `saveState(store: KeyValueStore | null, state: SavedState): void`. Neither throws.
    - The stored JSON is `{ "version": 1, "tonic": 10, "scale": "major", "meter": "4/4", "tempo": 96, "chordKind": "triad", "progression": [{ "degree": 1, "borrowed": false, "seventh": false }] }`.

- [ ] **Step 1: Write the failing tests**

- `progression.test.ts`: `moveChord([a,b,c], 0, 2)` is `[b,c,a]`; `(…, 2, 1)` is `[a,c,b]`; out of range or equal indices return the same instance; inputs are frozen. `barAfterRemoval(2, 0)` is 1, `(0, 0)` is null, `(0, 1)` is 0. `barAfterMove(0, 0, 2)` is 2, `(1, 0, 2)` is 0, `(2, 2, 1)` is 1, `(1, 2, 1)` is 2. `followRemoval(0, '4/4')` maps 34 to 18 and 6 to `null`; `followMove(0, 1, '4/4')` maps 6 to 22; `followMeter('4/4', '3/4')` maps 18 to 14 and 31 to 23; `followMeter('3/4', '4/4')` maps 14 to 18.
- `session.test.ts`: each transition's result; `setChordKind` leaves the progression unchanged; `setScale('minor')` turns a borrowed degree-6 ref into a diatonic one and keeps a borrowed degree-5 ref; `move` keeps `selected` on the moved chord; `remove` of the selected chord sets it to `null`; `clear` sets it to `null`; `select` leaves `saved` the same object.
- `settings.test.ts`: `keyOf` of tonic 10, major, is B♭ major; of tonic 8, minor, G♯ minor.
- `parse.test.ts`:
  - A full valid record round-trips through `saveState` and `loadState` with an in-memory store.
  - An empty store, invalid JSON, `null`, an array, a record with no `version`, and version 2 each give `DEFAULT_STATE`.
  - Field by field: tempo 999, tempo 96.5 (the slider steps by `TEMPO_STEP`), tempo `'fast'`, scale `'blues'`, meter `'5/4'`, tonic 12 and tonic 1.5, chordKind `'ninth'` each fall back to that field's default while the other fields are kept.
  - With scale `minor`, a ref `{ degree: 6, borrowed: true, seventh: false }` loads with `borrowed: false`.
  - Progression: an item with degree 8, a missing `seventh`, or a string is dropped; nine valid items keep the first eight; a non-array gives `[]`.
- `store.test.ts`: a store whose `getItem` throws loads `DEFAULT_STATE`; one whose `setItem` throws (a `QuotaExceededError` `DOMException`) saves without throwing; a `null` store loads the defaults and saves nothing.

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run src/state`. Expected: FAIL.

- [ ] **Step 3: Implement**, and update `ui`'s use of `addChord` to pass a `ChordRef` (`{ degree, borrowed: false, seventh: false }`).

- [ ] **Step 4: Verify and commit**

Run: `npm run check`. Commit: `Keep the settings and progression in state and save them`.

---

### Task 6: Studio, conductor and the key, scale, tempo and meter controls

**Files:**
- Create: `src/ui/studio.svelte.ts` and `studio.test.ts`; `src/ui/conductor.svelte.ts` and `conductor.test.ts`; `src/ui/{KeyControls,TempoControl,MeterControl}.svelte` and their `*.test.ts`; `src/ui/App-saved.test.ts` (`App.test.ts` is near 250 lines already)
- Modify also: `src/ui/ChordPalette.svelte` and `ProgressionStrip.svelte` (they take `Chord`s from `studio.palette` and `studio.chords`, so a tap hands `conductor.tap` a `Chord`)
- Modify: `src/ui/App.svelte` (shrinks to composition and layout), `src/ui/App.test.ts`, `src/ui/App-edit.test.ts`, `src/ui/app-fixtures.ts`, `src/main.ts`, `tests/e2e/walking-skeleton.test.ts` (the header text, if a test reads it)

**Interfaces:**
- Consumes: Tasks 1–5; `AudioLink`, `AudioRig` from `./audio-link.svelte.js`.
- Produces:
  - `class Studio` (`studio.svelte.ts`):
    - `constructor(initial: SavedState, save: (state: SavedState) => void)`.
    - One rune, `session: Session`, and derived getters `settings`, `progression`, `selected`, `key: Key`, `palette` (from `palette(key, settings.chordKind)`) and `chords: readonly Chord[]` (the progression resolved in the key).
    - Methods with the names of the `$state/session` transitions, each applying it; `save` is called once whenever the transition returns a different `saved` (so never for `select`).
  - `class Conductor` (`conductor.svelte.ts`):
    - `constructor(link: AudioLink, studio: Studio)`.
    - `playing: boolean` (a rune) and `currentBar: number | null`, read by `App`.
    - `tap(chord: Chord)`, `toggle()`, `arrangementChanged(follow?: PositionMap)`, `tempoChanged()`: the package 2 rules carry over (every tap calls `link.get()` synchronously first; `setSequence` before `preview`; only the latest tap previews; the play button follows `player.isPlaying()`).
  - `App.svelte` props: `{ connectAudio: ConnectAudio; store: KeyValueStore | null }`. `app-fixtures` gives each component test a fresh in-memory store, never the real `localStorage`. Component tests query chord names with `exact: true`, since chips and move buttons contain the same label.
  - `src/main.ts`: `store` is `window.localStorage`, or `null` if reading it throws.

Copy, exactly:
- Header line: `${displayName(tonic)} ${scaleLabel} · ${tempo} BPM · ${meter}` with the scale in lower case (`B♭ major · 96 BPM · 4/4`, `C natural minor · 120 BPM · 6/8`).
- **Key** select, labelled `Key`: twelve options in pitch-class order from C, each the tonic's `displayName` for the current scale; hint `Key: the home note the chords are built on.`
- **Scale** select, labelled `Scale`: `Major`, `Natural minor`, `Dorian`, `Mixolydian`, `Lydian`, `Phrygian`. Under it, the chosen scale's hint:
  - `Major: bright and settled.`
  - `Natural minor: darker and more serious.`
  - `Dorian: minor, with a brighter sixth note.`
  - `Mixolydian: major, with a relaxed, bluesy seventh.`
  - `Lydian: major, with a dreamy raised fourth.`
  - `Phrygian: minor, with a dark, tense second.`
- **Time signature:** a group labelled `Time signature`, three toggle buttons `4/4`, `3/4`, `6/8` with `aria-pressed`; hint `Time signature: how beats group in a bar. 4/4 counts four, 3/4 three, like a waltz, and 6/8 two groups of three.`
- **Tempo:** a range input labelled `Tempo`, from `SLOWEST_TEMPO` to `FASTEST_TEMPO`, step `TEMPO_STEP`, its value shown as `96 BPM`; hint `BPM is beats per minute: how fast the music goes.` The shown value follows `input`; the studio's tempo, the save and the player change on `change`.
- The selects and the range input are at least 44 px tall, like the buttons.

Behaviour:
- **A tap** on a palette chord: `App` calls `conductor.tap(chord)`, whose first line is `link.get()`; then, unless the progression is full, `studio.add(chord.ref)`; then, once the rig resolves, `setSequence` (reading the new progression) before `preview`, as in package 2.
- A change of key or scale while playing calls `arrangementChanged()` (the loop keeps its length, so the playhead keeps its place). The triads-or-sevenths toggle changes nothing that plays.
- A meter change while playing calls `arrangementChanged(followMeter(before, after))`.
- A tempo change while playing calls `player.setTempo`. Play and preview use the studio's tempo and meter.
- The highlight uses `stepsPerBar(meter)`.
- On start, `App` builds the studio from `loadState(store)` and saves with `saveState(store, …)`.

- [ ] **Step 1: Write the failing tests**

- `studio.test.ts` (plain runes test in the component project): each transition that changes `saved` calls `save` once with it, and `select` doesn't call it; after `setScale('minor')`, `chords` reads `Cm`; after `setTonic(10)`, `chords` reads B♭.
- `conductor.test.ts`, with the fakes and a real `Player`: a tempo change while playing calls `setTempo` (spy) and not `play`; a meter change while playing keeps `currentBar`; a key change while playing keeps `isPlaying()` true and sounds the new key's chord from the next step (`soundingAt`).
- `KeyControls.test.ts`: twelve key options, spelled `C, D♭, D, E♭, E, F, F♯, G, A♭, A, B♭, B` in major and `… C♯ … G♯ …` in natural minor; choosing an option calls back with its pitch class; the scale hint changes with the scale.
- `TempoControl.test.ts`: `input` changes the shown value without calling back; `change` calls back once with a `Bpm`; min, max and step come from `$core/time`.
- `MeterControl.test.ts`: the current meter has `aria-pressed="true"`; pressing `3/4` calls back.
- `App-saved.test.ts`: with a store holding B♭ minor, 120 BPM, 3/4 and two chords, the header reads `B♭ natural minor · 120 BPM · 3/4` and both chips show; changing the tempo writes the store; a `null` store works.

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run --project component`. Expected: FAIL.

- [ ] **Step 3: Implement.** Keep every file within 250 lines; `App.svelte` composes and lays out.

- [ ] **Step 4: Verify and commit**

Run: `npm run check && npm run test:e2e`. `src/ui` meets 80% lines and 70% branches, and the package 2 flows still pass at 320 px with the new controls.
Commit: `Add key, scale, tempo and time signature controls`.

---

### Task 7: Borrowed row, sevenths, function colours and reordering

**Files:**
- Create: `src/ui/FunctionLegend.svelte` and `FunctionLegend.test.ts`
- Modify: `src/ui/{ChordPalette,ProgressionStrip}.svelte` and their tests, `src/ui/chord-label.ts`, `src/ui/App.svelte`, `src/ui/App.test.ts` (its chip and Remove queries), `src/ui/App-edit.test.ts`, `src/ui/conductor.svelte.ts`, `tests/e2e/walking-skeleton.test.ts` (its chord pattern must not count the borrowed row; chips have their own names; Remove sits behind a selection)

**Interfaces:**
- Consumes: `Chord`, `HarmonicFunction`, `palette`, `parallelScale` (`$core/harmony`); `displayName` (`$core/theory`); `followRemoval`, `followMove` (`$state/progression`); `Studio`, `Conductor` (Task 6).
- Produces: `chordLabel(chord: Chord): string` stays `` `${displayName(symbol)} · ${roman}` `` (`B♭ · I`, `Cmaj7 · Imaj7`, `E♭ · ♭III`).

Copy, exactly:
- **Chord kind:** a group labelled `Chords`, toggle buttons `Triads` and `Sevenths` with `aria-pressed`; hint `Seventh chords add a fourth note for a richer, jazzier sound.`
- **Roman numeral hint** (replaces package 2's): `Roman numerals count the chord's step in the key: I is home; capitals are major, small letters minor, ° diminished, ø half-diminished; ♭ or ♯ means a half step lower or higher than in the major scale.`
- **Borrowed row:** heading `Borrowed chords`, hint `Borrowed: taken from the parallel minor key, the minor key on the same home note, for a change of colour.` (or `parallel major key, the major key on the same home note`, from `parallelScale`). Its buttons, and the chips of borrowed chords in the progression, have a dashed border (`data-borrowed` for tests).
- **Function legend**, one line each, with a swatch of the colour:
  - `Tonic: home, stable and resolved.`
  - `Subdominant: moving away from home.`
  - `Dominant: tension that wants to resolve home.`
- **Progression:** each chip is a button showing the chord's label, with the accessible name `${label}, chord ${n}` (so it never clashes with a palette button) and `aria-pressed` for the selection; hint `Tap a chord in your progression to move or remove it.`; with a selection, an action row of `Move earlier`, `Move later` and `Remove`, with accessible names `Move ${label} earlier`, `Move ${label} later` and `Remove ${label}, chord ${n}`; the moves are disabled at the ends. `Clear` and the full text stay.
- Colours: `--tonic: #5ec98f`, `--subdominant: #e8c25a`, `--dominant: #f07a7a` on `:root` (contrast against `--surface` `#1c2030`: 7.9, 9.5 and 6.0 to 1), set as a 4 px left border on palette buttons and chips. The function also shows as `data-function` for tests.

Behaviour:
- Tapping a palette chord adds `chord.ref` (so `seventh` and `borrowed` come from the button).
- Remove and move while playing call `arrangementChanged(followRemoval(index, meter))` or `arrangementChanged(followMove(from, to, meter))`: the sounding chord carries on, and the highlight follows it.

- [ ] **Step 1: Write the failing tests**

- `ChordPalette.test.ts`: in C major, the borrowed row shows `E♭ · ♭III`, `Fm · iv`, `A♭ · ♭VI`, `B♭ · ♭VII` under the heading; `Sevenths` relabels the diatonic row `Cmaj7 · Imaj7` … `Bm7♭5 · viiø7`; each button's `data-function` matches its degree; in C dorian the hint says "parallel major key".
- `ProgressionStrip.test.ts`: a borrowed chip has `data-borrowed`; chips are named `C · I, chord 1` and so on; tapping a chip selects it (`aria-pressed`); the action row appears; `Move … earlier` is disabled on the first chip and `Move … later` on the last; the callbacks receive the index.
- `FunctionLegend.test.ts`: the three lines of copy.
- `App-edit.test.ts`, with the fakes:
  - Playing C–G–Am with Am sounding, removing C keeps Am sounding and highlighted.
  - Moving the sounding chord to the end keeps it sounding and moves the highlight with it.
  - Tapping `Fm · iv` adds a borrowed chip with the dashed style, and `Sevenths` then `G7 · V7` adds a four-note chord (fake `played`).
  - While C–G plays, pressing `Sevenths` hands no new notes to the engine beyond the loop's own, and the chips are unchanged.

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run --project component`. Expected: FAIL.

- [ ] **Step 3: Implement.**

- [ ] **Step 4: Verify and commit**

Run: `npm run check && npm run test:e2e`. Commit: `Colour chords by function and reorder the progression`.

---

### Task 8: Browser flows, then the PR

**Files:**
- Create: `tests/e2e/theory-and-keys.test.ts`
- Modify: `tests/e2e/walking-skeleton.test.ts` (its helpers move out), `tests/e2e/helpers.ts` (shared helpers move here), `README.md`

**Interfaces:**
- Consumes: the page's copy and accessible names from Tasks 6 and 7.

- [ ] **Step 1: Write the failing browser tests**

Move the error collection and `AudioContext` counting of `walking-skeleton.test.ts` to `helpers.ts`. Every new test asserts no console or page errors. Only the tests that tap a chord or Play also assert `Sound on.` and exactly one `AudioContext`; "Keys and scales" (until it taps), "Broken save" and "Narrow phone" (if it adds chords, it taps) check what they touch.
- **Keys and scales:** choose key `B♭`: the palette shows `B♭ · I` and `E♭ · IV`. Choose `Natural minor`: the key list now has `G♯`, the palette shows `B♭m · i`, and the borrowed row shows `B♭ · I`.
- **Sevenths and borrowed:** press `Sevenths`, tap `G7 · V7` and `Fm7 · iv7`: two chips show with those labels.
- **Meter and tempo:** choose `3/4`, add two chords and press Play: within 1 s the first chip is current, within 3 s the second. Set the tempo to 120: the header reads `120 BPM`.
- **Reorder:** add `C · I`, `F · IV`, `G · V`; select the chip `G · V, chord 3`, press `Move G · V earlier` twice: the chips read `G, C, F`.
- **Saved:** set B♭, natural minor, 6/8, 120 BPM, `Sevenths` and two chords, asserting `Sound on.` and one `AudioContext`; reload: everything is as it was, `Sevenths` pressed included, and no `AudioContext` exists until a tap.
- **Broken save:** with `localStorage['astrochord'] = '{oops'` set before load, the page opens on C major with no errors.
- **Narrow phone:** at 320 × 640, with `Sevenths`, eight chords and the borrowed row, no horizontal overflow; every button, select and range input is at least 44 px tall, and every button at least 44 px wide.

- [ ] **Step 2: Run to verify they fail, then fix until they pass**

Run: `npm run test:e2e`. Expected first: FAIL only where earlier tasks left gaps; then fix the code, not the assertions. Then `npm run check && npm run test:e2e`: all pass in all six projects.

- [ ] **Step 3: Update `README.md`** (what can be tried now: any key and scale, sevenths and borrowed chords, tempo and time signature, saved between visits) and commit: `Test the theory and key flows in browsers`.

- [ ] **Step 4: Branch review** (controller)

Get a fresh reviewer (ADR 0014) to check the whole branch against this plan, the spec, ADRs 0012 and 0022 and the Review Focus, looking especially for pieces missing between tasks. Fix every finding (ADR 0017), and have the fixes re-reviewed. Tick this plan's remaining boxes in the last commit.

- [ ] **Step 5: Push and open the PR** (controller)

Run `git push -u origin v1-theory-and-keys`, and confirm that both CI jobs pass. Open the PR to `main` with the merge method **merge commit**. Its description asks the owner to try on an iPhone: picking a key and scale while the loop plays; moving the tempo slider; 3/4 and 6/8; and closing and reopening Safari to find the progression again.
