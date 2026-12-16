import type { MoveGroup } from '$core/harmony';

export const WHERE_NEXT_HINT =
  'Chords that sound good after this one. Add one to put it next in your progression.';

export const GROUP_TEXT: Readonly<Record<MoveGroup, string>> = {
  strong: 'Strong: tension resolving.',
  smooth: 'Smooth: shared notes, little movement.',
  twist: 'Twist: a surprise, or a borrowed colour.',
};

/** A group's bare name, where its sentence would be too long. */
export const GROUP_NAMES: Readonly<Record<MoveGroup, string>> = {
  strong: 'Strong',
  smooth: 'Smooth',
  twist: 'Twist',
};

export const NO_SUGGESTIONS = 'None from here.';

export const NOTHING_TO_EXPLORE = 'Add a chord to explore where it can go next.';
