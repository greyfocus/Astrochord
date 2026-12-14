import { describe, expect, it } from 'vitest';
import { soundId } from '$core/sound';
import { DEFAULT_PARTS } from '$state/parts';
import { parseParts } from './parse-parts';

const FULL = {
  chords: { voicing: 'spread', voiceLeading: false, pattern: 'ballad', sound: 'pluck' },
  arp: { on: true, mode: 'alberti', rate: '1/16', octaves: 3, gate: 'long', sound: 'soft-pad' },
};

const PARSED = parseParts(FULL);

describe('parseParts', () => {
  it('reads a full record', () => {
    expect(PARSED).toEqual({
      chords: { voicing: 'spread', voiceLeading: false, pattern: 'ballad', sound: 'pluck' },
      arp: { on: true, mode: 'alberti', rate: '1/16', octaves: 3, gate: 'long', sound: 'soft-pad' },
    });
  });

  it.each([undefined, null, [], 'parts', 3])('gives the defaults for %j', (value) => {
    expect(parseParts(value)).toEqual(DEFAULT_PARTS);
  });

  it('gives the defaults for a part that is not a record', () => {
    expect(parseParts({ ...FULL, chords: null }).chords).toEqual(DEFAULT_PARTS.chords);
    expect(parseParts({ ...FULL, arp: [] }).arp).toEqual(DEFAULT_PARTS.arp);
  });

  it.each([
    ['chords', 'voicing', 'wide'],
    ['chords', 'voiceLeading', 'yes'],
    ['chords', 'pattern', 'samba'],
    ['arp', 'on', 1],
    ['arp', 'mode', 'chaos'],
    ['arp', 'rate', '1/32'],
    ['arp', 'octaves', 4],
    ['arp', 'octaves', 1.5],
    ['arp', 'gate', 'staccato'],
  ] as const)('falls back for %s.%s = %j and keeps the other fields', (part, field, value) => {
    const other = part === 'chords' ? 'arp' : 'chords';
    const parsed = parseParts({ ...FULL, [part]: { ...FULL[part], [field]: value } });
    const defaults = new Map<string, unknown>(Object.entries(DEFAULT_PARTS[part]));

    expect(parsed[part]).toEqual({ ...PARSED[part], [field]: defaults.get(field) });
    expect(parsed[other]).toEqual(PARSED[other]);
  });

  it('keeps a sound id of the right shape and drops anything else', () => {
    const sound = (value: unknown) =>
      parseParts({ ...FULL, chords: { ...FULL.chords, sound: value } }).chords.sound;

    expect(sound('pluck')).toBe(soundId('pluck'));
    expect(sound(null)).toBeNull();
    expect(sound('Pluck!')).toBeNull();
    expect(sound(42)).toBeNull();
    expect(sound('')).toBeNull();
  });

  it('applies the same sound rule to the arpeggiator', () => {
    expect(parseParts({ ...FULL, arp: { ...FULL.arp, sound: 'Nope' } }).arp.sound).toBeNull();
  });
});
