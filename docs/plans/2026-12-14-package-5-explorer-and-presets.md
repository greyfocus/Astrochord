# Package 5: Explorer and Presets Implementation Plan

> **For agentic workers:** Follow the phases in `AGENTS.md` (ADR 0014). With Claude Code, use superpowers:subagent-driven-development (or superpowers:executing-plans) to carry out this plan task by task. Steps use checkbox (`- [ ]`) syntax. Each task's commit ticks that task's boxes.

**Goal:** Learn why chords work together, and get going faster. For any chord of the progression, see where it can go next (strong, smooth or twist, each with a reason that names the notes), hear the two chords one after the other while a keyboard shows which notes stay and which move, and see how the chord is built from intervals. Read the whole progression explained chord by chord. Start from one of thirty presets in six styles, roll a random progression that stays musically sensible, roll a random voicing and pattern, and roll the arpeggiator's random notes again. Take back a progression replaced by a preset, a roll or Clear.

**Architecture:** `core/harmony` gains the rules that relate two chords: `describeMove` classifies a move from one chord to the next as data (its group, kind, cadence, and the notes that stay, leave, arrive or lie outside the key), `whereNext` applies it to every chord of the palette, `explainProgression` to every move of the loop, and `randomProgression` walks the same moves with a seeded generator. `core/theory` gains `chordTones` (the intervals of each chord quality). A new `core/presets` module holds the thirty presets as Roman-numeral references with their scale and note. `core/random` gains `pick` and `weightedPick`; `core/arrangement` takes the arpeggiator's seed as input and gains `arrangePair`. `state` gains inserting a chord after another, replacing the progression with one level of undo, rolling the chord part and the arpeggiator's seed, and saving that seed. `ui` first moves `App.svelte`'s handlers into a class and the keyboard's keys into a shared component, then gains the explorer, the explanation, the presets and the dice. Every sentence shown is built in `ui` from `core`'s data, so the rules are tested once in `core` and the copy once in `ui`. The randomness `ui` needs comes from one `Random` that `src/main.ts` seeds and hands in.

**Tech Stack:** As in package 4 (Node 24, TypeScript 6.0, Svelte 5, Vite 8, Vitest 5, Playwright 1.66, Tonal, Tone.js 15). **No new dependencies:** the rules, the intervals, the presets and the dice are our own code; the random seed in `src/main.ts` comes from the browser's `crypto.getRandomValues`.

**Spec:** `docs/specs/2026-12-13-v1-work-packages.md` (section 2, row 5), within `docs/specs/2026-12-13-astrochord-v1-design.md` (sections 5.3, 5.4, 5.5, 5.7, 5.9, 6 and 11). Decisions: ADRs 0005, 0006, 0007, 0011, 0012, 0013, 0018, 0021, 0022, 0023 and 0024. **No new ADR:** nothing here changes an architectural decision (see "Readings").

**Branch:** `v1-explorer-and-presets`, created from `main` once this plan's PR has merged.

## Preconditions

- The owner has approved this plan and answered the questions in its PR (listed under "Questions for the owner" below). The plan is written for the recommended answers; a different answer changes only the tasks named next to the question.

## Readings of the spec

The work-packages row is one line, so these choices are recorded here for the owner to confirm.

- **The explored chord** (design 5.7, "for any selected chord"): the chord selected in the progression, or, when none is, the last one. Selecting a chip already picks the bar the grids show and offers Move and Remove; it now also picks the chord the explorer talks about. With an empty progression the explorer shows only the hint `Add a chord to explore where it can go next.`
- **Moves between chords** (design 5.7, 11). One function, `describeMove(key, from, to)`, classifies every move the explorer, the explanation and the dice talk about. Its rules, the first that matches wins:
  1. *Same*: the same root and the same notes. No group.
  2. *Borrowed*: `to` is a borrowed chord. **Twist.**
  3. *Deceptive*: `from` is a dominant (degree 5, major or dominant seventh, own or borrowed) and `to` is the scale's own degree 6. **Twist**, deceptive cadence.
  4. *Home*: `to` is the scale's own degree 1 and `from` is not a tonic-function chord. **Strong**; a perfect cadence when `from` is a dominant as in rule 3, a plagal cadence when `from` is degree 4 (own or borrowed), otherwise no cadence named.
  5. *Falling fifth*: the root falls a fifth (seven semitones down, as pitch classes). **Strong.**
  6. *Shared*: the two chords share at least one note (pitch class). **Smooth.**
  7. Otherwise *step* (roots one or two semitones apart) or *leap*. No group.
  The move also lists, as spelled `NoteName`s, the notes of `to` that `from` has (*kept*, in `to`'s order), the notes of `from` that `to` lacks (*left*), the notes of `to` that `from` lacks (*arrived*), and the notes of `to` outside the key's scale (*outside*, for the borrowed reason). In C major this gives, from C: strong F; smooth Em, G, Am; twist E♭, Fm, A♭, B♭. From G: strong C (perfect cadence); smooth Dm, Em, B°; twist Am (deceptive), then the four borrowed chords. See question 2.
- **Where next?** (design 5.7): every chord of the palette in the current chord kind (triads or sevenths), diatonic then borrowed, except the explored chord itself (same degree and borrowed-ness), grouped *strong*, *smooth*, *twist* by `describeMove`, in palette order within each group. Moves with no group are left out. Each suggestion has an **Add** button, which inserts it straight after the explored chord (when the progression is not full) and plays it as the loop will voice it, and a **Hear the pair** button.
- **Adding a suggestion** inserts it after the explored chord. When a chord was selected, the new one becomes the selection, so the explorer moves on to it and a progression can be built by following suggestions. When none was, the explored chord was the last, the new one is now last, and the explorer follows it without a selection.
- **Hear the pair** (design 5.7): the explored chord, then the suggestion, each struck as one block for half a bar in the chord part's sound, in close position with voice leading (the second voiced from the first, as `voiceProgression` does), so the notes that stay are the same keys. If the loop is playing, it stops first, so the pair is heard alone. A small keyboard in the explorer then shows the pair: keys that stay, keys the first chord leaves, keys the second chord arrives on. See question 3.
- **How it's built** (design 5.7): the explored chord's function with its hint, its quality in words, and each note with its interval from the root and a one-line hint (`E: major third, 4 half steps. Gives a major chord its bright sound.`), with a small keyboard showing the chord in close position, root in octave 3, as the tap preview voices a first chord.
- **Page order** (at every size, since the page is one column): heading, Settings, Presets, chord palette, function legend, progression, progression tools (dice, Undo), How it's built, Where next?, Explain my progression, Chord part, Arpeggiator, the views, Transport.
- **At every size** the explorer is two disclosures, closed by default, like the part sections: `How C · I is built` and `Where next after C · I?` (the summaries name the explored chord). See question 4.
- **Explain my progression** (design 5.7): a disclosure, closed by default, listing each chord of the progression with its function and hint, and for every chord after the first, the move into it: its group and its reason. With two or more chords, a last line explains the move from the last chord back to the first, since the progression loops. When the progression and scale are exactly a preset's, its name, style and note head the list ("Presets get the same treatment"). See question 6.
- **Reasons** are built in `ui` from the move's data, with the notes through `displayName`. The exact sentences are in Task 9; each names the notes involved, and each standard term (perfect, plagal and deceptive cadence, borrowed) carries its plain-language hint (ADR 0012).
- **Presets** (design 5.3, 11): five per style, thirty in all, stored as `ChordRef`s with the scale they belong to, so they work in any key. Loading one replaces the progression **and sets the preset's scale**, keeping the home note: *Minor riff* (i–♭VI–♭VII–i) needs a minor scale to sound as written. The chord kind setting is left alone; each preset's references say which chords are sevenths. The table is in Task 3. See question 5.
- **The progression dice** (design 5.3): four chords, starting on the scale's own tonic chord in the current chord kind. Each next chord is drawn from the previous chord's *Where next?* suggestions, never the tonic chord again: first a group, weighted strong 4, smooth 2, twist 1 among the groups that still have a chord, then a chord of that group, each equally likely (weighting each chord instead would let the four borrowed twists fill most rolls; drawn this way, about one chord in four after the first is borrowed); the fourth is drawn only from suggestions whose move back to the tonic is strong, so the loop closes home. A test checks that such a chord exists for every key, scale and chord kind. Rolling replaces the progression and keeps the scale. See question 7.
- **The chord part dice** (design 5.4): picks a voicing and a pattern at random, always a different pair from the current one, and leaves voice leading and the sound alone.
- **Rolling the arpeggiator again** (package 4, "a way to roll again comes with package 5's dice buttons"): the arpeggiator gets a saved `seed` (default 1, what package 4 used), which the arrangement combines with each bar's index as now. In *Random* mode a **Roll again** button picks a new seed, so the random notes change and then repeat every loop, and the page still shows what will play.
- **Undo** (one level, not saved): loading a preset, rolling a progression and Clear each keep the progression, scale and selection they replaced; an **Undo** button brings them back. Any other change to the progression, the home note or the scale drops it; tempo, meter, chord kind, parts and selection keep it. See question 8.
- **Randomness** (ADR 0006.3): every random choice in `core` and `state` takes an injected `Random`. `src/main.ts` seeds one generator from `crypto.getRandomValues` and hands it to `App`, which hands it to `Studio`; tests pass `seededRandom(n)`. `core` never calls `Math.random`, and nothing else in `ui` makes randomness.
- **Saved state** (design 5.9) adds the arpeggiator's seed. The record keeps `version: 1`: a package 4 save without a seed keeps everything else and gets seed 1, so its arpeggio sounds as before. See question 9.
- **No ADR is needed.** The new modules sit in the existing layers and follow ADR 0006's import directions; randomness stays injected; the player and engine interfaces don't change (the pair is an ordinary preview).
- **Size limits.** Lint counts lines without blanks and comments: `App.svelte` counts about 210 of its 250, `conductor.svelte.ts` 163 and `studio.svelte.ts` 108. `App.svelte` gains four sections and seven handlers, so Task 6 first moves its change handlers into an `Actions` class, and the keyboard's keys into a component both keyboards share, changing no behaviour. The conductor and the studio grow in place; if either nears the limit, the implementer moves a cohesive piece out (for the conductor, its sound loading).
- **Not in this package:** a *Hear the pair* button in the explanation (the explorer has it); dice for the arpeggiator's other settings; triplet rates; undo for anything but replacing the progression.

## Questions for the owner

Asked in this plan's PR.

1. **The explorer follows the selected chord, or the last one,** and *Add* inserts a suggestion straight after it, selecting it when a chord was selected (Tasks 5, 7, 9).
2. **The rules for strong, smooth and twist** under "Readings": borrowed chords and the deceptive cadence are twists; coming home and a root falling a fifth are strong; any shared note is smooth; the rest is left out of *Where next?* (Tasks 1, 9). The alternative lists a step or a leap as a fourth group, *bold*.
3. **Hear the pair stops the loop,** then plays the two chords, half a bar each, voice-led in close position in the chord part's sound (Tasks 4, 7). The alternative plays the pair over the loop, as a tapped chord does now, where the two would clash with the bar playing.
4. **The explorer is two closed disclosures,** *How it's built* and *Where next?*, and the explanation a third, so the page stays light on a phone (Tasks 9, 10).
5. **Loading a preset sets its scale** and keeps the home note (Tasks 3, 7, 8). The alternative keeps the scale and shows only the presets written for it, which leaves Dorian, Lydian and Phrygian with few or none.
6. **The explanation includes the move from the last chord back to the first,** since the progression loops, and a preset's note when the progression is one (Tasks 1, 10).
7. **The progression dice give four chords** from I, following the suggestions (a group drawn first, strong 4, smooth 2, twist 1, then a chord in it) and ending on a chord that leads home strongly (Task 4). The alternative rolls a length from 3 to 8 too.
8. **One level of undo** after a preset, a roll or Clear (Tasks 5, 7, 8). Without it, a tap on a preset or the dice loses a hand-built progression at once.
9. **Saved records stay version 1** with the arpeggiator's seed added, so a package 4 save is kept (Task 5).
10. **The thirty presets in Task 3** (names, chords and notes). Any can be changed in review; each must stay valid in its scale (Task 3 tests this).

## Global Constraints

- Everything in the earlier packages' Global Constraints still holds: strict TypeScript, no `any`, runes only, the layers and their allowed imports, flat modules with an `index.ts` entry and `$layer/<module>` imports, pure `core`, coverage per file, browser tests in all six projects, lint limits (functions 40 lines, complexity 10, 4 parameters, nesting 3, files 250 lines), the commit rules of ADR 0009, 0010 and 0016, Tonal only in `src/core/theory`, Tone.js only by deep path in `src/playback/*-sounds`, one `AudioContext` created in `src/main.ts`.
- **No new packages.** If a step seems to need one, stop and ask the owner (ADR 0013).
- **No magic numbers (ADR 0023).** Every number other than `-1`, `0`, `1` and `2` gets a name next to the code that owns it: `FALLING_FIFTH` (7) and `STEP_LIMIT` (2, named for its meaning) in `moves.ts`; `GROUP_WEIGHTS` (strong 4, smooth 2, twist 1) and `PROGRESSION_LENGTH` (4) in `dice.ts`; `SEED_LIMIT` (the number of seeds, written as the literal `4294967296` like `UINT32_RANGE` in `random.ts`, which it replaces; `2 ** 32` would leave `32` unnamed; exported from `core/random`, since `state` needs it); the semitones of each interval in `chordTones`'s table. The preset table is data: each row's chords are a string in the table's notation (`'1 6b 7b 1'`), parsed by a helper into `ChordRef`s, because numbers in an array literal are not exempt from the rule.
- **Copy lives in `ui`.** `core` returns data (moves, tones, presets with their name and note as preset data); every sentence and hint is in a `ui` copy module (`explorer-copy.ts`, `function-copy.ts`, `preset-copy.ts`), with the exact strings below.
- **Shown equals played (ADR 0006.7).** The pair keyboard shows exactly the notes `arrangePair` hands the player; an inserted chord previews the voicing the loop will play.
- **Determinism (ADR 0006.3).** `core`'s and `state`'s random choices take a `Random`; only `src/main.ts` creates entropy.
- Middle C is C3, MIDI 60 (ADR 0011). Standard terms with a one-line hint (ADR 0012).
- Values: move groups `strong`, `smooth`, `twist`; dice group weights 4, 2, 1; progression dice length 4; arpeggiator default seed 1 (`ARP_SEED`, kept as the default); seeds are integers from 0 to 2³² − 1; preset styles `pop`, `rock`, `jazz`, `soul`, `lofi`, `edm`, shown as `Pop`, `Rock`, `Jazz`, `Soul/R&B`, `Lo-fi`, `EDM`.

## Review Focus

1. **The rules.** For every key, scale and chord kind, *Where next?* never lists the explored chord or a chord twice, and every reason names correctly spelled notes (`B♭`, `F♭`, never `A#` in D♭ major). Task 1 tests every key; Task 9 tests the sentences.
2. **Shown equals played for the pair.** The pair keyboard's marks equal the fake engine's notes for the pair, and an inserted chord's preview equals its voicing in the loop. Tasks 7 and 9 test this.
3. **Replacing while the loop plays** (preset, dice, undo, insert): the beat doesn't jump, nothing sticks, an insert before the playing bar keeps the same chord under the playhead, and Hear the pair stops the loop cleanly. Tasks 7 and 11 test this.
4. **Determinism.** The same seed gives the same dice; nothing in `core` or `state` draws randomness on its own. Tasks 4, 5 and 7 test this.
5. **The phone.** At 320 px with every disclosure open, nothing scrolls the page sideways, every control is at least 44 px, and every new section (presets, explorer, explanation) starts closed. Task 11 tests this.
6. **Saved records** from package 4 (no seed) or with a bad seed open with the rest kept. Task 5 tests this.

---

## File structure

| Path | Responsibility |
|------|----------------|
| `src/core/harmony/moves.ts` | New: `MoveGroup`, `MoveKind`, `Cadence`, `Move`, `describeMove` |
| `src/core/harmony/next.ts` | New: `whereNext`, `explainProgression` |
| `src/core/harmony/dice.ts` | New: `randomProgression` |
| `src/core/theory/tones.ts` | New: `IntervalName`, `ChordTone`, `chordTones` |
| `src/core/presets/` | New: `PresetStyle`, `Preset`, `PRESETS`, `presetsOf`, `matchPreset` |
| `src/core/random/` | Adds `pick`, `weightedPick`, `SEED_LIMIT` |
| `src/core/arrangement/` | `ArpPartInput.seed`; `arrangePair` |
| `src/state/progression/` | Adds `insertChord`, `barAfterInsert`, `followInsert` |
| `src/state/parts/` | `ArpPartSettings.seed`; `rollChordPart`, `rollArpSeed` |
| `src/state/session/` | `Session.undo`; `insert`, `replaceProgression`, `undo`; `clear` keeps an undo point |
| `src/state/saved/parse-parts.ts` | Reads the seed |
| `src/ui/actions.ts` | New: `App.svelte`'s change handlers, moved out |
| `src/ui/KeyRow.svelte` | New: the keys both keyboards draw |
| `src/ui/studio.svelte.ts`, `src/ui/conductor.svelte.ts` | The explored chord, suggestions, explanation, preset match; insert, hear the pair, presets, dice, undo |
| `src/ui/Explorer.svelte`, `ChordBuild.svelte`, `WhereNext.svelte`, `ChordKeyboard.svelte` | The explorer |
| `src/ui/Explanation.svelte` | Explain my progression |
| `src/ui/Presets.svelte`, `ProgressionTools.svelte` | Presets, the progression dice, Undo |
| `src/ui/explorer-copy.ts`, `function-copy.ts`, `preset-copy.ts` | The sentences and hints |
| `src/main.ts` | Seeds the `Random` and passes it to `App` |
| Also modified | `src/ui/App.svelte`, `Keyboard.svelte`, `ChordPartControls.svelte`, `ArpControls.svelte`, `ProgressionStrip.svelte`, `FunctionLegend.svelte`, `part-copy.ts`; `src/playback/fake-engine/fixtures.ts`; `src/core/arpeggio/arpeggiate.ts`; `README.md` |
| `tests/e2e/explorer-and-presets.test.ts` | The new user flows in all six projects |

---

### Task 1: Moves between chords, where next, and the explanation

**Files:**
- Create: `src/core/harmony/{moves,next}.ts` and `{moves,next}.test.ts`
- Modify: `src/core/harmony/index.ts`

**Interfaces:**
- Consumes: `Chord`, `Key`, `palette` (own module); `NoteName`, `ChordKind`, `pitchClass`, `scaleChords`, `SEMITONES_PER_OCTAVE` (`$core/theory`).
- Produces (`$core/harmony`):
  - `type MoveGroup = 'strong' | 'smooth' | 'twist'`; `MOVE_GROUPS` in that order.
  - `type MoveKind = 'same' | 'borrowed' | 'deceptive' | 'home' | 'falling-fifth' | 'shared' | 'step' | 'leap'`.
  - `type Cadence = 'perfect' | 'plagal' | 'deceptive'`.
  - `interface Move { readonly from: Chord; readonly to: Chord; readonly group: MoveGroup | null; readonly kind: MoveKind; readonly cadence: Cadence | null; readonly kept: readonly NoteName[]; readonly left: readonly NoteName[]; readonly arrived: readonly NoteName[]; readonly outside: readonly NoteName[] }`.
  - `describeMove(key: Key, from: Chord, to: Chord): Move`, by the rules under "Readings". The key's scale notes (for `outside`) are the pitch classes of the roots of `scaleChords(key.tonic, key.scale, 'triad')`. `palette` and `resolveChord` are slow by comparison (about 1.8 ms and 0.4 ms each), so `describeMove` is a thin wrapper: an internal `classify(scaleNotes, from, to)` does the work, and `whereNext`, `explainProgression` and `randomProgression` compute the scale notes once per call and call `classify` directly; `whereNext` calls `palette` once.
  - `whereNext(key: Key, from: Chord, kind: ChordKind): Readonly<Record<MoveGroup, readonly Move[]>>`.
  - `interface Explanation { readonly into: readonly (Move | null)[]; readonly back: Move | null }`: `into[i]` is the move from chord `i − 1` to chord `i` (`null` for the first); `back` is the move from the last chord to the first, `null` with fewer than two chords. `explainProgression(key: Key, chords: readonly Chord[]): Explanation`.

- [x] **Step 1: Write the failing tests**

C major triads unless stated; symbols as Tonal spells them (`Eb`, `Bdim`).
- `whereNext` from C: strong `[F]`; smooth `[Em, G, Am]`; twist `[Eb, Fm, Ab, Bb]`. From G: strong `[C]`; smooth `[Dm, Em, Bdim]`; twist `[Am, Eb, Fm, Ab, Bb]`. From Dm: strong `[C, G]`; smooth `[F, Am, Bdim]`.
- Sevenths from Cmaj7: strong `[Fmaj7]`; smooth `[Dm7, Em7, G7, Am7, Bm7b5]`; twist `[Ebmaj7, Fm7, Abmaj7, Bb7]`.
- A minor triads from F: strong `[]`; smooth `[Am, Bdim, C, Dm]`; twist `[A, Bm, D, E]`.
- `describeMove`: G→C is `home`, cadence `perfect`, kept `[G]`, left `[B, D]`, arrived `[C, E]`, outside `[]`. G7→Cmaj7 keeps `[G, B]`, left `[D, F]`, arrived `[C, E]`. F→C and borrowed Fm→C are `home`, `plagal`. Borrowed B♭→C is `home` with no cadence and nothing kept. G→Am is `twist`, `deceptive`, cadence `deceptive`. C→F is `falling-fifth`. C→Am is `shared`, kept `[C, E]`. C→Fm is `borrowed`, outside `[Ab]`; C→E♭ outside `[Eb, Bb]`; in A minor, Am→E (borrowed V) outside `[G#]` and E→Am `home`, `perfect`. C→Dm and C→Bdim are `step` with no group; borrowed B♭→Em is `leap`; C→C is `same`.
- `explainProgression` for C–Am–F–G: `into` kinds `[null, shared, shared, step]`; `back` is G→C, `home`, `perfect`. One chord: `into` `[null]`, `back` `null`. None: `into` `[]`, `back` `null`.
- For every scale, every tonic and both kinds (one `it.each` case per scale and kind, so each stays well inside the 5 s timeout), from every palette chord: no suggestion has the explored chord's degree and borrowed-ness, no palette chord appears twice across the groups, and each suggestion's `group` is the group it is listed under.

- [x] **Step 2: Run to verify they fail**

Run: `npx vitest run src/core/harmony`. Expected: FAIL.

- [x] **Step 3: Implement.** The rules are small predicates tried in order (a table of `[test, kind, group]` keeps `describeMove` under the complexity limit); pitch-class arithmetic uses `SEMITONES_PER_OCTAVE`.

- [x] **Step 4: Verify and commit**

Run: `npm run check`. Commit: `Classify the moves between chords`.

---

### Task 2: The intervals of a chord

**Files:**
- Create: `src/core/theory/tones.ts` and `tones.test.ts`
- Modify: `src/core/theory/index.ts`

**Interfaces:**
- Produces (`$core/theory`): `type IntervalName = 'root' | 'minor-third' | 'major-third' | 'diminished-fifth' | 'perfect-fifth' | 'minor-seventh' | 'major-seventh'`; `interface ChordTone { readonly note: NoteName; readonly interval: IntervalName; readonly semitones: number }`; `chordTones(chord: ScaleChord): readonly ChordTone[]`, one per note, root first, from a table of the intervals of each `ChordQuality` and a table of each interval's semitones.

- [x] **Step 1: Write the failing tests**

- C: `C root 0`, `E major-third 4`, `G perfect-fifth 7`. Bdim: `B root`, `D minor-third 3`, `F diminished-fifth 6`. G7: adds `F minor-seventh 10`. Cmaj7: `B major-seventh 11`. Bm7b5: `B`, `D minor-third`, `F diminished-fifth`, `A minor-seventh`.
- For every chord of every scale, tonic and kind: the tones' notes are the chord's notes, and each tone's semitones equal its pitch class minus the root's, modulo 12.

- [x] **Step 2: Run to verify they fail**

Run: `npx vitest run src/core/theory`. Expected: FAIL.

- [x] **Step 3: Implement.**

- [x] **Step 4: Verify and commit**

Run: `npm run check`. Commit: `Name the intervals that build each chord`.

---

### Task 3: Thirty presets in six styles

**Files:**
- Create: `src/core/presets/{index,presets,table}.ts` and `{presets,table}.test.ts`

**Interfaces:**
- Consumes: `ChordRef`, `normaliseRef` (`$core/harmony`); `ScaleName`, `Degree` (`$core/theory`).
- Produces (`$core/presets`):
  - `type PresetStyle = 'pop' | 'rock' | 'jazz' | 'soul' | 'lofi' | 'edm'`; `PRESET_STYLES` in that order.
  - `interface Preset { readonly id: string; readonly style: PresetStyle; readonly name: string; readonly scale: ScaleName; readonly chords: readonly ChordRef[]; readonly note: string }`.
  - `PRESETS: readonly Preset[]` in the table's order; `presetsOf(style): readonly Preset[]`; `matchPreset(scale: ScaleName, progression: readonly ChordRef[]): Preset | null`, the preset with exactly that scale and those references.

The presets (degrees in the preset's scale; `b` marks a borrowed chord; all triads or all sevenths as the style says):

| Style | id, name | Scale | Chords (numerals in C) | Note |
|---|---|---|---|---|
| Pop, triads | `axis`, Axis | major | 1 5 6 4 (I V vi IV) | The loop behind countless pop songs: home, lift, a touch of sadness, then lift again. |
| | `fifties`, Fifties | major | 1 6 4 5 (I vi IV V) | The doo-wop loop: each chord leans into the next, and V pulls back home. |
| | `sensitive`, Sensitive | major | 6 4 1 5 (vi IV I V) | The same four chords as Axis, started on the minor one: wistful rather than bright. |
| | `singalong`, Singalong | major | 1 4 6 5 (I IV vi V) | Away, a soft minor turn, then tension that wants home: easy to sing over. |
| | `canon`, Canon | major | 1 5 6 3 4 1 4 5 (I V vi iii IV I IV V) | Pachelbel's eight-chord loop: falling and rising by turns, then IV–V leads home. |
| Rock, triads | `mixolydian-rock`, Mixolydian rock | mixolydian | 1 7 4 1 (I ♭VII IV I) | The flat seventh chord gives a loose, open, classic-rock swagger. |
| | `three-chords`, Three chords | major | 1 4 5 4 (I IV V IV) | The key's three main chords: the backbone of rock and roll. |
| | `minor-riff`, Minor riff | minor | 1 6 7 1 (i ♭VI ♭VII i) | Two major chords climb back to a minor home: dark and heroic. |
| | `borrowed-climb`, Borrowed climb | major | 1 6b 7b 1 (I ♭VI ♭VII I) | Two chords borrowed from minor climb back to a bright home: a big finish. |
| | `garage`, Garage | major | 1 3b 4 1 (I ♭III IV I) | The borrowed ♭III gives a gritty, bluesy edge. |
| Jazz, sevenths | `two-five-one`, ii–V–I | major | 2 5 1 (ii7 V7 Imaj7) | The backbone of jazz: each root falls a fifth, landing home. |
| | `turnaround`, Turnaround | major | 1 6 2 5 (Imaj7 vi7 ii7 V7) | Home, then three falling fifths that lead straight back to it. |
| | `minor-two-five-one`, Minor ii–V–i | minor | 2 5b 1 (iiø7 V7 i7) | The minor ii–V–i, with V borrowed from major for a stronger pull home. |
| | `circle`, Circle | major | 3 6 2 5 1 (iii7 vi7 ii7 V7 Imaj7) | Every root falls a fifth on its way home. |
| | `modal-vamp`, Modal vamp | dorian | 1 4 (i7 IV7) | Two Dorian chords; the major IV gives the minor home its lift. |
| Soul/R&B | `neo-soul-walk`, Neo-soul walk | major, sevenths | 4 3 2 1 (IVmaj7 iii7 ii7 Imaj7) | A gentle walk down the scale, each chord a lush seventh. |
| | `minor-groove`, Minor groove | minor, sevenths | 1 4 (i7 iv7) | Two minor sevenths trading places: a slow, steady groove. |
| | `gospel`, Gospel | major, triads | 1 4 4b 1 (I IV iv I) | The minor iv just before home: a warm, churchy sigh. |
| | `back-door`, Back door | major, sevenths | 4 7b 1 (IVmaj7 ♭VII7 Imaj7) | ♭VII7, borrowed from minor, slips home by the back door. |
| | `sway`, Sway | major, sevenths | 1 2 3 2 (Imaj7 ii7 iii7 ii7) | Rocking gently up and down the scale. |
| Lo-fi, sevenths | `late-night`, Late night | major | 2 5 1 6 (ii7 V7 Imaj7 vi7) | A ii–V–I that drifts on to a minor seventh instead of resting. |
| | `rainy`, Rainy | minor | 1 4 7 3 (i7 iv7 ♭VII7 ♭IIImaj7) | Roots fall by fifths from the minor home to its bright relative major. |
| | `nostalgia`, Nostalgia | major | 1 6 4 4b (Imaj7 vi7 IVmaj7 iv7) | Ends on a borrowed minor iv for a wistful, nostalgic sigh. |
| | `float`, Float | lydian | 1 2 (Imaj7 II7) | Lydian's major II gives a dreamy, floating lift. |
| | `drift`, Drift | dorian | 1 2 (i7 ii7) | Two neighbouring minor sevenths: a hazy, unresolved sway. |
| EDM, triads | `anthem`, Anthem | minor | 1 6 3 7 (i ♭VI ♭III ♭VII) | Minor but soaring: three bright major chords around a minor home. |
| | `drop`, Drop | minor | 1 7 6 7 (i ♭VII ♭VI ♭VII) | Rocking between two major chords keeps the tension up for the drop. |
| | `build`, Build | minor | 1 4 6 7 (i iv ♭VI ♭VII) | Climbing chord by chord towards the drop. |
| | `euphoric`, Euphoric | major | 4 5 6 1 (IV V vi I) | Starting away from home makes arriving there feel euphoric. |
| | `dark`, Dark | phrygian | 1 2 (i ♭II) | One half step up and back: Phrygian's darkest move. |

- [x] **Step 1: Write the failing tests**

- `table.test.ts`: the parser reads `'1 6b 7b 1'` as four refs and throws a `RangeError` for `'8'`, `'0'`, `'1c'` and `''`; 30 presets, five per style, in `PRESET_STYLES` order; ids unique; names and notes non-empty; 1 to 8 chords each (`MAX_CHORDS` is in `state`, so the test repeats 8 with a comment); every reference is unchanged by `normaliseRef(preset.scale, ref)`; no two presets have the same scale and chords; the jazz and lo-fi presets are all sevenths, the pop, rock and EDM ones all triads.
- `presets.test.ts`: resolved in C (with `resolveChord` from `$core/harmony`), the numerals of `axis` are `I V vi IV`, `minor-two-five-one` `iiø7 V7 i7`, `borrowed-climb` `I ♭VI ♭VII I`, `back-door` `IVmaj7 ♭VII7 Imaj7`, `dark` `i ♭II`, `float` `Imaj7 II7`; `presetsOf('jazz')` lists the five in order; `matchPreset('major', axis's chords)` is `axis`, the same chords in `minor` give `null`, and a reordered axis gives `null`.

- [x] **Step 2: Run to verify they fail**

Run: `npx vitest run src/core/presets`. Expected: FAIL.

- [x] **Step 3: Implement.** The table is data in `table.ts`: each row's chords are a string in the table's notation (`'1 6b 7b 1'`, degrees separated by spaces, `b` marking a borrowed chord), and a helper parses it with the row's seventh flag into `ChordRef`s, throwing a `RangeError` on anything but a degree 1 to 7 with an optional `b`; the helper is exported from `table.ts` (not from the module entry) so its test can reach the throw. Rows are compact tuples grouped by style (`['axis', 'Axis', 'major', '1 5 6 4', note]`), with the seventh flag given once per style group and overridden per row where Soul/R&B mixes them, so the file stays under 250 lines; if it doesn't, split the table across two files by style. `presets.ts` holds the look-ups.

- [x] **Step 4: Verify and commit**

Run: `npm run check`. Commit: `Add thirty presets in six styles`.

---

### Task 4: Random picks, the progression dice, the arpeggiator's seed and the pair

**Files:**
- Modify: `src/core/random/{random,index}.ts` and `random.test.ts`; `src/core/arrangement/{arrange,index}.ts` and `arrange.test.ts`; `src/core/arpeggio/arpeggiate.ts` (`ARP_SEED`'s comment: now the default seed); every caller that builds an `ArpPartInput`, which adds `seed: ARP_SEED`: `src/ui/studio.svelte.ts` (`arrange()`, until Task 7 passes the saved seed), `src/playback/fake-engine/fixtures.ts` (`loopWithArp`), and the tests `src/playback/player/player-shown.test.ts`, `src/core/arrangement/damper.test.ts`, `src/core/readout/grid.test.ts` (find them all with `grep -rn "settings:" src | grep -i arp`)
- Create: `src/core/harmony/dice.ts` and `dice.test.ts`; modify `src/core/harmony/index.ts` (exports `randomProgression`)

**Interfaces:**
- Produces:
  - `$core/random`: `pick<T>(random: Random, items: readonly T[]): T`; `weightedPick<T>(random: Random, items: readonly T[], weight: (item: T) => number): T`, each item drawn with a chance proportional to its weight; both throw a `RangeError` for no items (or a total weight of 0). `SEED_LIMIT = 4294967296`, the number of seeds (`UINT32_RANGE` becomes this export; the literal, since `2 ** 32` would leave `32` unnamed).
  - `$core/harmony`: `randomProgression(key: Key, kind: ChordKind, random: Random): readonly ChordRef[]`, as under "Readings".
  - `$core/arrangement`: `ArpPartInput` gains `seed: number`; each bar's generator is `seededRandom(seed + bar)` (with seed 1 this is what package 4 played). `arrangePair(input: { first: readonly VoicedNote[]; second: readonly VoicedNote[]; sound: SoundInfo; meter: Meter }): Sequence`: the first chord's notes at step 0 and the second's at `previewLength(meter)`, each lasting `previewLength(meter)`, velocity `BLOCK_VELOCITY`, part `chords`; length one bar.

- [x] **Step 1: Write the failing tests**

- `random.test.ts`: `pick` with a generator returning 0, 0.5 and 0.99 picks the first, middle and last of three; `weightedPick` with weights 3 and 1 picks the first for 0.7 and the second for 0.8; both throw on `[]`, `weightedPick` on all-zero weights.
- `dice.test.ts`: the same seed gives the same progression; for every scale, tonic and kind (one `it.each` case per scale and kind), with seeds 1 to 3: four refs; the first is `{ degree: 1, borrowed: false, seventh }` for the kind; no ref repeats the one before it; refs 2 to 4 are never the first; every move into refs 2 to 4 (by `describeMove` on the resolved chords) has a group; the move from ref 4 back to ref 1 is strong; every ref is unchanged by `normaliseRef`. Over seeds 1 to 200 in C major triads: at least five distinct progressions, some with a borrowed chord, and fewer than a third of the 600 chords after the first borrowed (about 23% is expected). Exhaustively, without dice: for every key, scale and kind, from every non-tonic palette chord, some non-tonic *Where next?* suggestion moves strongly back to the tonic chord.
- `arrange.test.ts`: with `seed: 1` the arpeggio equals the package 4 arrangement's (fixture kept); with `seed: 2`, a *Random* bar differs and two arrangements with seed 2 are equal. `arrangePair` for G3 B3 D4 then G3 C4 E4 in 4/4: six events, three at step 0 and three at step 8, each of length 8; the sequence is 16 steps long.

- [x] **Step 2: Run to verify they fail**

Run: `npx vitest run src/core`. Expected: FAIL.

- [x] **Step 3: Implement.** `dice.ts` adds no throw of its own: an empty choice is `weightedPick`'s or `pick`'s `RangeError`.

- [x] **Step 4: Verify and commit**

Run: `npm run check`. Commit: `Roll progressions and seed the arpeggiator`.

---

### Task 5: Inserting, replacing with undo, and the rolls in state

**Files:**
- Modify: `src/state/progression/{progression,index}.ts` and its tests; `src/state/parts/{parts,index}.ts` and `parts.test.ts` (it compares `DEFAULT_PARTS` whole); `src/state/session/{session,index}.ts` and `session.test.ts` (its `toEqual` on a fresh session gains `undo: null`); `src/state/saved/parse-parts.ts` and `parse-parts.test.ts` (its field table gains `seed`)
- Create: `src/state/parts/rolls.ts` and `rolls.test.ts`; `src/state/session/session-undo.test.ts` (the new session cases, keeping each test file focused; the 250-line limit applies to tests too)

**Interfaces:**
- Produces:
  - `$state/progression`: `insertChord(progression, index, ref)`: the ref at `index` (0 to the length); the same progression when full or the index is not a whole number in range. `barAfterInsert(bar, index)`: `bar` below `index` stays, the rest move up one. `followInsert(index, meter): PositionMap`, the step in the bar kept, as the other follows are.
  - `$state/parts`: `ArpPartSettings.seed: number`; `DEFAULT_PARTS.arp.seed` is `ARP_SEED`. `rollChordPart(settings: ChordPartSettings, random: Random): Partial<ChordPartSettings>` gives a `voicing` and `pattern` drawn with `pick` from every pair except the current one (17 pairs). `rollArpSeed(seed: number, random: Random): number` gives an integer from 0 to `SEED_LIMIT − 1` other than `seed`.
  - `$state/session`: `interface UndoPoint { readonly scale: ScaleName; readonly progression: Progression; readonly selected: number | null }`; `Session.undo: UndoPoint | null` (`null` from `sessionFrom`). `insert(session, index, ref)`: inserts; the selection becomes `index` when one was set. `replaceProgression(session, progression, scale?)`: sets both, clears the selection and keeps an undo point. When the scale (if given) is the current one and the refs equal the current ones by value (degree, borrowed and seventh, in order), it returns the same session, even if a chord is selected: clearing the selection alone is not a replacement. `clear` keeps an undo point too. `undo(session)`: restores the point and drops it; the same session without one. `add`, `insert`, `remove`, `move`, `setTonic` and `setScale` drop the undo point when they change something; the other transitions keep it.
  - `parse-parts.ts`: `seed` is kept when it is an integer from 0 to `SEED_LIMIT − 1`, else `ARP_SEED`.

- [x] **Step 1: Write the failing tests**

- Progression: inserting at 0, in the middle and at the end; into a full progression or at `-1`, `1.5` or past the end gives the same array. `barAfterInsert(3, 1)` is 4, `(0, 1)` 0. `followInsert(1, '4/4')` maps step 21 (bar 1, step 5) to 37.
- Rolls: with `seededRandom(1)`, `rollChordPart` never returns the current pair over 100 draws and returns every other pair at least once over 1000; `rollArpSeed` never returns the current seed, always an integer in range.
- Session: the transitions above, each case once, including undo after `clear` restoring the selection, undo after a preset restoring the scale, and `replaceProgression` with equal refs (new objects) giving the same session; `setTempo` and `select` keep the undo point; `add` drops it.
- Saved: a package 4 record without `seed` keeps its arpeggiator settings and gets seed 1; seeds `-1`, `1.5`, `2 ** 32` and `"7"` give 1; `123` is kept.

- [x] **Step 2: Run to verify they fail**

Run: `npx vitest run src/state`. Expected: FAIL.

- [x] **Step 3: Implement.**

- [x] **Step 4: Verify and commit**

Run: `npm run check`. Commit: `Insert chords, replace with undo, and roll parts`.

---

### Task 6: Split the app's actions and the keys

No behaviour changes; the existing tests pass unchanged, apart from imports.

**Files:**
- Create: `src/ui/actions.ts`, `src/ui/KeyRow.svelte`
- Modify: `src/ui/App.svelte`, `src/ui/Keyboard.svelte`

**Interfaces:**
- `Actions` (`actions.ts`, plain TypeScript): built with the studio and the conductor; one method per handler now in `App.svelte` (`changeTonic`, `changeScale`, `changeMeter`, `changeTempo`, `clear`, `remove`, `move`, `changeChordPart`, `changeArp`, `select`, `changeKind`, `tap`, `toggle`), each with the same "notify only when changed" rule. `App.svelte` keeps the layout, the status text and the animation-frame effect.
- `KeyRow.svelte`: props `range`, `marks` (per pitch: lit parts, outline) and `label` (the accessible name of its `role="group"` element: `Keyboard` or `Keyboard, N notes sounding` from `Keyboard.svelte`); draws `keyShapes(range)` with, per key, `data-lit` and `data-outline`. The `.key` styles move into it, keeping the `key` class (Task 9 adds `data-pair` and its styles); `Keyboard.svelte` keeps its heading, frame and labels and computes its marks as now.

- [x] **Step 1: Run the tests before moving anything:** `npx vitest run --project component`. Expected: PASS.
- [x] **Step 2: Move the code,** then `npm run fix`.
- [x] **Step 3: Verify and commit**

Run: `npm run check && npm run test:e2e`. Expected: PASS with no test changed apart from imports. Commit: `Split the app's actions and the keys`.

---

### Task 7: The studio and the conductor gain the new actions

**Files:**
- Modify: `src/ui/studio.svelte.ts`, `src/ui/conductor.svelte.ts`, `src/ui/actions.ts`, `src/ui/App.svelte` (a `random` prop), `src/main.ts`, and everything that builds a `Studio` or renders `App`: `src/ui/app-fixtures.ts`, `src/ui/views-fixtures.ts`, `src/ui/studio.test.ts`, `src/ui/conductor.test.ts`, `src/ui/conductor-loading.test.ts`, `src/ui/dead-audio.test.ts` (find the rest with `grep -rln "new Studio\|render(App" src`)
- Create: `src/ui/studio-explore.test.ts`, `src/ui/conductor-explore.test.ts` (new files, since `studio.test.ts` and the conductor tests are near the 250-line limit, which applies to tests too)

**Interfaces:**
- `Studio`'s constructor gains `random: Random` (its fourth parameter). New derived values: `exploredIndex: number | null` (the selection, else the last index, else `null`); `explored: Chord | null`; `next` (`whereNext` for the explored chord in the setting's chord kind, empty groups when none); `explanation` (`explainProgression`); `preset` (`matchPreset(scale, progression)`); `canUndo`; `builtVoicing` (`closeVoicing(explored, chordSound.range)`, empty when none). New methods: `insertAfterExplored(ref): number | null` (the inserted index); `pairVoicings(to: Chord)` (`voiceProgression([explored, to], { style: 'close', voiceLeading: true, range: chordSound.range })`); `loadPreset(preset)`; `rollProgression()` (`randomProgression` with the studio's `random`); `rollChordPart()`; `rollArpSeed()`; `undo()`. `loadPreset`, `rollProgression`, `rollChordPart`, `rollArpSeed` and `undo` return whether the saved state changed, as the existing methods do; `insertAfterExplored` returns the inserted index, or `null` when nothing was inserted; `pairVoicings` returns the two voicings (empty when nothing is explored). `arrange()` now passes `seed: parts.arp.seed`.
- `Conductor`: `tap` and `insert` share one private helper for "change the progression, then preview a chord". `insert(ref)`: calls `link.get()` first (iOS unlocks audio only inside the tap's handler), calls `studio.insertAfterExplored(ref)`; when it inserted, calls `arrangementChanged(followInsert(index, meter))` at once (synchronously, so follow maps compose in the order the edits happened), takes a new tap ticket and a new pair ticket, and reads the inserted chord's voicing from `studio.voicings[index]` and the chord sound now ("Read now", as `tap` does). Its continuation, after the sounds load, does what `tap`'s does: returns if `rig !== link.rig`; stops the player on a failed load; calls `swap(rig)`, which takes over any swap still waiting for a sound (so a later `setSequence` cannot cancel the preview); then, only if its tap ticket is still current, stops a pair that may still sound and previews; and refreshes `playing`. `hearPair(to: Chord)`: calls `link.get()` first, reads `studio.pairVoicings(to)`, the chord part's sound and the meter at once and returns the voicings, so the explorer shows exactly what is handed over (also when sound failed: the status line already says so, and the pair still explains the move); takes a new pair ticket and bumps `latestPlay` and `latestTap`, so a Play, tap or insert still waiting for sounds neither starts over the pair nor stops it. Its continuation, after that sound loads: does nothing if `rig !== link.rig`, if the load failed (the loop, if any, is left alone) or if its pair ticket is no longer current; otherwise calls `stopPlayer(rig)` (which stops and releases whatever still sounds, a running loop or an earlier pair alike, and refreshes `playing`, so Stop turns back into Play at once), previews `arrangePair` of what it read, and records that a pair may still sound. `tap`, `insert` and Play (`toggle` when it starts) take a new pair ticket when called, so a pair still waiting for its sound never sounds after them; in their continuations, just before they hand notes to the player and only when they do (a skipped preview stops nothing), they stop a pair that may still sound (`rig.player.stop()` when no loop runs), so its second chord never lands over them. The record of a pair is dropped when it is stopped.
- `Actions` gains `insert`, `hearPair`, `loadPreset`, `rollProgression`, `rollChordPart`, `rollArpSeed` and `undo`; replacing the progression and undo call `conductor.arrangementChanged()`, the part rolls `conductor.partsChanged()`.
- `src/main.ts`: `const random = seededRandom(freshSeed())`, where `freshSeed` reads one value from `crypto.getRandomValues(new Uint32Array(1))`; `App` gets `random`.

- [x] **Step 1: Write the failing tests**

- Studio: `exploredIndex` follows the selection and else the last chord; `next` from G in C major has strong `[C]`; inserting after the selected chord selects the new one; without a selection it appends; `loadPreset(minor-riff)` sets the scale to `minor` and `preset` is that preset until a chord is added; `rollProgression` with `seededRandom(1)` gives four chords and the same four for a fresh studio with the same seed; `undo` restores; `pairVoicings(C)` from G gives G3 B3 D4 then G3 C4 E4; `builtVoicing` for G7 is G3 B3 D4 F4; `explanation` for C–Am–F–G has `back` home; `canUndo` turns on after `loadPreset` and off after `add`; `rollArpSeed` saves a new seed and, in *Random* mode, changes `studio.sequence`'s arpeggio notes.
- Conductor, with the fake engine: with three chords, chord index 0 selected and bar index 1 playing, inserting (at index 1) keeps the same chord sounding, the playhead moving to bar index 2, and previews the inserted voicing; `hearPair` while playing stops the loop, then the engine gets the first voicing at the preview's start and the second half a bar later; `hearPair` before the sound is loaded loads it first; a second `hearPair` before the first's sound loads plays only the second; two `hearPair` calls after the sound has loaded leave only the second pair's notes after the second call (the first pair's second chord is cancelled); Play pressed while a pair sounds cancels the pair's remaining notes; a Play waiting for sounds when `hearPair` is pressed never starts; Play pressed while `hearPair` waits for its sound plays the loop and the pair never sounds; *Add* right after *Hear the pair* cancels the pair's second chord before the inserted chord's preview; a tap still waiting for sounds when *Hear the pair* is pressed plays nothing, and only the pair sounds; an insert whose sound loads after a swap still waiting for a sound keeps its preview; `playing` is false straight after `hearPair` stops a loop. Replacing while bar 2 (index 1) plays: loading a preset, rolling a progression and undoing each hand the player the new sequence at once, keep the step within the bar where the bar still exists, and leave no note of the old sequence sounding past the swap.

- [x] **Step 2: Run to verify they fail**

Run: `npx vitest run --project component`. Expected: FAIL.

- [x] **Step 3: Implement.**

- [x] **Step 4: Verify and commit**

Run: `npm run check`. Commit: `Explore, insert, hear pairs and roll in the studio`.

---

### Task 8: Presets, dice and undo on the page

**Files:**
- Create: `src/ui/Presets.svelte`, `src/ui/ProgressionTools.svelte`, `src/ui/preset-copy.ts`, their tests and `src/ui/App-presets.test.ts`
- Modify: `src/ui/ChordPartControls.svelte`, `src/ui/ArpControls.svelte`, `src/ui/part-copy.ts`, `src/ui/App.svelte` and their tests

Copy and markup:
- **Presets:** a disclosure (`PartSection`) with the summary `Presets: start from a progression in a style`; a toggle group `Style` with `Pop`, `Rock`, `Jazz`, `Soul/R&B`, `Lo-fi`, `EDM` (Pop first; the choice is not saved); for each preset of the style a button `${name}: ${numerals}` (`Axis: I–V–vi–IV`; the numerals resolved in `{ tonic: tonicOf(current tonic, preset.scale), scale: preset.scale }`, through `displayName`, joined with an en dash; the text may wrap at 320 px), with the preset's scale after it when it is not the current one (`Minor riff: i–♭VI–♭VII–i · Natural minor`), and its note below it as a hint, outside the button and linked with `aria-describedby`, so the button's accessible name is exactly its text. Hint above the buttons: `Loading a preset replaces your progression and sets its scale. The home note stays.`
- **Progression tools**, under the progression: a button `Roll a progression` with the hint `Four chords that lead into each other and back home, at random.`, and, while undo is available, a button `Undo` with the accessible name `Undo: bring back your previous progression`.
- **Chord part:** a button `Roll voicing and pattern` with the hint `Picks a different voicing and rhythm pattern at random.`
- **Arpeggiator:** in *Random* mode, a button `Roll again` with the hint `Shuffles the random notes again; they then repeat every loop.`

- [x] **Step 1: Write the failing tests**

- `Presets.test.ts`: six styles; with the *Presets* section opened, Pop lists five buttons, the first `Axis: I–V–vi–IV`; in C major, Rock's `Minor riff` button reads `Minor riff: i–♭VI–♭VII–i · Natural minor`; pressing it calls `onload` with the preset.
- `App-presets.test.ts` (new), with the fakes: loading *Axis* in C major shows the chips `C · I`, `G · V`, `Am · vi`, `F · IV`; loading *Minor riff* shows `Cm · i`, `A♭ · ♭VI`, `B♭ · ♭VII`, `Cm · i` and the heading names C natural minor; `Undo` brings the earlier chips and scale back, then disappears; after `Clear`, `Undo` brings the chips and the selection back; loading a preset while the loop plays keeps it playing with the new chips (`currentBar` stays within the new progression); `Roll a progression` with `seededRandom(1)` shows four chips, the first `C · I`; with the *Chord part* section opened, `Roll voicing and pattern` changes the chord part's summary; with the *Arpeggiator* section opened, the arpeggiator on and *Random* chosen, `Roll again` changes the arpeggiator grid's notes and the saved record's seed.

- [x] **Step 2: Run to verify they fail**

Run: `npx vitest run --project component`. Expected: FAIL.

- [x] **Step 3: Implement.**

- [x] **Step 4: Verify and commit**

Run: `npm run check && npm run test:e2e`. Commit: `Load presets, roll dice and undo on the page`.

---

### Task 9: The explorer: where next, hear the pair, how it's built

**Files:**
- Create: `src/ui/Explorer.svelte`, `src/ui/WhereNext.svelte`, `src/ui/ChordBuild.svelte`, `src/ui/ChordKeyboard.svelte`, `src/ui/explorer-copy.ts`, `src/ui/function-copy.ts`, their tests and `src/ui/App-explore.test.ts`
- Modify: `src/ui/FunctionLegend.svelte` (reads `function-copy.ts`), `src/ui/KeyRow.svelte` (`data-pair` and its styles), `src/ui/ProgressionStrip.svelte` (its hint) and `ProgressionStrip.test.ts`, `src/ui/App.svelte`

Copy and markup (examples in C major):
- **Function** (`function-copy.ts`, shared with the legend): `Tonic: home, stable and resolved.`, `Subdominant: moving away from home.`, `Dominant: tension that wants to resolve home.`
- **How it's built**, summary `How ${label} is built` (`How G · V is built`): the function line; the quality line, one of `Major chord: a root, a major third and a perfect fifth.`, `Minor chord: a root, a minor third and a perfect fifth.`, `Diminished chord: a root, a minor third and a diminished fifth.`, `Major seventh chord: a major chord with a major seventh on top.`, `Minor seventh chord: a minor chord with a minor seventh on top.`, `Dominant seventh chord: a major chord with a minor seventh on top.`, `Half-diminished chord: a diminished chord with a minor seventh on top.`; one line per tone: `G: the root, the note the chord is named after.`, `B: major third, 4 half steps. Gives a major chord its bright sound.`, `D: perfect fifth, 7 half steps. Solid and open.` Hints for the others: minor third `Gives a minor chord its darker sound.`, diminished fifth `Tense and unstable.`, minor seventh `Adds a bluesy pull.`, major seventh `Adds a dreamy shimmer.` Then a `ChordKeyboard` of `builtVoicing` (`closeVoicing` of the chord in the chord part's sound range, root in octave 3), its notes outlined, with the accessible name `Notes: G3, B3, D4`.
- **No chord yet:** with an empty progression the explorer shows only the hint `Add a chord to explore where it can go next.`, and neither disclosure.
- **Where next?**, summary `Where next after ${label}?`; hint `Chords that sound good after this one. Add one to put it next in your progression.`; three groups, each a heading and hint: `Strong: tension resolving.`, `Smooth: shared notes, little movement.`, `Twist: a surprise, or a borrowed colour.`; an empty group reads `None from here.`. Each suggestion: an **Add** button labelled with the chord (`C · I`), accessible name `Add C · I after G · V`, disabled when the progression is full; a **Hear the pair** button with the accessible name `Hear the pair: G · V then C · I` (it starts with the visible text); the reason below.
- **The pair**, after *Hear the pair*, above the groups: the caption `G · V to C · I` and a `ChordKeyboard` whose marks come from the MIDI pitches `hearPair` returned (a pitch in both voicings `stay`, only in the first `leave`, only in the second `arrive`): filled for arrive, outlined for leave, both for stay, with a legend `Stays`, `Moves away`, `Arrives`. The marks are visual, so the keyboard's accessible name lists them: `Stays: G3. Moves away: B3, D4. Arrives: C4, E4.`, leaving out an empty category (G→Am: `Moves away: G3, B3, D4. Arrives: A3, C4, E4.`, from G3 B3 D4 to A3 C4 E4). `Explorer.svelte` holds the pair state (`{ index, symbol, key, kind, sound, from, to, voicings }`) and clears it when the explored index, the explored chord's symbol, the key (tonic and scale), the chord kind setting or the chord part's sound id differs from what it was heard with (so a change of key, scale, kind or sound clears it); `WhereNext` gets `pair`, `onadd(ref)` and `onhear(to)`, and `Explorer` stores what `onhear` returns.
- **`KeyRow`** gains an optional `data-pair` (`stay`, `leave`, `arrive`) in its marks, with its styles.
- **Progression hint** (moved from package 4's): `Tap a chord in your progression to move or remove it, or to explore where it can go next.`
- **`ChordKeyboard`** draws `KeyRow` over `keyboardSpan({ low, high })` of its notes' lowest and highest pitch; it has no heading containing the word "Keyboard" (the package 4 browser tests look for that heading), and its accessible name sits on KeyRow's `role="group"` element, never on a `section` or other region (those tests find the note list as the region named `Notes`).
- **Reasons** (`explorer-copy.ts`), a lead then the notes, every note and chord symbol through `displayName`. The key is named `${tonic} ${SCALE_LABELS[scale] in lower case}` (`C major`, `A natural minor`, `D dorian`); the parallel scale `${tonic} major` or `${tonic} minor`; *home* is the key's tonic note; the falling-fifth, step and leap leads name the two roots. Leads: falling fifth `The root falls a fifth, from C to F: the strongest pull between chords.`; home with a perfect cadence `Perfect cadence: the strongest way home.`, plagal `Plagal cadence: the soft “amen” way home.`, else `Comes home to C.`; deceptive `Deceptive cadence: the ear expects C, and Am arrives instead.` (naming the key's own tonic chord's symbol in the current chord kind, `Cmaj7` among sevenths, and `to`'s symbol); borrowed `Borrowed from C minor: A♭ is not in C major, for a darker colour.` (`brighter` when a minor-tonic scale borrows from major; `are` for two notes); shared `Little movement:`; step `The root moves a step, from C to D.`; leap `The root leaps from B♭ to E.`; same `The same chord again.` (no notes). Notes: `C and E stay; G moves to A.`; with nothing kept `Every note moves: G, B and D to A, C and E.`; with nothing left (a seventh added) `C, E and G stay; B is added.`; with nothing arrived (a seventh dropped) `C, E and G stay; B drops out.` (plural `are added`, `drop out`). Lists read `A`, `A and B`, `A, B and C`; one note `stays`/`moves`, more `stay`/`move`.

- [ ] **Step 1: Write the failing tests**

- `explorer-copy.test.ts`: the full sentence for C→F (`The root falls a fifth, from C to F: the strongest pull between chords. C stays; E and G move to F and A.`), G→C, F→C, B♭→C, C→Am, G→Am, C→Fm (`Borrowed from C minor: A♭ is not in C major, for a darker colour. C stays; E and G move to F and A♭.`), C→E♭ (`E♭ and B♭ are`), Am→E in A minor (`brighter`, `G♯`), Am→E in A minor in full (`Borrowed from A major: G♯ is not in A natural minor, for a brighter colour. E stays; A and C move to G♯ and B.`), C→Dm, B♭→Em, C→C, E→F in A minor (`Deceptive cadence: the ear expects Am, and F arrives instead. …`), C→Am7 (`C, E and G stay; A is added.`) and Cmaj7→C (`C, E and G stay; B drops out.`). Over every move of every key, scale and kind from the tonic chord: no sentence matches `/[A-G](?:b|#)/` (a plain-text accidental after a note letter).
- `WhereNext.test.ts`: from G the strong group lists `C · I` with its reason; *Add* calls `onadd`; with eight chords every *Add* is disabled; *Hear the pair* calls `onhear`; the pair keyboard marks G3 `stay`, B3 and D4 `leave`, C4 and E4 `arrive`.
- `ChordBuild.test.ts`: G7 lists four tone lines and the dominant seventh quality line; the keyboard outlines G3, B3, D4 and F4.
- `App-explore.test.ts` (new), with the fakes: an empty progression shows the explorer's hint and neither disclosure; with C–F selected on F, the summaries read `How F · IV is built` and `Where next after F · IV?`; *Add* on `C · I` inserts it after F and selects it; *Hear the pair* while playing stops the loop and the fake engine's notes equal the pair keyboard's marked keys.

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run --project component`. Expected: FAIL.

- [ ] **Step 3: Implement.**

- [ ] **Step 4: Verify and commit**

Run: `npm run check && npm run test:e2e`. Commit: `Explore where a chord can go and how it is built`.

---

### Task 10: Explain my progression

**Files:**
- Create: `src/ui/Explanation.svelte` and `Explanation.test.ts`
- Modify: `src/ui/App.svelte`, `src/ui/preset-copy.ts`

Copy and markup: a disclosure with the summary `Explain my progression`, shown when the progression has a chord. When `studio.preset` is set, a first line `${style} · ${name}: ${note}` (`Pop · Axis: The loop behind …`). Then an ordered list, one item per chord: the chord's label, its function line, and for every chord after the first the group (`Strong`, `Smooth`, `Twist`, or nothing) and the move's reason. With two or more chords, a last item `Back to the start:` with the group and reason of `explanation.back`.

- [ ] **Step 1: Write the failing tests**

- C–Am–F–G: four items; the second reads `Am · vi`, `Tonic: home, stable and resolved.`, `Smooth`, `Little movement: C and E stay; G moves to A.`; the fourth has no group and `The root moves a step, from F to G.`; the last line is `Back to the start:` with `Strong` and `Perfect cadence: the strongest way home.`
- Loading *Axis* shows `Pop · Axis:` with its note; adding a chord removes it.
- One chord: one item, no `Back to the start`.
- C, then Am7 added after switching to sevenths: the second item's reason ends `C, E and G stay; A is added.`, and `Back to the start:` ends `C, E and G stay; A drops out.`

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run --project component`. Expected: FAIL.

- [ ] **Step 3: Implement.**

- [ ] **Step 4: Verify and commit**

Run: `npm run check && npm run test:e2e`. Commit: `Explain the progression chord by chord`.

---

### Task 11: Browser flows, then the PR

**Files:**
- Create: `tests/e2e/explorer-and-presets.test.ts`
- Modify: `tests/e2e/helpers.ts` (shared helpers, if any), `README.md` (package 4's narrow-phone test stays as it is; this package adds its own)

- [ ] **Step 1: Write the failing browser tests**

Every test asserts no console or page errors; the tests that make sound also assert `Sound on.` and one `AudioContext`.
- **Preset and undo:** open *Presets*, choose `Rock`, load `Minor riff`: the chips read `Cm · i`, `A♭ · ♭VI`, `B♭ · ♭VII`, `Cm · i`, and the scale select shows *Natural minor*. Press `Undo`: the earlier progression and scale are back.
- **Dice:** `Roll a progression` gives four chips, the first `C · I`; open *Chord part*, `Roll voicing and pattern` changes its summary.
- **Replacing while playing:** with two chords playing, load *Axis*: still playing (Stop shows), four chips, a square of the chord grid has `aria-current` within 2 s, no errors.
- **Explorer:** add `C · I` and `G · V`; open *Where next after G · V?*; press `Hear the pair: G · V then C · I`: `Sound on.` and the pair keyboard shows marked keys; press `Add C · I after G · V`: three chips, the last `C · I`. While playing, *Hear the pair* stops the loop (Play shows again).
- **How it's built:** open it for `G · V`: the lines for G, B and D.
- **Explanation:** open it: one item per chord and a `Back to the start:` line.
- **Saved:** set the arpeggiator to *Random*, press `Roll again`, note the arpeggiator grid's first squares; reload: the same squares.
- **Closed by default:** on a fresh page with two chords, the *Presets*, *How it's built*, *Where next?* and *Explain my progression* disclosures are closed.
- **Narrow phone:** at 320 × 640, with eight seventh chords and every disclosure open (presets, explorer, explanation, both parts): no horizontal overflow of the page; every button, select, range input and `summary` at least 44 px tall and every button 44 px wide.

- [ ] **Step 2: Run to verify they fail, then fix until they pass**

Run: `npm run test:e2e`. Expected first: FAIL only where earlier tasks left gaps; then fix the code, not the assertions. Then `npm run check && npm run test:e2e`: all pass in all six projects.

- [ ] **Step 3: Update `README.md`** (what can be tried now: where next with reasons, hear the pair, how a chord is built, the explanation, thirty presets, the dice and undo) and commit: `Test the explorer and presets in browsers`.

- [ ] **Step 4: Branch review** (controller)

Get a fresh reviewer (ADR 0014) to check the whole branch against this plan, the spec, ADRs 0006, 0007, 0011, 0012, 0018, 0022, 0023 and 0024 and the Review Focus, looking especially for pieces missing between tasks. Fix every finding (ADR 0017), and have the fixes re-reviewed. Tick this plan's remaining boxes in the last commit.

- [ ] **Step 5: Push and open the PR** (controller)

Run `git push -u origin v1-explorer-and-presets`, and confirm that both CI jobs pass. Open the PR to `main` with the merge method **merge commit**. Its description asks the owner to try on an iPhone: following *Where next?* from a chord to build a progression; *Hear the pair* with the loop playing and stopped; a few presets in each style; the dice and Undo; reading the explanation; and the page at 320 px.
