/** The two parts of a sequence: the chords, and the arpeggiator beside them. */
export type Part = 'chords' | 'arp';

/** The parts in sequence order: the chord part sorts before the arpeggiator. */
export const PARTS: readonly Part[] = ['chords', 'arp'];
