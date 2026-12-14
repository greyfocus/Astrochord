<script lang="ts">
  import type { Sequence } from '$core/arrangement';
  import type { Chord } from '$core/harmony';
  import { barNotes } from '$core/readout';
  import { displayName } from '$core/theory';
  import type { Meter } from '$core/time';

  import { chordLabel } from './chord-label.js';
  import { NOTES_HINT } from './views-copy.js';

  interface Props {
    sequence: Sequence;
    chords: readonly Chord[];
    meter: Meter;
    /** The index of the chord sounding now, or null. */
    current: number | null;
  }

  const { sequence, chords, meter, current }: Props = $props();
  const bars = $derived(barNotes(sequence, 'chords', meter));
</script>

<section aria-labelledby="notes-title" class="notes">
  <h2 id="notes-title">Notes</h2>
  <p class="hint">{NOTES_HINT}</p>
  <ol>
    {#each chords as chord, index (index)}
      <li aria-current={current === index ? 'true' : undefined}>
        {chordLabel(chord)}: {(bars[index] ?? []).map((n) => displayName(n.name)).join(' ')}
      </li>
    {/each}
  </ol>
</section>

<style>
  ol {
    margin: var(--space-s) 0 0;
    padding: 0;
    list-style: none;
  }

  li {
    padding: var(--space-xs) var(--space-s);
    border-left: var(--function-border) solid transparent;
  }

  li[aria-current='true'] {
    border-left-color: var(--accent);
    background: var(--accent-bg);
  }
</style>
