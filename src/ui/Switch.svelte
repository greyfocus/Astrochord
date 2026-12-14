<script lang="ts">
  interface Props {
    label: string;
    on: boolean;
    ontoggle: () => void;
  }

  const { label, on, ontoggle }: Props = $props();
</script>

<button type="button" class="choice" aria-pressed={on} onclick={ontoggle}>
  {label}
</button>
