import { expect, it } from 'vitest';

import type { Degree } from '$core/theory';

import { chordAt } from './arp-fixtures';

it('finds the chord on a degree, and throws for a degree the scale lacks', () => {
  expect(chordAt('C', 'triad', 5).symbol).toBe('G');
  expect(() => chordAt('C', 'triad', 9 as Degree)).toThrow('No such chord');
});
