import type { Degree, NoteName, ScaleChord, ScaleName } from '$core/theory';

export type HarmonicFunction = 'tonic' | 'subdominant' | 'dominant';

export interface Key {
  readonly tonic: NoteName;
  readonly scale: ScaleName;
}

/** What a progression stores: a degree, independent of key and scale. */
export interface ChordRef {
  readonly degree: Degree;
  readonly borrowed: boolean;
  readonly seventh: boolean;
}

export interface Chord extends ScaleChord {
  readonly ref: ChordRef;
  readonly harmonicFunction: HarmonicFunction;
}
