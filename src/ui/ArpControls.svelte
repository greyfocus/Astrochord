<script lang="ts">
  import { ARP_GATES, ARP_MODES, ARP_OCTAVES, ARP_RATES } from '$core/arpeggio';
  import type { SoundId, SoundInfo } from '$core/sound';
  import type { ArpPartSettings } from '$state/parts';

  import { pick } from './pick.js';
  import PartSection from './PartSection.svelte';
  import { ROLL_ARP_HINT } from './preset-copy.js';
  import {
    ARP_GATE_HINT,
    ARP_GATE_LABELS,
    ARP_HINT,
    ARP_OCTAVES_HINT,
    ARP_MODE_HINTS,
    ARP_MODE_LABELS,
    ARP_RATE_HINT,
    octavesLabel,
  } from './part-copy.js';
  import SelectField from './SelectField.svelte';
  import SoundField from './SoundField.svelte';
  import Switch from './Switch.svelte';
  import ToggleGroup from './ToggleGroup.svelte';

  interface Props {
    settings: ArpPartSettings;
    /** The sound the part plays: the saved one, or the one that replaces it. */
    sound: SoundInfo;
    sounds: readonly SoundInfo[];
    onchange: (change: Partial<ArpPartSettings>) => void;
    onroll: () => void;
  }

  const { settings, sound, sounds, onchange, onroll }: Props = $props();

  const summary = $derived(
    settings.on
      ? `Arpeggiator: ${ARP_MODE_LABELS[settings.mode]}, ${settings.rate}, ${octavesLabel(settings.octaves)}, ${ARP_GATE_LABELS[settings.gate]}, ${sound.name}`
      : 'Arpeggiator: off',
  );

  function chooseMode(index: number): void {
    onchange({ mode: pick(ARP_MODES, index, settings.mode) });
  }

  function chooseRate(index: number): void {
    onchange({ rate: pick(ARP_RATES, index, settings.rate) });
  }

  function chooseOctaves(index: number): void {
    onchange({ octaves: pick(ARP_OCTAVES, index, settings.octaves) });
  }

  function chooseGate(index: number): void {
    onchange({ gate: pick(ARP_GATES, index, settings.gate) });
  }

  function chooseSound(id: SoundId): void {
    onchange({ sound: id });
  }
</script>

<PartSection {summary}>
  <Switch
    label="Arpeggiator"
    on={settings.on}
    ontoggle={() => {
      onchange({ on: !settings.on });
    }}
  />
  <p class="hint">{ARP_HINT}</p>
  <fieldset disabled={!settings.on}>
    <SelectField
      label="Mode"
      options={ARP_MODES.map((mode) => ARP_MODE_LABELS[mode])}
      selected={ARP_MODES.indexOf(settings.mode)}
      onchange={chooseMode}
    />
    {#if ARP_MODE_HINTS[settings.mode] !== undefined}
      <p class="hint">{ARP_MODE_HINTS[settings.mode]}</p>
    {/if}
    {#if settings.mode === 'random'}
      <button type="button" class="roll" onclick={onroll}>Roll again</button>
      <p class="hint">{ROLL_ARP_HINT}</p>
    {/if}
    <ToggleGroup
      label="Rate"
      options={ARP_RATES}
      selected={ARP_RATES.indexOf(settings.rate)}
      onchange={chooseRate}
    />
    <p class="hint">{ARP_RATE_HINT}</p>
    <ToggleGroup
      label="Octaves"
      options={ARP_OCTAVES.map((octaves) => String(octaves))}
      selected={ARP_OCTAVES.indexOf(settings.octaves)}
      onchange={chooseOctaves}
    />
    <p class="hint">{ARP_OCTAVES_HINT}</p>
    <ToggleGroup
      label="Gate"
      options={ARP_GATES.map((gate) => ARP_GATE_LABELS[gate])}
      selected={ARP_GATES.indexOf(settings.gate)}
      onchange={chooseGate}
    />
    <p class="hint">{ARP_GATE_HINT}</p>
    <SoundField {sound} {sounds} onchange={chooseSound} />
  </fieldset>
</PartSection>

<style>
  fieldset {
    display: flex;
    flex-direction: column;
    gap: var(--space-s);
    margin: 0;
    padding: 0;
    border: 0;
    min-width: 0;
  }

  .roll {
    align-self: flex-start;
    min-height: var(--touch-target);
    padding: var(--space-s) var(--space-m);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
    color: inherit;
    font: inherit;
  }

  fieldset:disabled {
    opacity: var(--disabled-opacity);
  }
</style>
