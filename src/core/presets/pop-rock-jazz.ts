import type { PresetGroup } from './types';

export const POP_ROCK_JAZZ: readonly PresetGroup[] = [
  {
    style: 'pop',
    seventh: false,
    rows: [
      [
        'axis',
        'Axis',
        'major',
        '1 5 6 4',
        'The loop behind countless pop songs: home, lift, a touch of sadness, then lift again.',
      ],
      [
        'fifties',
        'Fifties',
        'major',
        '1 6 4 5',
        'The doo-wop loop: each chord leans into the next, and V pulls back home.',
      ],
      [
        'sensitive',
        'Sensitive',
        'major',
        '6 4 1 5',
        'The same four chords as Axis, started on the minor one: wistful rather than bright.',
      ],
      [
        'singalong',
        'Singalong',
        'major',
        '1 4 6 5',
        'Away, a soft minor turn, then tension that wants home: easy to sing over.',
      ],
      [
        'canon',
        'Canon',
        'major',
        '1 5 6 3 4 1 4 5',
        "Pachelbel's eight-chord loop: falling and rising by turns, then IV–V leads home.",
      ],
    ],
  },
  {
    style: 'rock',
    seventh: false,
    rows: [
      [
        'mixolydian-rock',
        'Mixolydian rock',
        'mixolydian',
        '1 7 4 1',
        'The flat seventh chord gives a loose, open, classic-rock swagger.',
      ],
      [
        'three-chords',
        'Three chords',
        'major',
        '1 4 5 4',
        "The key's three main chords: the backbone of rock and roll.",
      ],
      [
        'minor-riff',
        'Minor riff',
        'minor',
        '1 6 7 1',
        'Two major chords climb back to a minor home: dark and heroic.',
      ],
      [
        'borrowed-climb',
        'Borrowed climb',
        'major',
        '1 6b 7b 1',
        'Two chords borrowed from minor climb back to a bright home: a big finish.',
      ],
      ['garage', 'Garage', 'major', '1 3b 4 1', 'The borrowed ♭III gives a gritty, bluesy edge.'],
    ],
  },
  {
    style: 'jazz',
    seventh: true,
    rows: [
      [
        'two-five-one',
        'ii–V–I',
        'major',
        '2 5 1',
        'The backbone of jazz: each root falls a fifth, landing home.',
      ],
      [
        'turnaround',
        'Turnaround',
        'major',
        '1 6 2 5',
        'Home, then three falling fifths that lead straight back to it.',
      ],
      [
        'minor-two-five-one',
        'Minor ii–V–i',
        'minor',
        '2 5b 1',
        'The minor ii–V–i, with V borrowed from major for a stronger pull home.',
      ],
      ['circle', 'Circle', 'major', '3 6 2 5 1', 'Every root falls a fifth on its way home.'],
      [
        'modal-vamp',
        'Modal vamp',
        'dorian',
        '1 4',
        'Two Dorian chords; the major IV gives the minor home its lift.',
      ],
    ],
  },
];
