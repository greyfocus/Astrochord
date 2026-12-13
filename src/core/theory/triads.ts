import { get as getChord } from '@tonaljs/chord';
import { majorKey } from '@tonaljs/key';

import { noteName } from './notes';
import type { ChordSymbol, Degree, NoteName, RomanNumeral, Triad, TriadQuality } from './types';

const ROMAN: Readonly<Record<Degree, string>> = {
  1: 'I',
  2: 'II',
  3: 'III',
  4: 'IV',
  5: 'V',
  6: 'VI',
  7: 'VII',
};

const QUALITY: Readonly<Record<string, TriadQuality>> = {
  Major: 'major',
  Minor: 'minor',
  Diminished: 'diminished',
};

function romanNumeral(degree: Degree, quality: TriadQuality): RomanNumeral {
  const upper = ROMAN[degree];

  if (quality === 'major') return upper as RomanNumeral;

  if (quality === 'minor') return upper.toLowerCase() as RomanNumeral;

  return `${upper.toLowerCase()}°` as RomanNumeral;
}

export function qualityOf(tonalQuality: string): TriadQuality {
  const quality = QUALITY[tonalQuality];

  if (quality === undefined) throw new Error(`Not a triad quality: ${tonalQuality}`);

  return quality;
}

const NOTES_PER_TRIAD = 3;

export function triadNotes(names: readonly string[]): readonly [NoteName, NoteName, NoteName] {
  const [root, third, fifth] = names;

  if (
    root === undefined ||
    third === undefined ||
    fifth === undefined ||
    names.length !== NOTES_PER_TRIAD
  ) {
    throw new Error(`Not a triad: ${names.join(' ')}`);
  }

  return [noteName(root), noteName(third), noteName(fifth)];
}

function triadOf(symbol: string, index: number): Triad {
  const chord = getChord(symbol);
  const degree = (index + 1) as Degree;
  const quality = qualityOf(chord.quality);

  return {
    degree,
    roman: romanNumeral(degree, quality),
    symbol: symbol as ChordSymbol,
    quality,
    notes: triadNotes(chord.notes),
  };
}

export function majorTriads(tonic: NoteName): readonly Triad[] {
  return majorKey(tonic).triads.map(triadOf);
}
