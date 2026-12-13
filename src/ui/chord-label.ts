import type { Triad } from '$core/theory';

/** How a chord is named on the page: its symbol, then its Roman numeral. */
export function chordLabel(triad: Triad): string {
  return `${triad.symbol} · ${triad.roman}`;
}
