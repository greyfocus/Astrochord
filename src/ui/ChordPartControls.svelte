<script lang="ts">
  import { PATTERN_IDS, pattern } from '$core/rhythm';
  import type { SoundInfo } from '$core/sound';
  import type { Meter } from '$core/time';
  import { VOICING_STYLES } from '$core/voicing';
  import type { ChordPartSettings } from '$state/parts';

  import PartSection from './PartSection.svelte';
  import { PATTERN_HINTS, VOICE_LEADING_HINT, VOICING_HINT, VOICING_LABELS } from './part-copy.js';
  import { pick } from './pick.js';
  import SelectField from './SelectField.svelte';
  import Switch from './Switch.svelte';
  import ToggleGroup from './ToggleGroup.svelte';

  interface Props {
    settings: ChordPartSettings;
    /** The sound the part plays: the saved one, or the one that replaces it. */
    sound: SoundInfo;
    sounds: readonly SoundInfo[];
    meter: Meter;
    onchange: (change: Partial<ChordPartSettings>) => void;
  }

  const { settings, sound, sounds, meter, onchange }: Props = $props();

  const patternNames = $derived(PATTERN_IDS.map((id) => pattern(id, meter).name));
  const summary = $derived(
    `Chord part: ${VOICING_LABELS[settings.voicing]}, ${pattern(settings.pattern, meter).name}, ${sound.name}${settings.voiceLeading ? ', voice leading' : ''}`,
  );

  function chooseVoicing(index: number): void {
    onchange({ voicing: pick(VOICING_STYLES, index, settings.voicing) });
  }

  function choosePattern(index: number): void {
    onchange({ pattern: pick(PATTERN_IDS, index, settings.pattern) });
  }

  function chooseSound(index: number): void {
    onchange({ sound: pick(sounds, index, sound).id });
  }
</script>

<PartSection {summary}>
  <ToggleGroup
    label="Voicing"
    options={VOICING_STYLES.map((style) => VOICING_LABELS[style])}
    selected={VOICING_STYLES.indexOf(settings.voicing)}
    onchange={chooseVoicing}
  />
  <p class="hint">{VOICING_HINT}</p>
  <Switch
    label="Voice leading"
    on={settings.voiceLeading}
    ontoggle={() => {
      onchange({ voiceLeading: !settings.voiceLeading });
    }}
  />
  <p class="hint">{VOICE_LEADING_HINT}</p>
  <SelectField
    label="Rhythm"
    options={patternNames}
    selected={PATTERN_IDS.indexOf(settings.pattern)}
    onchange={choosePattern}
  />
  <p class="hint">{PATTERN_HINTS[settings.pattern]}</p>
  <SelectField
    label="Sound"
    options={sounds.map((s) => s.name)}
    selected={sounds.findIndex((s) => s.id === sound.id)}
    onchange={chooseSound}
  />
</PartSection>
