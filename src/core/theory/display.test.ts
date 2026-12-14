import { describe, expect, it } from 'vitest';

import { displayName } from './display';
import type { ChordSymbol, NoteName, PitchName, RomanNumeral } from './types';

describe('displayName', () => {
  it.each([
    ['Bb', 'B♭'],
    ['F#', 'F♯'],
    ['Bbb', 'B♭♭'],
    ['F##', 'F♯♯'],
    ['Bbm7b5', 'B♭m7♭5'],
    ['Ebmaj7', 'E♭maj7'],
    ['Bbdim', 'B♭dim'],
    ['Bb2', 'B♭2'],
    ['F##4', 'F♯♯4'],
    ['C-2', 'C-2'],
    ['C', 'C'],
    ['♭VII', '♭VII'],
    ['bVII', 'bVII'],
  ])('shows %s as %s', (text, shown) => {
    expect(displayName(text as NoteName | ChordSymbol | RomanNumeral | PitchName)).toBe(shown);
  });
});
