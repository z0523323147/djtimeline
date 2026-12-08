import test from 'node:test';
import assert from 'node:assert/strict';
import { get } from 'svelte/store';
import { defaultGenreColors } from '../src/lib/genre-colors.ts';

test('genre colors load and save without crashing when browser storage is blocked', async () => {
  // Some browsers throw as soon as the page reads `localStorage`.
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() { throw new DOMException('Blocked', 'SecurityError'); },
  });
  try {
    const store = await import('../src/lib/genre-color-store.ts');
    assert.deepEqual(get(store.genreColors), defaultGenreColors());
    assert.equal(store.saveGenreColors(defaultGenreColors()), false);
  } finally {
    delete (globalThis as { localStorage?: Storage }).localStorage;
  }
});
