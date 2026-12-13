import { midi, pitchClass } from '$core/theory';
import type { Midi, MidiRange, Triad } from '$core/theory';

const C3 = 60;

const OCTAVE = 12;

function nextAbove(previous: number, pc: number): number {
  return previous + 1 + ((((pc - previous - 1) % OCTAVE) + OCTAVE) % OCTAVE);
}

function stack(triad: Triad): number[] {
  const [root, ...rest] = triad.notes;
  let previous = C3 + pitchClass(root);
  const notes = [previous];

  for (const note of rest) {
    previous = nextAbove(previous, pitchClass(note));
    notes.push(previous);
  }

  return notes;
}

function shifted(notes: readonly number[], octaves: number): number[] {
  return notes.map((n) => n + octaves * OCTAVE);
}

/** The triad in close position, root first, kept within the sound's range. */
export function closeVoicing(triad: Triad, range: MidiRange): readonly Midi[] {
  const stacked = stack(triad);
  const down = Math.max(0, Math.ceil((Math.max(...stacked) - range.high) / OCTAVE));
  const lowered = shifted(stacked, -down);
  const up = Math.max(0, Math.ceil((range.low - Math.min(...lowered)) / OCTAVE));
  const notes = shifted(lowered, up);

  if (Math.max(...notes) > range.high) {
    throw new RangeError(
      `No octave of ${triad.symbol} fits ${String(range.low)} to ${String(range.high)}`,
    );
  }

  return notes.map(midi);
}
