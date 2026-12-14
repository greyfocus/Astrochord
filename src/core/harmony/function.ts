import { hasMajorTonic } from '$core/theory';
import type { Degree, ScaleName } from '$core/theory';

import { normaliseRef } from './borrowed';
import type { ChordRef, HarmonicFunction } from './types';

const FUNCTION_BY_DEGREE: Readonly<Record<Degree, HarmonicFunction>> = {
  1: 'tonic',
  2: 'subdominant',
  3: 'tonic',
  4: 'subdominant',
  5: 'dominant',
  6: 'tonic',
  7: 'dominant',
};

/** Borrowed from minor, the lowered sixth and seventh group with iv. */
const BORROWED_FROM_MINOR_FUNCTION: Readonly<Partial<Record<Degree, HarmonicFunction>>> = {
  6: 'subdominant',
  7: 'subdominant',
};

/**
 * The harmonic function of a chord: by degree (I, iii, vi tonic; ii, IV subdominant; V, vii
 * dominant). Chords borrowed into a major-tonic scale override that for ♭VI and ♭VII, which
 * group with iv as subdominant. The ref is normalised first, so a borrowed ref outside the
 * scale's borrowed row counts as the scale's own chord.
 */
export function functionOf(ref: ChordRef, scale: ScaleName): HarmonicFunction {
  const { degree, borrowed } = normaliseRef(scale, ref);
  const fromMinor = borrowed && hasMajorTonic(scale);

  return (
    (fromMinor ? BORROWED_FROM_MINOR_FUNCTION[degree] : undefined) ?? FUNCTION_BY_DEGREE[degree]
  );
}
