import { chroma, get as getNote } from '@tonaljs/note';

import type { Midi, NoteName, PitchClass } from './types';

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
  if (!Number.isInteger(n) || n < 0 || n > 127) {
    throw new RangeError(`Not a MIDI number (0 to 127): ${String(n)}`);
  }

  return n as Midi;
}
