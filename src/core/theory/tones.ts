import type { ChordQuality, NoteName, ScaleChord } from './types';

export type IntervalName =
  | 'root'
  | 'minor-third'
  | 'major-third'
  | 'diminished-fifth'
  | 'perfect-fifth'
  | 'minor-seventh'
  | 'major-seventh';

export interface ChordTone {
  readonly note: NoteName;
  readonly interval: IntervalName;
  readonly semitones: number;
}

const SEMITONES: Readonly<Record<IntervalName, number>> = {
  root: 0,
  'minor-third': 3,
  'major-third': 4,
  'diminished-fifth': 6,
  'perfect-fifth': 7,
  'minor-seventh': 10,
  'major-seventh': 11,
};

const INTERVALS: Readonly<Record<ChordQuality, readonly IntervalName[]>> = {
  major: ['root', 'major-third', 'perfect-fifth'],
  minor: ['root', 'minor-third', 'perfect-fifth'],
  diminished: ['root', 'minor-third', 'diminished-fifth'],
  'major-seventh': ['root', 'major-third', 'perfect-fifth', 'major-seventh'],
  'minor-seventh': ['root', 'minor-third', 'perfect-fifth', 'minor-seventh'],
  'dominant-seventh': ['root', 'major-third', 'perfect-fifth', 'minor-seventh'],
  'half-diminished': ['root', 'minor-third', 'diminished-fifth', 'minor-seventh'],
};

/** Each note of the chord with its interval above the root, root first. */
export function chordTones(chord: ScaleChord): readonly ChordTone[] {
  const intervals = INTERVALS[chord.quality];

  if (chord.notes.length !== intervals.length) {
    throw new Error(
      `${chord.quality} has ${String(intervals.length)} intervals, not ${String(chord.notes.length)} notes`,
    );
  }

  return chord.notes.map((note, index) => {
    const interval = intervals[index] as IntervalName;

    return { note, interval, semitones: SEMITONES[interval] };
  });
}
