import { MIDDLE_C, SEMITONES_PER_OCTAVE, midi, pitchClass } from '$core/theory';
import type { Midi, MidiRange, NoteName, ScaleChord } from '$core/theory';

/** The part of a scale chord that voicing and arranging need. */
export type VoicedChord = Pick<ScaleChord, 'notes' | 'symbol'>;

/** A note of a voicing: how it is spelled, and which key it is. */
export interface VoicedNote {
  readonly name: NoteName;
  readonly pitch: Midi;
}

/** A note before it is checked against the MIDI range. */
export interface RawNote {
  readonly name: NoteName;
  readonly pitch: number;
}

/** Semitones up from `from` to the nearest pitch of class `pc`, 0 to 11. */
export function semitonesUp(from: number, pc: number): number {
  return (((pc - from) % SEMITONES_PER_OCTAVE) + SEMITONES_PER_OCTAVE) % SEMITONES_PER_OCTAVE;
}

/** Semitones down from `from` to the nearest pitch of class `pc`, 0 to 11. */
export function semitonesDown(from: number, pc: number): number {
  return semitonesUp(pc, from);
}

/** The error for a chord that has no place in the range; `detail` narrows the cause. */
export function noVoicingError(
  what: string,
  label: string,
  range: MidiRange,
  detail = '',
): RangeError {
  return new RangeError(
    `No ${what} of ${label} fits ${String(range.low)} to ${String(range.high)}${detail}`,
  );
}

/** The chord in close position from C3 up, root first, in no particular range. */
export function closeStack(chord: VoicedChord): readonly RawNote[] {
  const [root, ...rest] = chord.notes;
  let previous = MIDDLE_C + pitchClass(root);
  const notes: RawNote[] = [{ name: root, pitch: previous }];

  for (const name of rest) {
    previous += 1 + semitonesUp(previous + 1, pitchClass(name));
    notes.push({ name, pitch: previous });
  }

  return notes;
}

/** The whole octaves that bring all the notes into the range (none when it is too narrow). */
export function octavesToFit(notes: readonly RawNote[], range: MidiRange): readonly number[] {
  const pitches = notes.map((n) => n.pitch);
  const first = Math.ceil((range.low - Math.min(...pitches)) / SEMITONES_PER_OCTAVE);
  const last = Math.floor((range.high - Math.max(...pitches)) / SEMITONES_PER_OCTAVE);

  return Array.from({ length: Math.max(0, last - first + 1) }, (_, i) => first + i);
}

export function shifted(notes: readonly RawNote[], octaves: number): readonly RawNote[] {
  return notes.map((n) => ({ name: n.name, pitch: n.pitch + octaves * SEMITONES_PER_OCTAVE }));
}

export function toVoiced(notes: readonly RawNote[]): readonly VoicedNote[] {
  return notes.map((n) => ({ name: n.name, pitch: midi(n.pitch) }));
}

/** The notes moved by whole octaves (up for a positive count, down for a negative one). */
export function transposed(notes: readonly VoicedNote[], octaves: number): readonly VoicedNote[] {
  return toVoiced(shifted(notes, octaves));
}

/** The fewest whole octaves that bring the notes into the range; throws if none does. */
export function octavesIntoRange(
  notes: readonly RawNote[],
  range: MidiRange,
  label: string,
): number {
  const [nearest] = [...octavesToFit(notes, range)].sort((a, b) => Math.abs(a) - Math.abs(b));

  if (nearest === undefined) {
    throw noVoicingError('octave', label, range);
  }

  return nearest;
}

/** The chord in close position, root first, kept within the sound's range. */
export function closeVoicing(chord: VoicedChord, range: MidiRange): readonly VoicedNote[] {
  const stack = closeStack(chord);

  return toVoiced(shifted(stack, octavesIntoRange(stack, range, chord.symbol)));
}
