# 0024. Release one sound's notes

- **Date:** 2026-12-14
- **Status:** Accepted
- **Amends:** ADR 0022 (adds an optional argument to `releaseAll`)

## Context

Package 4 plays two parts at once, the chord part and the arpeggiator,
usually in two sounds. When the user changes one part while the loop
plays (the arpeggiator's rate, mode or sound, or the chord part's
voicing), the player swaps the loop. Today it compares what covers the
playhead across all sounds and, when anything differs, calls
`releaseAll(now)`, which releases every sounding note. So switching the
arpeggiator off would also cut the chord the user is holding, until the
next step joins it again: an audible gap in the part that didn't change.

ADR 0022 fixes `releaseAll(time)`'s behaviour: it releases the notes
sounding at `time`, in every sound. For pitch bend, controllers, mixing
and effects it says each "would be an added optional method or
`SoundNote` field, not a change to existing ones". Releasing one sound
is none of those, so it needs its own decision.

## Decision

- `SoundEngine.releaseAll(time, sound?)` takes an optional `SoundId`.
  Without it, it does exactly what ADR 0022 says. With it, it releases
  only that sound's notes sounding at `time`, the same way.
- `NoteLedger.releaseAll` takes the same optional sound, so every engine
  that uses the ledger narrows the same way; the fake engine implements
  it, so the player's use is tested without audio (ADR 0007, 0018).
- The player compares a changed loop sound by sound and releases only
  the sounds whose notes under the playhead changed.

Everything else in ADR 0022 stands, including the damper rule and the
single default sound an engine names.

## Consequences

- Changing one part leaves the other part sounding, as long as the two
  use different sounds. With one sound for both, a change releases both,
  as now.
- Every engine implements the argument. For the synth engine and the
  fake engine it is a filter on the ledger's entries.
- The interface grows by one optional argument, with no change to
  callers that don't pass it.

## Alternatives considered

- **Leave `releaseAll` as it is.** Simplest, but every change to the
  arpeggiator cuts the chord part for up to a step.
- **Let changed notes ring to their end.** No release at all when only
  the arpeggiator changes. Short arpeggio notes would mostly finish
  unheard, but a long note at 1/4 could ring for a beat after the page
  stops showing it, against ADR 0006.7 (what is shown equals what
  plays).
- **A new method, `releaseSound(time, sound)`.** The form ADR 0022
  names for its own additions. It gives the same behaviour under a
  second name, two ways to release that every engine must keep in step.
  The optional argument is an addition in effect: every existing call
  and its behaviour stay as they are, and there remains one way to
  release.
