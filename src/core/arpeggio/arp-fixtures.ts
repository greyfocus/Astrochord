import { noteName, scaleChords } from '$core/theory';
import type { Degree, ScaleChord } from '$core/theory';

/** The major-scale triad or seventh chord on a degree, for the arpeggio tests. */
export function chordAt(root: string, kind: 'triad' | 'seventh', n: Degree): ScaleChord {
  const found = scaleChords(noteName(root), 'major', kind).find((c) => c.degree === n);

  if (found === undefined) throw new Error('No such chord');

  return found;
}
