import type { ChordSymbol, NoteName, RomanNumeral } from './types';

/** The text with ♯ and ♭ glyphs. A `b` is a flat only after a note letter, an accidental or a digit. */
export function displayName(text: NoteName | ChordSymbol | RomanNumeral): string {
  return text.replaceAll('#', '♯').replace(/(?<=[A-Ga-g♭♯\d])b/g, '♭');
}
