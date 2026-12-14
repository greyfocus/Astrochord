import { expect, test } from 'vitest';
import { pick } from './pick';

test('picks the value at the index, or the fallback outside the list', () => {
  expect(pick(['a', 'b'], 1, 'z')).toBe('b');
  expect(pick(['a', 'b'], 2, 'z')).toBe('z');
  expect(pick(['a', 'b'], -1, 'z')).toBe('z');
});
