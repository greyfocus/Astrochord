import { scaleChords } from '$core/theory';
import type { ChordKind } from '$core/theory';

import { borrowedDegrees, normaliseRef, parallelScale } from './borrowed';
import { functionOf } from './function';
import type { Chord, ChordRef, Key } from './types';

export function resolveChord(key: Key, ref: ChordRef): Chord {
  const normal = normaliseRef(key.scale, ref);
  const scale = normal.borrowed ? parallelScale(key.scale) : key.scale;
  const kind: ChordKind = normal.seventh ? 'seventh' : 'triad';
  const chord = scaleChords(key.tonic, scale, kind)[normal.degree - 1];

  if (chord === undefined) throw new Error(`No chord at degree ${String(normal.degree)}`);

  return { ...chord, ref: normal, harmonicFunction: functionOf(normal, key.scale) };
}

export function palette(
  key: Key,
  kind: ChordKind,
): { readonly diatonic: readonly Chord[]; readonly borrowed: readonly Chord[] } {
  const seventh = kind === 'seventh';

  return {
    diatonic: scaleChords(key.tonic, key.scale, kind).map(({ degree }) =>
      resolveChord(key, { degree, borrowed: false, seventh }),
    ),
    borrowed: borrowedDegrees(key.scale).map((degree) =>
      resolveChord(key, { degree, borrowed: true, seventh }),
    ),
  };
}
