<script lang="ts">
  import { FUNCTION_ORDER, FUNCTION_TEXT } from './function-copy.js';
</script>

<div class="legend">
  {#each FUNCTION_ORDER as name (name)}
    <p><span class="swatch" data-function={name}></span>{FUNCTION_TEXT[name]}</p>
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
    width: var(--swatch-size);
    height: var(--swatch-size);
    border-radius: var(--space-xs);
    background: var(--function);
  }
</style>
