import type { ChordKind, PitchClass } from '$core/theory';

import { classify, scaleNotesOf } from './moves';
import type { Move, MoveGroup } from './moves';
import { palette } from './palette';
import type { Chord, Key } from './types';

export interface Explanation {
  /** `into[i]` is the move from chord `i - 1` to chord `i`; null for the first. */
  readonly into: readonly (Move | null)[];
  /** The move from the last chord back to the first; null with fewer than two chords. */
  readonly back: Move | null;
}

/** The same degree and the same borrowed-ness: the one chord, whatever its notes. */
export const sameChord = (a: Chord, b: Chord): boolean =>
  a.ref.degree === b.ref.degree && a.ref.borrowed === b.ref.borrowed;

/** The moves from a chord to every other chord of the list that has a group, in list order. */
export function suggestionsFrom(
  scaleNotes: readonly PitchClass[],
  chords: readonly Chord[],
  from: Chord,
): readonly Move[] {
  return chords
    .filter((chord) => !sameChord(chord, from))
    .map((chord) => classify(scaleNotes, from, chord))
    .filter((move) => move.group !== null);
}

/** Every other chord of the palette, grouped by how the move to it sounds. */
export function whereNext(
  key: Key,
  from: Chord,
  kind: ChordKind,
): Readonly<Record<MoveGroup, readonly Move[]>> {
  const scaleNotes = scaleNotesOf(key);
  const { diatonic, borrowed } = palette(key, kind);
  const moves = suggestionsFrom(scaleNotes, [...diatonic, ...borrowed], from);

  return {
    strong: moves.filter((move) => move.group === 'strong'),
    smooth: moves.filter((move) => move.group === 'smooth'),
    twist: moves.filter((move) => move.group === 'twist'),
  };
}

export function explainProgression(key: Key, chords: readonly Chord[]): Explanation {
  const scaleNotes = scaleNotesOf(key);
  const [first] = chords;
  const last = chords[chords.length - 1];
  const into = chords.map((chord, i) => {
    const before = chords[i - 1];

    return before === undefined ? null : classify(scaleNotes, before, chord);
  });
  const hasLoop = first !== undefined && last !== undefined && chords.length > 1;

  return { into, back: hasLoop ? classify(scaleNotes, last, first) : null };
}
