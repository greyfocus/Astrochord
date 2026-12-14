<script lang="ts">
  import type { SoundId, SoundInfo } from '$core/sound';

  import { pick } from './pick.js';
  import SelectField from './SelectField.svelte';

  interface Props {
    /** The sound the part plays: the saved one, or the one that replaces it. */
    sound: SoundInfo;
    sounds: readonly SoundInfo[];
    onchange: (id: SoundId) => void;
  }

  const { sound, sounds, onchange }: Props = $props();

  function choose(index: number): void {
    onchange(pick(sounds, index, sound).id);
  }
</script>

<SelectField
  label="Sound"
  options={sounds.map((s) => s.name)}
  selected={sounds.findIndex((s) => s.id === sound.id)}
  onchange={choose}
/>
