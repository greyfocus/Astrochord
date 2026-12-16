import { SEMITONES_PER_OCTAVE, displayName, midi, noteName, pitchName } from '$core/theory';
import type { Midi, MidiRange } from '$core/theory';

/** The twelve keys of an octave from C, `w` white and `b` black. */
const KEY_COLOURS = 'wbwbwwbwbwbw';

export interface KeyShape {
  readonly pitch: Midi;
  readonly black: boolean;
  /** The white keys before this key, counted from the first. */
  readonly whiteBefore: number;
  /** The octave label of a C key, else empty. */
  readonly label: string;
}

/** How one key is marked: the parts lighting it (space-separated), and its outline. */
export interface KeyMark {
  readonly lit?: string | undefined;
  readonly outline?: boolean;
}

/** The keys from the lowest to the highest pitch of the range, both included. */
export function keyShapes(range: MidiRange): readonly KeyShape[] {
  let whites = 0;

  return Array.from({ length: range.high - range.low + 1 }, (_, i) => {
    const pitch = midi(range.low + i);
    const inOctave = pitch % SEMITONES_PER_OCTAVE;
    const black = KEY_COLOURS.charAt(inOctave) === 'b';
    const whiteBefore = whites;

    if (!black) whites += 1;

    const label = inOctave === 0 ? displayName(pitchName(noteName('C'), pitch)) : '';

    return { pitch, black, whiteBefore, label };
  });
}
