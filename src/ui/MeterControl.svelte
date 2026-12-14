<script lang="ts">
  import { METERS } from '$core/time';
  import type { Meter } from '$core/time';

  interface Props {
    meter: Meter;
    onchange: (meter: Meter) => void;
  }

  const { meter, onchange }: Props = $props();
</script>

<div role="group" aria-label="Time signature">
  {#each METERS as option (option)}
    <button
      type="button"
      aria-pressed={option === meter}
      onclick={() => {
        onchange(option);
      }}
    >
      {option}
    </button>
  {/each}
</div>
<p class="hint">
  Time signature: how beats group in a bar. 4/4 counts four, 3/4 three, like a waltz, and 6/8 two
  groups of three.
</p>

<style>
  div {
    display: flex;
    gap: var(--space-s);
  }

  button {
    min-width: var(--touch-target);
    min-height: var(--touch-target);
    padding: var(--space-s) 1rem;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
    color: inherit;
    font: inherit;
  }

  button[aria-pressed='true'] {
    border-color: var(--accent);
    background: var(--accent-bg);
  }
</style>
