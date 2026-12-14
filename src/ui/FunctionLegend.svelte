<script lang="ts">
  const FUNCTIONS = [
    { name: 'tonic', text: 'Tonic: home, stable and resolved.' },
    { name: 'subdominant', text: 'Subdominant: moving away from home.' },
    { name: 'dominant', text: 'Dominant: tension that wants to resolve home.' },
  ] as const;
</script>

<div class="legend">
  {#each FUNCTIONS as { name, text } (name)}
    <p><span class="swatch" data-function={name}></span>{text}</p>
  {/each}
</div>

<style>
  .legend {
    font-size: var(--small-text);
    color: var(--muted);
  }

  p {
    display: flex;
    align-items: center;
    gap: var(--space-s);
    margin: var(--space-xs) 0;
  }

  .swatch {
    width: 1rem;
    height: 1rem;
    border-radius: var(--space-xs);
  }

  .swatch[data-function='tonic'] {
    background: var(--tonic);
  }

  .swatch[data-function='subdominant'] {
    background: var(--subdominant);
  }

  .swatch[data-function='dominant'] {
    background: var(--dominant);
  }
</style>
