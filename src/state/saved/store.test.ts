import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_STATE, loadState, saveState, STORAGE_KEY, type KeyValueStore } from './index';

describe('loadState and saveState', () => {
  it('load the defaults when reading throws', () => {
    const store: KeyValueStore = {
      getItem: () => {
        throw new DOMException('denied', 'SecurityError');
      },
      setItem: vi.fn(),
    };

    expect(loadState(store)).toEqual(DEFAULT_STATE);
  });

  it('save without throwing when the store is full', () => {
    const store: KeyValueStore = {
      getItem: () => null,
      setItem: () => {
        throw new DOMException('full', 'QuotaExceededError');
      },
    };

    expect(() => {
      saveState(store, DEFAULT_STATE);
    }).not.toThrow();
  });

  it('use the defaults and save nothing without a store', () => {
    expect(loadState(null)).toEqual(DEFAULT_STATE);
    expect(() => {
      saveState(null, DEFAULT_STATE);
    }).not.toThrow();
  });

  it('write under the storage key', () => {
    const setItem = vi.fn();

    saveState({ getItem: () => null, setItem }, DEFAULT_STATE);

    expect(setItem).toHaveBeenCalledWith(STORAGE_KEY, expect.any(String));
  });
});
