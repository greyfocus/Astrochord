<script lang="ts">
  import { ROLL_PROGRESSION_HINT } from './preset-copy.js';

  interface Props {
    canUndo: boolean;
    onroll: () => void;
    onundo: () => void;
  }

  const { canUndo, onroll, onundo }: Props = $props();
</script>

<div class="tools">
  <button type="button" onclick={onroll}>Roll a progression</button>
  {#if canUndo}
    <button type="button" aria-label="Undo: bring back your previous progression" onclick={onundo}>
      Undo
    </button>
  {/if}
  <p class="hint">{ROLL_PROGRESSION_HINT}</p>
</div>

<style>
  .tools {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-s);
  }

  button {
    min-width: var(--touch-target);
    min-height: var(--touch-target);
    padding: var(--space-s) var(--space-m);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
    color: inherit;
    font: inherit;
  }

  .hint {
    flex-basis: 100%;
    margin: 0;
  }
</style>
