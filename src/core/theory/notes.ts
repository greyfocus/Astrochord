import { chroma, get as getNote } from '@tonaljs/note';

import type { Midi, NoteName, PitchClass } from './types';

const MAX_MIDI = 127;

export function noteName(text: string): NoteName {
  const note = getNote(text);

  if (note.empty || note.oct !== undefined || note.name !== text) {
    throw new RangeError(`Not a note name: "${text}"`);
  }

  return text as NoteName;
}

export function pitchClass(note: NoteName): PitchClass {
  return chroma(note) as PitchClass;
}

export function midi(n: number): Midi {
  if (!Number.isInteger(n) || n < 0 || n > MAX_MIDI) {
    throw new RangeError(`Not a MIDI number (0 to ${String(MAX_MIDI)}): ${String(n)}`);
  }

  return n as Midi;
}

/** Semitones in an octave. */
export const SEMITONES_PER_OCTAVE = 12;

/** Middle C, called C3 here (MIDI 60, ADR 0011). */
export const MIDDLE_C = midi(60);
