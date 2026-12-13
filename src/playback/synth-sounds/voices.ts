import type { Gain } from 'tone/build/esm/core/context/Gain.js';
import { FMSynth } from 'tone/build/esm/instrument/FMSynth.js';
import { SEMITONES_PER_OCTAVE, midi } from '$core/theory';
import type { Midi } from '$core/theory';
import type { Velocity } from '$core/sound';

/** Seconds a released note keeps ringing, so a voice may be disposed this long after its end. */
export const RELEASE_SECONDS = 1.2;

/** The tuning reference: the A above middle C (A3 here, ADR 0011) sounds at 440 Hz. */
const TUNING_NOTE = midi(69);

const TUNING_HZ = 440;

/** Exponent of the velocity-to-gain curve. */
const VELOCITY_CURVE = 1.5;

/**
 * A curve that makes quiet notes quieter than a straight line would (0.2 gives about 0.09).
 * Headroom for chords comes from the synth's carrier at -10 dB (about 0.23 per voice at velocity
 * 0.8) and from the engine's output gain.
 */
export function velocityToGain(velocity: Velocity): number {
  return velocity ** VELOCITY_CURVE;
}

export function frequencyOf(pitch: Midi): number {
  return TUNING_HZ * 2 ** ((pitch - TUNING_NOTE) / SEMITONES_PER_OCTAVE);
}

/** A mellow, clean electric piano: a sine carrier with a gentle, quickly fading bell. */
export function createElectricPiano(output: Gain): FMSynth {
  const voice = new FMSynth({
    harmonicity: 3.01,
    modulationIndex: 1.6,
    oscillator: { type: 'sine' },
    modulation: { type: 'sine' },
    envelope: { attack: 0.005, decay: 0.8, sustain: 0.35, release: RELEASE_SECONDS },
    modulationEnvelope: { attack: 0.002, decay: 0.3, sustain: 0.1, release: 0.5 },
  });

  voice.connect(output);

  return voice;
}
