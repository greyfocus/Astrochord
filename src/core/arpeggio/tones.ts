import { SEMITONES_PER_OCTAVE, midi } from '$core/theory';
import type { MidiRange } from '$core/theory';
import { closeVoicing } from '$core/voicing';
import type { VoicedChord, VoicedNote } from '$core/voicing';

import type { ArpOctaves } from './types';

/** Any MIDI key: the close voicing is taken where it falls, from C3. */
const ANY_KEY: MidiRange = { low: midi(0), high: midi(127) };

/** The arpeggio starts this many octaves above the chord part's close voicing. */
const ARP_OCTAVE_ABOVE = 1;

function shift(notes: readonly VoicedNote[], octaves: number): readonly VoicedNote[] {
  return notes.map((n) => ({
    name: n.name,
    pitch: midi(n.pitch + octaves * SEMITONES_PER_OCTAVE),
  }));
}

function span(notes: readonly VoicedNote[]): { bottom: number; top: number } {
  const pitches = notes.map((n) => n.pitch);

  return { bottom: Math.min(...pitches), top: Math.max(...pitches) };
}

/** The chord repeated over the octaves, lowest first, before it is fitted to a range. */
function stacked(base: readonly VoicedNote[], octaves: ArpOctaves): readonly VoicedNote[] {
  return Array.from({ length: octaves }, (_, i) => shift(base, i)).flat();
}

/** The tones moved by whole octaves: up while the bottom is too low, down while the top is too high. */
function moved(tones: readonly VoicedNote[], range: MidiRange): readonly VoicedNote[] {
  let result = tones;

  while (span(result).bottom < range.low) result = shift(result, 1);

  while (span(result).top > range.high && span(result).bottom - SEMITONES_PER_OCTAVE >= range.low) {
    result = shift(result, -1);
  }

  return result;
}

/** The chord's tones over the octaves, lowest first, within the range (top octaves dropped if need be). */
export function arpTones(
  chord: VoicedChord,
  octaves: ArpOctaves,
  range: MidiRange,
): readonly VoicedNote[] {
  const base = shift(closeVoicing(chord, ANY_KEY), ARP_OCTAVE_ABOVE);
  let tones = moved(stacked(base, octaves), range);

  while (span(tones).top > range.high && tones.length > base.length) {
    tones = tones.slice(0, tones.length - base.length);
  }

  const { bottom, top } = span(tones);

  if (bottom < range.low || top > range.high) {
    throw new RangeError(
      `No arpeggio of ${chord.symbol} fits ${String(range.low)} to ${String(range.high)}`,
    );
  }

  return tones;
}
