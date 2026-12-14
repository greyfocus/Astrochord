import { get as getChord } from '@tonaljs/chord';
import { majorKey } from '@tonaljs/key';

import { noteName, pitchClass } from './notes';
import { modeOffset, parentTonic } from './scales';
import type { ScaleName } from './scales';
import { romanNumeral } from './roman';
import type {
  ChordKind,
  ChordNotes,
  ChordQuality,
  ChordSymbol,
  Degree,
  NoteName,
  ScaleChord,
} from './types';

const QUALITY_BY_SUFFIX: Readonly<Record<string, ChordQuality>> = {
  '': 'major',
  m: 'minor',
  dim: 'diminished',
  maj7: 'major-seventh',
  m7: 'minor-seventh',
  '7': 'dominant-seventh',
  m7b5: 'half-diminished',
};

const MIN_CHORD_NOTES = 3;

export function chordNotes(symbol: string): ChordNotes {
  const [root, third, fifth, ...rest] = getChord(symbol).notes;

  if (root === undefined || third === undefined || fifth === undefined) {
    throw new Error(`Not a chord of at least ${String(MIN_CHORD_NOTES)} notes: ${symbol}`);
  }

  return [noteName(root), noteName(third), noteName(fifth), ...rest.map(noteName)];
}

export function qualityOf(symbol: string, root: NoteName): ChordQuality {
  const quality = QUALITY_BY_SUFFIX[symbol.slice(root.length)];

  if (quality === undefined) throw new Error(`Not a chord this app uses: ${symbol}`);

  return quality;
}

function chordOf(symbol: string, index: number, tonic: NoteName): ScaleChord {
  const notes = chordNotes(symbol);
  const [root] = notes;
  const quality = qualityOf(symbol, root);
  const degree = (index + 1) as Degree;

  return {
    degree,
    roman: romanNumeral({ tonic: pitchClass(tonic), root: pitchClass(root), degree, quality }),
    symbol: symbol as ChordSymbol,
    quality,
    notes,
  };
}

/** The seven chords of the scale on the tonic, in degree order, as triads or sevenths. */
export function scaleChords(
  tonic: NoteName,
  scale: ScaleName,
  kind: ChordKind,
): readonly ScaleChord[] {
  const key = majorKey(parentTonic(tonic, scale));
  const symbols = kind === 'triad' ? key.triads : key.chords;
  const offset = modeOffset(scale);
  const rotated = [...symbols.slice(offset), ...symbols.slice(0, offset)];

  return rotated.map((symbol, index) => chordOf(symbol, index, tonic));
}
