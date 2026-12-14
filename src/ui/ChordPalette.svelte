<script lang="ts">
  import type { ScaleChord } from '$core/theory';

  import { chordLabel } from './chord-label.js';

  interface Props {
    triads: readonly ScaleChord[];
    disabled: boolean;
    onpick: (triad: ScaleChord) => void;
  }

  const { triads, disabled, onpick }: Props = $props();
</script>

<section aria-labelledby="palette-hint">
  <p class="hint">
    Roman numerals count the chord's step in the key: I is home; capitals are major, small letters
    minor, ° diminished.
  </p>
  <div class="buttons">
    {#each triads as triad (triad.degree)}
      <button
        type="button"
        {disabled}
        onclick={() => {
          onpick(triad);
        }}
      >
        {chordLabel(triad)}
      </button>
    {/each}
  </div>
  <p class="hint" id="palette-hint">Tap a chord to hear it and add it to your progression.</p>
</section>

<style>
  .hint {
    margin: var(--space-s) 0;
    font-size: var(--small-text);
    color: var(--muted);
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-s);
  }

  button {
    min-width: var(--touch-target);
    min-height: var(--touch-target);
    padding: var(--space-s) 0.9rem;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
    color: inherit;
    font: inherit;
  }

  button:disabled {
    opacity: var(--disabled-opacity);
  }
</style>
