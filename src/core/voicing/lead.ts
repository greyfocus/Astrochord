import { SEMITONES_PER_OCTAVE, pitchClass } from '$core/theory';
import type { MidiRange } from '$core/theory';

import {
  closeStack,
  noVoicingError,
  octavesIntoRange,
  octavesToFit,
  shifted,
  toVoiced,
} from './close';
import type { RawNote, VoicedChord, VoicedNote } from './close';
import { shapeOf } from './styles';
import type { ChordRoot, Shape, VoicingStyle } from './styles';

/** How far a voicing's lowest upper note may be from the first voicing's. */
const DRIFT_LIMIT = SEMITONES_PER_OCTAVE;

/** How the progression is voiced. */
export interface VoicingOptions {
  readonly style: VoicingStyle;
  readonly voiceLeading: boolean;
  readonly range: MidiRange;
}

function lowest(notes: readonly RawNote[]): number {
  return Math.min(...notes.map((n) => n.pitch));
}

function distanceToNearest(pitch: number, others: readonly RawNote[]): number {
  return Math.min(...others.map((o) => Math.abs(o.pitch - pitch)));
}

/** Each note's distance to the nearest note of the other chord, summed both ways. */
export function movement(a: readonly RawNote[], b: readonly RawNote[]): number {
  const sum = (from: readonly RawNote[], to: readonly RawNote[]): number =>
    from.reduce((total, n) => total + distanceToNearest(n.pitch, to), 0);

  return sum(a, b) + sum(b, a);
}

/** The chord's root, as the voicing styles need it. */
function rootOf(chord: VoicedChord): ChordRoot {
  return { name: chord.notes[0], pitchClass: pitchClass(chord.notes[0]) };
}

/** The shape moved by whole octaves. */
function shiftedShape(shape: Shape, octaves: number): Shape {
  return { notes: shifted(shape.notes, octaves), upper: shifted(shape.upper, octaves) };
}

/** The inversions of a close voicing: the lowest note moves up an octave, again and again. */
function inversions(close: readonly RawNote[]): readonly (readonly RawNote[])[] {
  return close.map((_, i) => [...close.slice(i), ...shifted(close.slice(0, i), 1)]);
}

/** Every voicing of the chord that fits the range, in every inversion and octave. */
function candidates(chord: VoicedChord, options: VoicingOptions): readonly Shape[] {
  const root = rootOf(chord);

  return inversions(closeStack(chord)).flatMap((close) => {
    const shape = shapeOf(close, options.style, root);

    return octavesToFit(shape.notes, options.range).map((octaves) => shiftedShape(shape, octaves));
  });
}

/** The least movement from `previous`; a tie goes to the lower voicing. */
export function nearest(shapes: readonly Shape[], previous: Shape): Shape | undefined {
  const cost = (s: Shape): number => movement(s.upper, previous.upper);

  return [...shapes].sort((a, b) => cost(a) - cost(b) || lowest(a.upper) - lowest(b.upper))[0];
}

function firstVoicing(chord: VoicedChord, options: VoicingOptions): Shape {
  const shape = shapeOf(closeStack(chord), options.style, rootOf(chord));

  return shiftedShape(shape, octavesIntoRange(shape.notes, options.range, chord.symbol));
}

/** Why a later chord failed: the drift detail only when some voicing fits the range. */
export function noNextVoicing(label: string, range: MidiRange, fitsRange: boolean): RangeError {
  return noVoicingError('voicing', label, range, fitsRange ? ' within an octave of the first' : '');
}

function nextVoicing(
  chord: VoicedChord,
  previous: Shape,
  anchor: number,
  options: VoicingOptions,
): Shape {
  const all = candidates(chord, options);
  const near = all.filter((s) => Math.abs(lowest(s.upper) - anchor) <= DRIFT_LIMIT);
  const chosen = nearest(near, previous);

  if (chosen === undefined) {
    throw noNextVoicing(chord.symbol, options.range, all.length > 0);
  }

  return chosen;
}

/** One voicing per chord, notes sorted by pitch; the first never depends on the rest. */
export function voiceProgression(
  chords: readonly VoicedChord[],
  options: VoicingOptions,
): readonly (readonly VoicedNote[])[] {
  const [head, ...tail] = chords;

  if (head === undefined) return [];

  const first = firstVoicing(head, options);
  const anchor = lowest(first.upper);
  const shapes = [first];
  let previous = first;

  for (const chord of tail) {
    previous = options.voiceLeading
      ? nextVoicing(chord, previous, anchor, options)
      : firstVoicing(chord, options);
    shapes.push(previous);
  }

  return shapes.map((s) => toVoiced(s.notes));
}
