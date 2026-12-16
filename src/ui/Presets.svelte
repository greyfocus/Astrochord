<script lang="ts">
  import { PRESET_STYLES, presetsOf } from '$core/presets';
  import type { Preset, PresetStyle } from '$core/presets';
  import type { PitchClass, ScaleName } from '$core/theory';

  import { pick } from './pick.js';
  import PartSection from './PartSection.svelte';
  import { PRESETS_HINT, PRESETS_SUMMARY, STYLE_LABELS, presetLabel } from './preset-copy.js';
  import ToggleGroup from './ToggleGroup.svelte';

  interface Props {
    tonic: PitchClass;
    scale: ScaleName;
    onload: (preset: Preset) => void;
  }

  const { tonic, scale, onload }: Props = $props();
  const id = $props.id();

  let style = $state<PresetStyle>('pop');
  function noteId(preset: Preset): string {
    return `${id}-${preset.id}`;
  }

  function chooseStyle(index: number): void {
    style = pick(PRESET_STYLES, index, style);
  }

  const presets = $derived(presetsOf(style));
</script>

<PartSection summary={PRESETS_SUMMARY}>
  <ToggleGroup
    label="Style"
    options={PRESET_STYLES.map((name) => STYLE_LABELS[name])}
    selected={PRESET_STYLES.indexOf(style)}
    onchange={chooseStyle}
  />
  <p class="hint">{PRESETS_HINT}</p>
  <ul class="presets">
    {#each presets as preset (preset.id)}
      <li>
        <button
          type="button"
          aria-describedby={noteId(preset)}
          onclick={() => {
            onload(preset);
          }}
        >
          {presetLabel(preset, tonic, scale)}
        </button>
        <p class="hint" id={noteId(preset)}>{preset.note}</p>
      </li>
    {/each}
  </ul>
</PartSection>

<style>
  ul {
    display: flex;
    flex-direction: column;
    gap: var(--space-s);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  button {
    min-height: var(--touch-target);
    padding: var(--space-s) var(--space-m);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
    color: inherit;
    font: inherit;
    text-align: left;
    overflow-wrap: anywhere;
  }
</style>
