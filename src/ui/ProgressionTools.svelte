<script lang="ts">
  import { ROLL_PROGRESSION_HINT, ROLL_PROGRESSION_LABEL, UNDO_LABEL } from './preset-copy.js';

  interface Props {
    canUndo: boolean;
    onroll: () => void;
    onundo: () => void;
  }

  const { canUndo, onroll, onundo }: Props = $props();

  let roll = $state<HTMLButtonElement>();

  /** Undo removes its own button, so focus moves to the roll button. */
  function undo(): void {
    onundo();
    roll?.focus();
  }
</script>

<div class="tools">
  <button type="button" class="choice" bind:this={roll} onclick={onroll}>
    {ROLL_PROGRESSION_LABEL}
  </button>
  <p class="hint">{ROLL_PROGRESSION_HINT}</p>
  {#if canUndo}
    <button type="button" class="choice" aria-label={UNDO_LABEL} onclick={undo}> Undo </button>
  {/if}
</div>

<style>
  .tools {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-s);
  }

  .hint {
    flex-basis: 100%;
    margin: 0;
  }
</style>
