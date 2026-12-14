import { displayName } from '$core/theory';
import type { ScaleChord } from '$core/theory';

/** How a chord is named on the page: its symbol, then its Roman numeral. */
export function chordLabel(chord: ScaleChord): string {
  return `${displayName(chord.symbol)} · ${displayName(chord.roman)}`;
}
