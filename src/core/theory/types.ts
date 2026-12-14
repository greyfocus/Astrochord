import type { Brand } from '$core/brand';

/** A pitch class spelled with letter and accidentals, no octave: C, Bb, F#. */
export type NoteName = Brand<string, 'NoteName'>;

/** A note's place in the octave: an integer 0 (C) to 11 (B). */
export type PitchClass = Brand<number, 'PitchClass'>;

/** A MIDI note number, an integer 0 to 127. Middle C is 60 (ADR 0011). */
export type Midi = Brand<number, 'Midi'>;

/** A spelled note with its octave, middle C being C3: `Bb2`, `E#3`. */
export type PitchName = Brand<string, 'PitchName'>;

/** A chord's place in the key as a Roman numeral: I, ii, vii°. */
export type RomanNumeral = Brand<string, 'RomanNumeral'>;

/** A chord's written name: C, Dm, Bdim. */
export type ChordSymbol = Brand<string, 'ChordSymbol'>;

export type Degree = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type ChordKind = 'triad' | 'seventh';

export const CHORD_KINDS: readonly ChordKind[] = ['triad', 'seventh'];

export type ChordQuality =
  | 'major'
  | 'minor'
  | 'diminished'
  | 'major-seventh'
  | 'minor-seventh'
  | 'dominant-seventh'
  | 'half-diminished';

export interface MidiRange {
  readonly low: Midi;
  readonly high: Midi;
}

/** Three or four notes, the root first. */
export type ChordNotes = readonly [NoteName, NoteName, NoteName, ...NoteName[]];

export interface ScaleChord {
  readonly degree: Degree;
  readonly roman: RomanNumeral;
  readonly symbol: ChordSymbol;
  readonly quality: ChordQuality;
  readonly notes: ChordNotes;
}
