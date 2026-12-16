import type { ChordRef } from './types';

/** Whether two references name the same chord: degree, borrowed and seventh. */
export function sameRef(a: ChordRef, b: ChordRef): boolean {
  return a.degree === b.degree && a.borrowed === b.borrowed && a.seventh === b.seventh;
}

/** Whether two lists of references name the same chords in the same order. */
export function sameRefs(a: readonly ChordRef[], b: readonly ChordRef[]): boolean {
  return a.length === b.length && a.every((ref, index) => sameRef(ref, b[index] as ChordRef));
}
