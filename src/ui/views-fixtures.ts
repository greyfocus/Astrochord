import { seededRandom } from '$core/random';
import { vi } from 'vitest';
import type { Degree } from '$core/theory';
import { DEFAULT_PARTS } from '$state/parts';
import type { Parts } from '$state/parts';
import { DEFAULT_STATE } from '$state/saved';
import type { SavedState } from '$state/saved';
import { TEST_CATALOGUE } from './app-fixtures';
import { Studio } from './studio.svelte.js';

/** A studio over C major triads with these degrees and parts, as the page would derive it. */
export function studioOf(
  degrees: readonly Degree[],
  parts: Partial<Parts> = {},
  settings: Partial<SavedState['settings']> = {},
): Studio {
  return new Studio(
    {
      ...DEFAULT_STATE,
      settings: { ...DEFAULT_STATE.settings, ...settings },
      progression: degrees.map((degree) => ({ degree, borrowed: false, seventh: false })),
      parts: { ...DEFAULT_PARTS, ...parts },
    },
    vi.fn(),
    TEST_CATALOGUE,
    seededRandom(1),
  );
}
