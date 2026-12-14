import { noteName, scaleChords } from '$core/theory';
import type { Degree, ScaleName } from '$core/theory';

import type { ChordRef } from './types';

const MAJOR_TONIC_SCALES: readonly ScaleName[] = ['major', 'lydian', 'mixolydian'];

const CANDIDATES_FROM_MINOR: Readonly<Record<Degree, boolean>> = {
  1: false,
  2: false,
  3: true,
  4: true,
  5: false,
  6: true,
  7: true,
};

const CANDIDATES_FROM_MAJOR: Readonly<Record<Degree, boolean>> = {
  1: true,
  2: true,
  3: false,
  4: true,
  5: true,
  6: false,
  7: false,
};

// Triad qualities per degree do not depend on the tonic; C avoids double accidentals in the comparison.
const REFERENCE_TONIC = noteName('C');

export function hasMajorTonic(scale: ScaleName): boolean {
  return MAJOR_TONIC_SCALES.includes(scale);
}

/** The scale a scale borrows from: the parallel natural minor, or the parallel major. */
export function parallelScale(scale: ScaleName): 'major' | 'minor' {
  return hasMajorTonic(scale) ? 'minor' : 'major';
}

/** The degrees of the borrowed row: the same for triads and sevenths. */
export function borrowedDegrees(scale: ScaleName): readonly Degree[] {
  const own = scaleChords(REFERENCE_TONIC, scale, 'triad');
  const parallel = scaleChords(REFERENCE_TONIC, parallelScale(scale), 'triad');
  const candidates = hasMajorTonic(scale) ? CANDIDATES_FROM_MINOR : CANDIDATES_FROM_MAJOR;

  return own
    .map(({ degree }) => degree)
    .filter((degree) => candidates[degree])
    .filter((degree) => own[degree - 1]?.symbol !== parallel[degree - 1]?.symbol);
}

/** A borrowed ref whose degree is not in the scale's borrowed row is the scale's own chord. */
export function normaliseRef(scale: ScaleName, ref: ChordRef): ChordRef {
  if (!ref.borrowed || borrowedDegrees(scale).includes(ref.degree)) return ref;

  return { ...ref, borrowed: false };
}
