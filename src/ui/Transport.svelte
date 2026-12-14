<script lang="ts">
  interface Props {
    playing: boolean;
    disabled: boolean;
    ontoggle: () => void;
  }

  const { playing, disabled, ontoggle }: Props = $props();
</script>

<div class="transport">
  <button type="button" {disabled} onclick={ontoggle}>{playing ? 'Stop' : 'Play'}</button>
</div>

<style>
  .transport {
    position: sticky;
    bottom: 0;
    padding: var(--space-s) 0;
    background: var(--surface);
  }

  button {
    min-width: var(--touch-target);
    min-height: var(--touch-target);
    padding: var(--space-s) 1.5rem;
    border: 1px solid var(--accent);
    border-radius: var(--radius);
    background: var(--accent-bg);
    color: inherit;
    font: inherit;
  }

  button:disabled {
    opacity: var(--disabled-opacity);
    border-color: var(--border);
  }
</style>
