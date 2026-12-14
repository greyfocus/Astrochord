import { chroma, transpose } from '@tonaljs/note';

import { SEMITONES_PER_OCTAVE } from './notes';
import type { ChordQuality, Degree, PitchClass, RomanNumeral } from './types';

const NUMERALS: Readonly<Record<Degree, string>> = {
  1: 'I',
  2: 'II',
  3: 'III',
  4: 'IV',
  5: 'V',
  6: 'VI',
  7: 'VII',
};
const MAJOR_SCALE_INTERVALS: Readonly<Record<Degree, string>> = {
  1: '1P',
  2: '2M',
  3: '3M',
  4: '4P',
  5: '5P',
  6: '6M',
  7: '7M',
};
const HALF_OCTAVE = 6;

const LOWER_CASE: ReadonlySet<ChordQuality> = new Set([
  'minor',
  'diminished',
  'minor-seventh',
  'half-diminished',
]);

const SUFFIX: Readonly<Record<ChordQuality, string>> = {
  major: '',
  minor: '',
  diminished: '°',
  'major-seventh': 'maj7',
  'minor-seventh': '7',
  'dominant-seventh': '7',
  'half-diminished': 'ø7',
};

function wrapped(semitones: number): number {
  const mod = ((semitones % SEMITONES_PER_OCTAVE) + SEMITONES_PER_OCTAVE) % SEMITONES_PER_OCTAVE;

  return mod >= HALF_OCTAVE ? mod - SEMITONES_PER_OCTAVE : mod;
}

/** ♭ or ♯ when the root sits a semitone off the major scale's note at that degree. */
function prefix(offset: number): string {
  if (offset < 0) return '♭';

  return offset > 0 ? '♯' : '';
}

/** The chord's Roman numeral, counted from the tonic and compared with the major scale. */
export function romanNumeral(input: {
  tonic: PitchClass;
  root: PitchClass;
  degree: Degree;
  quality: ChordQuality;
}): RomanNumeral {
  const { tonic, root, degree, quality } = input;
  const major = chroma(transpose('C', MAJOR_SCALE_INTERVALS[degree]));
  const numeral = NUMERALS[degree];
  const letters = LOWER_CASE.has(quality) ? numeral.toLowerCase() : numeral;
  const sign = prefix(wrapped(root - tonic - major));

  return `${sign}${letters}${SUFFIX[quality]}` as RomanNumeral;
}
