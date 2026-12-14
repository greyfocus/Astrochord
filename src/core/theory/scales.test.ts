import { describe, expect, it } from 'vitest';

import { SCALE_NAMES, hasMajorTonic, parallelScale } from '.';

describe('hasMajorTonic', () => {
  it('is true for the scales whose tonic chord is major', () => {
    expect(SCALE_NAMES.filter(hasMajorTonic)).toEqual(['major', 'mixolydian', 'lydian']);
  });
});

describe('parallelScale', () => {
  it('is the other colour of the same tonic', () => {
    expect(parallelScale('lydian')).toBe('minor');
    expect(parallelScale('phrygian')).toBe('major');
  });
});
