import { midi } from '$core/theory';
import { soundId, type SoundInfo } from '$core/sound';
import type { SoundCatalogue } from '$core/arrangement';

export const ELECTRIC_PIANO = soundId('electric-piano');
export const SOFT_PAD = soundId('soft-pad');
export const PLUCK = soundId('pluck');

function synthSound(id: SoundInfo['id'], name: string, range: SoundInfo['range']): SoundInfo {
  return {
    id,
    name,
    range,
    articulations: ['sustain'],
    hasPedal: false,
    downloadBytes: 0,
    credit: null,
  };
}

export const SYNTH_SOUNDS: readonly SoundInfo[] = [
  synthSound(ELECTRIC_PIANO, 'Electric piano', { low: midi(36), high: midi(96) }),
  synthSound(SOFT_PAD, 'Soft pad', { low: midi(36), high: midi(84) }),
  synthSound(PLUCK, 'Pluck', { low: midi(48), high: midi(96) }),
];

export const SYNTH_CATALOGUE: SoundCatalogue = {
  sounds: SYNTH_SOUNDS,
  defaults: { chords: ELECTRIC_PIANO, arp: PLUCK },
  fallback: ELECTRIC_PIANO,
};
