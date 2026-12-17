import type { ArpGate, ArpMode, ArpOctaves } from '$core/arpeggio';
import type { Part } from '$core/arrangement';
import type { PatternId } from '$core/rhythm';
import type { VoicingStyle } from '$core/voicing';

export const VOICING_LABELS: Readonly<Record<VoicingStyle, string>> = {
  close: 'Close',
  open: 'Open',
  spread: 'Spread',
};

export const VOICING_HINT =
  "Close keeps the notes within an octave; open spreads them wider; spread puts the root low on its own, like a pianist's left hand.";

export const VOICE_LEADING_HINT =
  'Voice leading: each chord takes the shape nearest the one before, so the notes move as little as possible.';

export const PATTERN_HINTS: Readonly<Record<PatternId, string>> = {
  block: 'The whole chord, held for the bar.',
  pulse: 'The chord on every eighth note, stronger on the beat.',
  stabs: 'Short chords between the beats.',
  'boom-chick': 'The low note on the beat, the rest of the chord after it.',
  broken: "The chord's notes one at a time, from the bottom.",
  ballad: 'A low note held under soft repeated chords.',
};

export const ARP_MODE_LABELS: Readonly<Record<ArpMode, string>> = {
  up: 'Up',
  down: 'Down',
  'up-down': 'Up and down',
  random: 'Random',
  alberti: 'Alberti',
  pedal: 'Pedal',
  skip: 'Skip',
};

export const ARP_MODE_HINTS: Readonly<Partial<Record<ArpMode, string>>> = {
  random: "The chord's notes in a shuffled order that repeats every loop.",
  alberti: 'Low, high, middle, high: a classic piano accompaniment.',
  pedal: 'The root between each of the other notes.',
  skip: 'Every other note, stepping up.',
};

export const ARP_GATE_LABELS: Readonly<Record<ArpGate, string>> = {
  short: 'Short',
  normal: 'Normal',
  long: 'Long',
};

export const ARP_HINT = "An arpeggiator plays the chord's notes one after another.";
export const ARP_RATE_HINT = 'Rate: how often a new note starts. 1/16 is the fastest.';
export const ARP_OCTAVES_HINT =
  'Octaves: how many octaves the notes climb before starting again from the bottom.';
export const ARP_GATE_HINT = 'Gate: how long each note is held before the next one.';

const OCTAVE_LABELS: Readonly<Record<ArpOctaves, string>> = {
  1: '1 octave',
  2: '2 octaves',
  3: '3 octaves',
};

export function octavesLabel(octaves: ArpOctaves): string {
  return OCTAVE_LABELS[octaves];
}

const PART_NAMES: Readonly<Record<Part, string>> = { chords: 'chord part', arp: 'arpeggiator' };

/** The note shown when a part's saved sound is not in the catalogue. */
export function soundNotice(part: Part, replacement: string): string {
  return `Your saved sound isn't available, so the ${PART_NAMES[part]} uses ${replacement}.`;
}

/** The button that draws a new voicing and pattern. */
export const ROLL_CHORD_PART_LABEL = 'Roll voicing and pattern';

export const ROLL_CHORD_PART_HINT = 'Picks a different voicing and rhythm pattern at random.';

/** The button that draws new random arpeggio notes. */
export const ROLL_ARP_LABEL = 'Roll again';

export const ROLL_ARP_HINT = 'Shuffles the random notes again; they then repeat every loop.';
