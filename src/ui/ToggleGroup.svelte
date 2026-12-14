<script lang="ts">
  interface Props {
    label: string;
    options: readonly string[];
    selected: number;
    onchange: (index: number) => void;
  }

  const { label, options, selected, onchange }: Props = $props();
  const id = $props.id();
</script>

<div class="field">
  <span {id}>{label}</span>
  <div role="group" aria-labelledby={id}>
    {#each options as option, index (option)}
      <button
        type="button"
        class="choice"
        aria-pressed={index === selected}
        onclick={() => {
          onchange(index);
        }}
      >
        {option}
      </button>
    {/each}
  </div>
</div>

<style>
  [role='group'] {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-s);
    color: var(--text);
  }
</style>
