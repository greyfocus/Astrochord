import { describe, expect, it } from 'vitest';

import { displayName } from './display';
import type { ChordSymbol, NoteName, RomanNumeral } from './types';

describe('displayName', () => {
  it.each([
    ['Bb', 'B♭'],
    ['F#', 'F♯'],
    ['Bbb', 'B♭♭'],
    ['F##', 'F♯♯'],
    ['Bbm7b5', 'B♭m7♭5'],
    ['Ebmaj7', 'E♭maj7'],
    ['Bbdim', 'B♭dim'],
    ['C', 'C'],
    ['♭VII', '♭VII'],
    ['bVII', 'bVII'],
  ])('shows %s as %s', (text, shown) => {
    expect(displayName(text as NoteName | ChordSymbol | RomanNumeral)).toBe(shown);
  });
});
