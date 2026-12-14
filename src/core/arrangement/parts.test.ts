import { describe, expect, it } from 'vitest';

import { PARTS } from '.';

describe('PARTS', () => {
  it('lists the chord part before the arpeggiator', () => {
    expect(PARTS).toEqual(['chords', 'arp']);
  });
});
