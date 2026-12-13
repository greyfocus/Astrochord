<script lang="ts">
  import type { Triad } from '$core/theory';

  import { chordLabel } from './chord-label.js';

  interface Props {
    triads: readonly Triad[];
    disabled: boolean;
    onpick: (triad: Triad) => void;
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
    margin: 0.5rem 0;
    font-size: 0.9rem;
    color: var(--muted);
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  button {
    min-width: 44px;
    min-height: 44px;
    padding: 0.5rem 0.9rem;
    border: 1px solid var(--border);
    border-radius: 0.5rem;
    background: var(--surface);
    color: inherit;
    font: inherit;
  }

  button:disabled {
    opacity: 0.5;
  }
</style>
