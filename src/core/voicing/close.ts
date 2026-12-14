import { MIDDLE_C, SEMITONES_PER_OCTAVE, midi, pitchClass } from '$core/theory';
import type { Midi, MidiRange, ScaleChord } from '$core/theory';

/** Semitones up from `from` to the nearest pitch of class `pc`, 0 to 11. */
function semitonesUp(from: number, pc: number): number {
  return (((pc - from) % SEMITONES_PER_OCTAVE) + SEMITONES_PER_OCTAVE) % SEMITONES_PER_OCTAVE;
}

function nextAbove(previous: number, pc: number): number {
  return previous + 1 + semitonesUp(previous + 1, pc);
}

/** The part of a scale chord that voicing and arranging need. */
export type VoicedChord = Pick<ScaleChord, 'notes' | 'symbol'>;

function stack(chord: VoicedChord): number[] {
  const [root, ...rest] = chord.notes;
  let previous = MIDDLE_C + pitchClass(root);
  const notes = [previous];

  for (const note of rest) {
    previous = nextAbove(previous, pitchClass(note));
    notes.push(previous);
  }

  return notes;
}

function shifted(notes: readonly number[], octaves: number): number[] {
  return notes.map((n) => n + octaves * SEMITONES_PER_OCTAVE);
}

/** The chord in close position, root first, kept within the sound's range. */
export function closeVoicing(chord: VoicedChord, range: MidiRange): readonly Midi[] {
  const stacked = stack(chord);
  const down = Math.max(0, Math.ceil((Math.max(...stacked) - range.high) / SEMITONES_PER_OCTAVE));
  const lowered = shifted(stacked, -down);
  const up = Math.max(0, Math.ceil((range.low - Math.min(...lowered)) / SEMITONES_PER_OCTAVE));
  const notes = shifted(lowered, up);

  if (Math.max(...notes) > range.high) {
    throw new RangeError(
      `No octave of ${chord.symbol} fits ${String(range.low)} to ${String(range.high)}`,
    );
  }

  return notes.map(midi);
}
