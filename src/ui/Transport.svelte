<script lang="ts">
  interface Props {
    playing: boolean;
    disabled: boolean;
    ontoggle: () => void;
  }

  const { playing, disabled, ontoggle }: Props = $props();
</script>

<button type="button" {disabled} onclick={ontoggle}>{playing ? 'Stop' : 'Play'}</button>

<style>
  button {
    min-width: 44px;
    min-height: 44px;
    padding: 0.5rem 1.5rem;
    border: 1px solid var(--accent);
    border-radius: 0.5rem;
    background: var(--accent-bg);
    color: inherit;
    font: inherit;
  }

  button:disabled {
    opacity: 0.5;
    border-color: var(--border);
  }
</style>
