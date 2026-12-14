import { SEMITONES_PER_OCTAVE } from '$core/theory';
import type { NoteName } from '$core/theory';

import { semitonesDown } from './close';
import type { RawNote } from './close';

/** How a chord is spread over the keyboard. */
export type VoicingStyle = 'close' | 'open' | 'spread';

export const VOICING_STYLES: readonly VoicingStyle[] = ['close', 'open', 'spread'];

/** A voicing, with the notes that voice leading moves (without the bass of a spread voicing). */
export interface Shape {
  readonly notes: readonly RawNote[];
  readonly upper: readonly RawNote[];
}

function byPitch(a: RawNote, b: RawNote): number {
  return a.pitch - b.pitch;
}

/** The close voicing with its second-lowest note raised an octave. */
function opened(sorted: readonly RawNote[]): readonly RawNote[] {
  return sorted
    .map((n, i) => (i === 1 ? { name: n.name, pitch: n.pitch + SEMITONES_PER_OCTAVE } : n))
    .sort(byPitch);
}

/** A chord's root: how it is spelled and its pitch class. */
export interface ChordRoot {
  readonly name: NoteName;
  readonly pitchClass: number;
}

/** The root alone, at least an octave below the lowest of the upper notes. */
function bassBelow(root: ChordRoot, upper: readonly RawNote[]): RawNote {
  const lowest = Math.min(...upper.map((n) => n.pitch));
  const ceiling = lowest - SEMITONES_PER_OCTAVE;

  return { name: root.name, pitch: ceiling - semitonesDown(ceiling, root.pitchClass) };
}

/** The close voicing (any inversion) written in the style. `root` is the chord's root. */
export function shapeOf(close: readonly RawNote[], style: VoicingStyle, root: ChordRoot): Shape {
  const sorted = [...close].sort(byPitch);

  if (style === 'open') {
    const notes = opened(sorted);

    return { notes, upper: notes };
  }

  if (style === 'spread') {
    return {
      notes: [bassBelow(root, sorted), ...sorted],
      upper: sorted,
    };
  }

  return { notes: sorted, upper: sorted };
}
