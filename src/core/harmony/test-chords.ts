import { noteName } from '$core/theory';
import type { ChordKind, ScaleName } from '$core/theory';

import { palette } from './palette';
import type { Chord, Key } from './types';

export const key = (tonic: string, scale: ScaleName = 'major'): Key => ({
  tonic: noteName(tonic),
  scale,
});

/** The palette chord with this symbol, for tests. */
export function chordIn(k: Key, kind: ChordKind, symbol: string): Chord {
  const { diatonic, borrowed } = palette(k, kind);
  const found = [...diatonic, ...borrowed].find((chord) => chord.symbol === symbol);

  if (found === undefined) throw new Error(`No ${symbol} in the palette`);

  return found;
}
