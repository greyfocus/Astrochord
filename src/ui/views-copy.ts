import type { Part } from '$core/arrangement';

/** How each part is named above its step grid and in the piano roll's legend. */
export const PART_CAPTIONS: Readonly<Record<Part, string>> = {
  chords: 'Chord part',
  arp: 'Arpeggiator',
};

export const EMPTY_HINT = 'Add chords to see the steps, notes, piano roll and keyboard.';

export const STEPS_HINT =
  'One square per sixteenth note, as on a step sequencer. The outlined square is playing now.';

export const NOTES_HINT = 'Middle C is C3, as in Ableton Live.';
