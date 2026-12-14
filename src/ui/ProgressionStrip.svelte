<script lang="ts">
  import type { ScaleChord } from '$core/theory';

  import { chordLabel } from './chord-label.js';

  interface Props {
    chords: readonly ScaleChord[];
    /** The index of the chord sounding now, or null. */
    current: number | null;
    full: boolean;
    onremove: (index: number) => void;
    onclear: () => void;
  }

  const { chords, current, full, onremove, onclear }: Props = $props();
</script>

<section aria-labelledby="progression-title">
  <h2 id="progression-title">Your progression</h2>
  {#if chords.length === 0}
    <p class="note">Tap a chord to start.</p>
  {:else}
    <ol>
      {#each chords as chord, index (index)}
        <li class:current={current === index} aria-current={current === index ? 'true' : undefined}>
          <span>{chordLabel(chord)}</span>
          <button
            type="button"
            class="remove"
            aria-label="Remove {chord.symbol}, chord {index + 1}"
            onclick={() => {
              onremove(index);
            }}
          >
            ×
          </button>
        </li>
      {/each}
    </ol>
    <button type="button" class="clear" onclick={onclear}>Clear</button>
  {/if}
  {#if full}
    <p class="note">Eight chords is the most.</p>
  {/if}
</section>

<style>
  h2 {
    margin: 0 0 var(--space-s);
    font-size: 1.1rem;
  }

  .note {
    margin: var(--space-s) 0;
    font-size: var(--small-text);
    color: var(--muted);
  }

  ol {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-s);
    margin: 0 0 0.75rem;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    padding-left: 0.75rem;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
  }

  li.current {
    border-color: var(--accent);
    background: var(--accent-bg);
  }

  button {
    min-width: var(--touch-target);
    min-height: var(--touch-target);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
    color: inherit;
    font: inherit;
  }

  .remove {
    border: 0;
    background: transparent;
  }
</style>
