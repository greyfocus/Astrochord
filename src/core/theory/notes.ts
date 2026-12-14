import { chroma, get as getNote } from '@tonaljs/note';

import type { Midi, MidiRange, NoteName, PitchClass, PitchName } from './types';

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

/** Every MIDI key, from 0 to the highest. */
export const MIDI_RANGE: MidiRange = { low: midi(0), high: midi(MAX_MIDI) };

/** Semitones in an octave. */
export const SEMITONES_PER_OCTAVE = 12;

/** Middle C, called C3 here (MIDI 60, ADR 0011). */
export const MIDDLE_C = midi(60);

/** MIDI 0 is C-2 when middle C is C3 (ADR 0011). */
const LOWEST_OCTAVE = -2;

/** The octave is counted by letter, so B# at MIDI 60 is B#2 and Cb at 71 is Cb4. */
export function pitchName(name: NoteName, pitch: Midi): PitchName {
  if (pitchClass(name) !== pitch % SEMITONES_PER_OCTAVE) {
    throw new RangeError(`${name} is not the pitch class of MIDI ${String(pitch)}`);
  }

  const natural = pitch - getNote(name).alt;
  const octave = Math.floor(natural / SEMITONES_PER_OCTAVE) + LOWEST_OCTAVE;

  return `${name}${String(octave)}` as PitchName;
}
