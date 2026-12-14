<script lang="ts">
  import type { Chord } from '$core/harmony';

  import { chordLabel } from './chord-label.js';

  interface Props {
    chords: readonly Chord[];
    disabled: boolean;
    onpick: (chord: Chord) => void;
  }

  const { chords, disabled, onpick }: Props = $props();
</script>

<section aria-labelledby="palette-hint">
  <p class="hint">
    Roman numerals count the chord's step in the key: I is home; capitals are major, small letters
    minor, ° diminished.
  </p>
  <div class="buttons">
    {#each chords as chord (chord.degree)}
      <button
        type="button"
        {disabled}
        onclick={() => {
          onpick(chord);
        }}
      >
        {chordLabel(chord)}
      </button>
    {/each}
  </div>
  <p class="hint" id="palette-hint">Tap a chord to hear it and add it to your progression.</p>
</section>

<style>
  .hint {
    margin: var(--space-s) 0;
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
