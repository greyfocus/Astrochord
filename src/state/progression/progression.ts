import type { Degree } from '$core/theory';

/** The chords of a loop, one per bar, as scale degrees. */
export type Progression = readonly Degree[];

/** How many chords a progression holds at most. */
export const MAX_CHORDS = 8;

export function isFull(progression: Progression): boolean {
  return progression.length >= MAX_CHORDS;
}

/** Appends a chord; returns the same progression when it is full. */
export function addChord(progression: Progression, degree: Degree): Progression {
  return isFull(progression) ? progression : [...progression, degree];
}

/** Removes the chord at an index; returns the same progression for an index out of range. */
export function removeChord(progression: Progression, index: number): Progression {
  if (!Number.isInteger(index) || index < 0 || index >= progression.length) {
    return progression;
  }

  return progression.filter((_, i) => i !== index);
}
