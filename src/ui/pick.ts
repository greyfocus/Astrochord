/** The value at the index a select or toggle group reports, or `fallback` for an index outside the list. */
export function pick<T>(values: readonly T[], index: number, fallback: T): T {
  return values[index] ?? fallback;
}
