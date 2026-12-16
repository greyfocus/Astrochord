import type { PresetGroup } from './types';

export const SOUL_LOFI_EDM: readonly PresetGroup[] = [
  {
    style: 'soul',
    seventh: true,
    rows: [
      [
        'neo-soul-walk',
        'Neo-soul walk',
        'major',
        '4 3 2 1',
        'A gentle walk down the scale, each chord a lush seventh.',
      ],
      [
        'minor-groove',
        'Minor groove',
        'minor',
        '1 4',
        'Two minor sevenths trading places: a slow, steady groove.',
      ],
      [
        'gospel',
        'Gospel',
        'major',
        '1 4 4b 1',
        'The minor iv just before home: a warm, churchy sigh.',
        false,
      ],
      [
        'back-door',
        'Back door',
        'major',
        '4 7b 1',
        '♭VII7, borrowed from minor, slips home by the back door.',
      ],
      ['sway', 'Sway', 'major', '1 2 3 2', 'Rocking gently up and down the scale.'],
    ],
  },
  {
    style: 'lofi',
    seventh: true,
    rows: [
      [
        'late-night',
        'Late night',
        'major',
        '2 5 1 6',
        'A ii–V–I that drifts on to a minor seventh instead of resting.',
      ],
      [
        'rainy',
        'Rainy',
        'minor',
        '1 4 7 3',
        'Roots fall by fifths from the minor home to its bright relative major.',
      ],
      [
        'nostalgia',
        'Nostalgia',
        'major',
        '1 6 4 4b',
        'Ends on a borrowed minor iv for a wistful, nostalgic sigh.',
      ],
      ['float', 'Float', 'lydian', '1 2', "Lydian's major II gives a dreamy, floating lift."],
      [
        'drift',
        'Drift',
        'dorian',
        '1 2',
        'Two neighbouring minor sevenths: a hazy, unresolved sway.',
      ],
    ],
  },
  {
    style: 'edm',
    seventh: false,
    rows: [
      [
        'anthem',
        'Anthem',
        'minor',
        '1 6 3 7',
        'Minor but soaring: three bright major chords around a minor home.',
      ],
      [
        'drop',
        'Drop',
        'minor',
        '1 7 6 7',
        'Rocking between two major chords keeps the tension up for the drop.',
      ],
      ['build', 'Build', 'minor', '1 4 6 7', 'Climbing chord by chord towards the drop.'],
      [
        'euphoric',
        'Euphoric',
        'major',
        '4 5 6 1',
        'Starting away from home makes arriving there feel euphoric.',
      ],
      ['dark', 'Dark', 'phrygian', '1 2', "One half step up and back: Phrygian's darkest move."],
    ],
  },
];
