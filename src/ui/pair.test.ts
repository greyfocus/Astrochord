import { expect, test } from 'vitest';
import { midi, noteName } from '$core/theory';
import type { VoicedNote } from '$core/voicing';
import { pairKeys } from './pair';

const note = (name: string, pitch: number): VoicedNote => ({
  name: noteName(name),
  pitch: midi(pitch),
});

test('the label names each role, leaving out the empty ones', () => {
  const g = [note('G', 67), note('B', 71), note('D', 74)];
  const am = [note('A', 69), note('C', 72), note('E', 76)];

  expect(pairKeys([g, am]).label).toBe('Moves away: G3, B3, D4. Arrives: A3, C4, E4.');
});
