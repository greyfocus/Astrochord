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
  <label for={id}>{label}</label>
  <select
    {id}
    onchange={(event) => {
      onchange(event.currentTarget.selectedIndex);
    }}
  >
    {#each options as option, index (option)}
      <option selected={index === selected}>{option}</option>
    {/each}
  </select>
</div>

<style>
  select {
    min-height: var(--touch-target);
    padding: var(--space-s);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
    color: var(--text);
    font: inherit;
  }
</style>
