# Astrochord v1 — Design

- **Date:** 2026-12-13
- **Status:** Approved
- **Note:** Once approved, this spec is a frozen record. The code is the source
  of truth; later changes get a new spec, not an edit to this one.

## 1. Intent

Astrochord is a small, playful browser toy for finding chord progressions and
ways of playing them. It is aimed at hobby producers with little music-theory
background, and is meant to be:

- a portable source of inspiration (mostly iPhone and iPad), with results
  typed by hand into a DAW or groovebox such as Ableton Live, an MPC or an
  Ableton Move;
- a gentle way to learn *why* some chords sound good one after another, using
  standard vocabulary that carries over to conversations with other musicians.

It is also a public example of AI-driven development: the specs, decision
records and commit history are part of what it shows.

## 2. Product principles

1. **A toy, not a pro tool.** Fun and experimentation come first. Astrochord
   never competes with professional theory or production software. When a
   feature would make it feel like work, leave it out.
2. **Readable at a glance.** Everything playing must be visible precisely
   enough to copy into a step sequencer by hand.
3. **Standard terms, friendly hints.** Labels use standard music-theory names
   (tonic, subdominant, dominant, Roman numerals, borrowed chord). Each has a
   short plain-language hint ("tonic — home: stable, resolved").
4. **Instant and portable.** Opens fast in Safari on iPhone, works without an
   account or a server.

## 3. Goals, non-goals, anti-goals

**Goals (v1)**

- Show the chords of a chosen key and scale, plus common borrowed chords.
- Build a progression by hand, or start from a preset grouped by style.
- Play the progression with a chosen voicing and rhythm pattern, and with an
  optional arpeggiator part.
- Show exactly what plays: a step grid, the notes of each chord with octave
  numbers, a read-only piano roll and a lit keyboard.
- A chord explorer that explains harmonic function and suggests what can come
  next, with reasons.

**Non-goals (v1, may come later)**

- Bass line generator (planned next), then drums.
- Key changes (modulation).
- File export (MIDI or otherwise), Web MIDI output.
- Editing notes in the piano roll; score notation.
- Accounts, sharing, cloud sync.

**Anti-goals (would make it a failure even if it works)**

- Feels like a lesson or a DAW: dense panels, jargon without hints, menus.
- Shows notes that differ from what plays.
- Slow or silent on iPhone.

## 4. Platforms

- iPhone and iPad (Safari) are first-class; desktop Safari and Chrome are also
  supported.
- Layout adapts from phone portrait up to desktop. Touch and mouse both work.

## 5. Features

### 5.1 Global controls

- **Key:** 12 roots, spelled correctly for the key (e.g. B♭ major, not A♯).
- **Scale:** major, natural minor, dorian, mixolydian, lydian, phrygian.
- **Time signature:** 4/4, 3/4, 6/8.
- **Tempo:** 40–200 BPM, default 96.
- **Transport:** play/stop. The progression always loops.

### 5.2 Chord palette

- One button per scale degree, labelled with the chord name and Roman numeral
  (e.g. `Am · vi`), coloured by harmonic function.
- Toggle between triads and seventh chords.
- A second row of common **borrowed chords** from the parallel major/minor
  (e.g. in major: iv, ♭VI, ♭VII, ♭III), visibly marked as borrowed.
- Tapping a chord plays it and appends it to the progression.

### 5.3 Progression

- 1–8 chords, one bar each.
- Reorder, remove, clear. On touch devices reordering must not rely on precise
  dragging.
- **Presets**, grouped by style: pop, rock, jazz, soul/R&B, lo-fi, EDM. Stored
  as Roman numerals so they work in any key; each has a one-line note on why it
  works. Loading a preset replaces the progression.
- A dice button generates a random progression that stays musically sensible
  (built from the same harmonic-function rules as the explorer).

### 5.4 Chord part (how the chords are played)

- **Voicing:** close, open, spread. **Voice leading** on by default: each chord
  takes the inversion closest to the previous one.
- **Rhythm pattern:** a curated set per meter family (simple: 4/4; triple: 3/4;
  compound: 6/8), e.g. block, pulse, offbeat stabs, boom-chick, broken chord,
  ballad. Patterns are defined on a step grid.
- A dice button picks a random voicing and pattern.
- Notes always land on the grid (no timing humanisation), so what's shown can
  be copied exactly. Velocity accents are allowed.

### 5.5 Arpeggiator part

- Its own on/off switch; plays alongside the chord part using the same chords.
- **Mode:** up, down, up-down, random (seeded), and a few chord-tone patterns.
- **Rate:** 1/4, 1/8, 1/16. (Triplets later.)
- **Octave range:** 1–3. **Gate:** short / normal / long.

### 5.6 What you see

- **Step grid** per part: 16 steps per bar in 4/4, 12 in 3/4 and 6/8 —
  matching the step sequencers on Move and MPC. The current step is
  highlighted during playback.
- **Note list** for each chord as voiced, with octave numbers using the
  Ableton convention: **middle C = C3** (MIDI 60).
- **Piano roll**, read-only, both parts, with a playhead.
- **Keyboard** that lights the notes sounding now.

### 5.7 Chord explorer

- **Harmonic function** for every chord: tonic, subdominant or dominant (each
  with its plain-language hint), shown as colour everywhere chords appear.
- **"Where next?"** for any selected chord: likely next chords *within the
  current key* (including borrowed chords), grouped as:
  - *strong* — tension resolving (e.g. V → I);
  - *smooth* — shared notes, little movement (e.g. I → vi);
  - *twist* — surprising or borrowed (e.g. V → vi, IV → iv).
  Each with a one-line reason in plain words naming the notes involved.
- **Hear the pair:** plays the two chords; the keyboard shows which notes stay
  and which move.
- **Explain my progression:** annotates the current progression chord by
  chord with function and why each move works. Presets get the same treatment.
- **How it's built:** a side panel showing the chord's notes on the keyboard
  and the intervals that make it.

### 5.8 Sound

- Synthesised sounds only, no sample files (ADR 0005). A few simple, warm
  presets to start, e.g. electric piano, soft pad and pluck, chosen per part.
  Mellow and clean, so dense voicings stay clear.
- Audio starts on the first user tap (iOS requirement). Playback must still be
  audible with the iPhone silent switch on.
- By default the chord part uses the electric piano and the arpeggiator the
  pluck, so the two are easy to tell apart.
- The exact synth settings of each preset are left to the builder.

### 5.9 Saving

- The current state (key, scale, tempo, meter, progression, part settings) is
  remembered on the device and restored on the next visit. Nothing else.

## 6. Architectural requirements

These are binding requirements, recorded in ADR 0006 and enforced by tooling
wherever a tool can check them.

1. **Layered, dependencies point inward.**
   - `core/` — pure TypeScript domain logic: theory, harmony, patterns,
     sequence. No framework, no audio, no browser APIs.
   - `playback/` — the only place that uses the audio library, behind a small
     player interface that consumes `core`'s note events.
   - `state/` — application state and on-device persistence.
   - `ui/` — Svelte components; display and input only, no domain logic.
   - Allowed directions: `ui → state → core`, `ui → playback → core`,
     `state → core`. `core` imports nothing outside itself.
   - *Enforced by:* lint rules on import boundaries; CI fails on violation.
2. **Modules have one job and a small public entry point.** Other modules
   import only from a module's `index.ts`, never its internals.
   *Enforced by:* lint rules.
3. **Pure, deterministic core.** No hidden state, no globals, no clocks. All
   randomness comes from an injected seeded generator, so every output is
   reproducible in tests.
4. **Typed domain.** Distinct types for note names, MIDI numbers, steps,
   durations, Roman numerals, etc. — not bare strings and numbers.
   TypeScript strict mode, no `any`. *Enforced by:* compiler and lint.
5. **Small units.** Limits on function length, complexity, parameters and file
   size. *Enforced by:* lint.
6. **Clean code generally:** high cohesion, low coupling, clear names, no
   duplication, no dead code.
7. **What is shown equals what plays.** The display and the audio are both
   driven from the same sequence of note events produced by `core`.
8. **Minimal, approved, permissively licensed dependencies** (ADR 0013).
   *Enforced by:* CI checks against `dependencies.approved.json` and a licence
   allowlist covering the whole dependency tree.

## 7. Quality and testing

- **Test-first (TDD)** for everything in `core`.
- **Unit tests** (Vitest) for `core` and `state`; minimum 90% line coverage in
  `core`, enforced in CI.
- **Browser tests** (Playwright) for user flows, in Chromium and WebKit, at
  iPhone, iPad and desktop sizes. Written with each feature, not at the end.
- **Playback** is tested through the note events and schedule handed to the
  player, not by listening.
- **Gates:** formatting, lint, type-check, unit and browser tests run before
  each commit where practical and always in CI. Nothing merges red.
- Hands-on use is for *trying the product*, not for catching bugs.

## 8. Development workflow

- One branch and one pull request per spec, reviewed before merging. Pull
  requests with several commits land with a **merge commit**, single-commit
  ones with a **rebase merge**; squash is disabled. Branches are up to date
  with `main` before merging (ADR 0009).
- Commits group a unit of work, leave tests passing, and use the classic Git
  style: imperative capitalised title of about 50 characters, no type prefix,
  blank line, body explaining *why*, wrapped at 72. Ends with a
  `Co-Authored-By: Claude` trailer. No emoji, no file-by-file lists.
- Specs (`docs/specs/`) and ADRs (`docs/adr/`) are immutable once accepted.
  A changed decision gets a new ADR that supersedes the old one.
- `CLAUDE.md` is the one living guidance document: the rules every session
  follows, including the architectural requirements above.
- Cloud sessions have network access to Playwright's browser download hosts
  and a setup script that installs Chromium and WebKit.

## 9. Hosting

- Public GitHub repository, MIT license, default settings. Fixes are welcome;
  product direction stays as set out in the ADRs. Nothing about contributions
  is stated in the repository for now.
- Commits use a GitHub no-reply email address, never a personal one.
- Cloudflare Pages connected to the repository: production from `main`, a
  preview link per pull request for trying changes on iPhone. Pushes happen
  per unit of work, keeping well inside the free plan's 500 builds a month.
- Static files only.

## 10. Approaches considered

- **Single self-contained HTML page** — fastest start, but no sensible home for
  automated tests, linting and modular code. Rejected once those became
  requirements.
- **Vite + TypeScript project with a UI framework** — chosen.
- **UI framework:** Svelte chosen for readable components that look like HTML,
  small runtime and fine-grained updates (good for a fast-moving playhead on
  phones). React was the main alternative: wider familiarity and ecosystem,
  but more boilerplate and re-render plumbing; familiarity matters little as
  no one else will contribute. Vue, Solid, Preact and no framework were also
  considered (see ADR 0004).

## 11. Left to the builder

- The exact preset list (about 4–6 per style) and their one-line notes.
- The exact rhythm patterns per meter family and arpeggiator chord-tone
  patterns.
- The scoring rules behind "Where next?" groupings and the random progression
  generator, within the definitions above.
- Visual design, within the product principles (playful, sci-fi toy flavour
  fits the name).
- Specific lint rules and thresholds that implement section 6.
- The iOS silent-switch workaround technique.
