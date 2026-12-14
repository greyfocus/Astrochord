import { get as getNote } from '@tonaljs/note';

import { SEMITONES_PER_OCTAVE } from './notes';
import { parallelScale, parentTonic } from './scales';
import type { ScaleName } from './scales';
import type { NoteName, PitchClass } from './types';

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const ACCIDENTALS = ['', '#', 'b'];

export const PITCH_CLASSES: readonly PitchClass[] = Array.from(
  { length: SEMITONES_PER_OCTAVE },
  (_, pc) => pc as PitchClass,
);

function candidates(pc: PitchClass): readonly NoteName[] {
  return LETTERS.flatMap((letter) => ACCIDENTALS.map((accidental) => `${letter}${accidental}`))
    .filter((name) => getNote(name).chroma === pc)
    .map((name) => name as NoteName);
}

/** Sharps or flats in the key signature of the major key with these notes. */
function accidentalCount(tonic: NoteName, scale: ScaleName): number {
  const [fifths = 0] = getNote(parentTonic(tonic, scale)).coord;

  return Math.abs(fifths);
}

function score(tonic: NoteName, scale: ScaleName): readonly [number, number] {
  return [accidentalCount(tonic, scale), accidentalCount(tonic, parallelScale(scale))];
}

function isBetter(a: readonly [number, number], b: readonly [number, number]): boolean {
  return a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
}

/** The tonic's spelling with the fewest accidentals in the scale's key signature. */
export function tonicOf(pc: PitchClass, scale: ScaleName): NoteName {
  const [first, ...rest] = candidates(pc);

  if (first === undefined) throw new RangeError(`No note name for pitch class ${String(pc)}`);

  return rest.reduce(
    (best, name) => (isBetter(score(name, scale), score(best, scale)) ? name : best),
    first,
  );
}
