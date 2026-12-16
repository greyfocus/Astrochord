import type { ChordQuality, IntervalName } from '$core/theory';

export const QUALITY_TEXT: Readonly<Record<ChordQuality, string>> = {
  major: 'Major chord: a root, a major third and a perfect fifth.',
  minor: 'Minor chord: a root, a minor third and a perfect fifth.',
  diminished: 'Diminished chord: a root, a minor third and a diminished fifth.',
  'major-seventh': 'Major seventh chord: a major chord with a major seventh on top.',
  'minor-seventh': 'Minor seventh chord: a minor chord with a minor seventh on top.',
  'dominant-seventh': 'Dominant seventh chord: a major chord with a minor seventh on top.',
  'half-diminished': 'Half-diminished chord: a diminished chord with a minor seventh on top.',
};

/** Each interval in words, with its one-line hint (ADR 0012); the root has its own sentence. */
export const INTERVAL_TEXT: Readonly<Record<IntervalName, { name: string; hint: string }>> = {
  root: { name: 'root', hint: 'the root, the note the chord is named after.' },
  'minor-third': { name: 'minor third', hint: 'Gives a minor chord its darker sound.' },
  'major-third': { name: 'major third', hint: 'Gives a major chord its bright sound.' },
  'diminished-fifth': { name: 'diminished fifth', hint: 'Tense and unstable.' },
  'perfect-fifth': { name: 'perfect fifth', hint: 'Solid and open.' },
  'minor-seventh': { name: 'minor seventh', hint: 'Adds a bluesy pull.' },
  'major-seventh': { name: 'major seventh', hint: 'Adds a dreamy shimmer.' },
};
