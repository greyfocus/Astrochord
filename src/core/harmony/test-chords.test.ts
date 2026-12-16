import { expect, it } from 'vitest';

import { chordIn, key } from './test-chords';

it('finds a palette chord by symbol, and throws for a symbol it lacks', () => {
  expect(chordIn(key('C'), 'triad', 'Dm').symbol).toBe('Dm');
  expect(() => chordIn(key('C'), 'triad', 'H')).toThrow('No H in the palette');
});
