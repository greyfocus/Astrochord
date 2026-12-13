import { midi } from '$core/theory';
import { soundId, type SoundInfo } from '$core/sound';

export const ELECTRIC_PIANO = soundId('electric-piano');

export const SYNTH_SOUNDS: readonly SoundInfo[] = [
  {
    id: ELECTRIC_PIANO,
    name: 'Electric piano',
    range: { low: midi(36), high: midi(96) },
    articulations: ['sustain'],
    hasPedal: false,
    downloadBytes: 0,
    credit: null,
  },
];
