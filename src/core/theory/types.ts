declare const brand: unique symbol;

type Brand<T, Name extends string> = T & { readonly [brand]: Name };

/** A pitch class spelled with letter and accidentals, no octave: C, Bb, F#. */
export type NoteName = Brand<string, 'NoteName'>;

/** A note's place in the octave: an integer 0 (C) to 11 (B). */
export type PitchClass = Brand<number, 'PitchClass'>;

/** A MIDI note number, an integer 0 to 127. Middle C is 60 (ADR 0011). */
export type Midi = Brand<number, 'Midi'>;

/** A chord's place in the key as a Roman numeral: I, ii, vii°. */
export type RomanNumeral = Brand<string, 'RomanNumeral'>;

/** A chord's written name: C, Dm, Bdim. */
export type ChordSymbol = Brand<string, 'ChordSymbol'>;

export type Degree = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type TriadQuality = 'major' | 'minor' | 'diminished';

export interface MidiRange {
  readonly low: Midi;
  readonly high: Midi;
}

export interface Triad {
  readonly degree: Degree;
  readonly roman: RomanNumeral;
  readonly symbol: ChordSymbol;
  readonly quality: TriadQuality;
  /** The root comes first. */
  readonly notes: readonly [NoteName, NoteName, NoteName];
}
