import { writable } from 'svelte/store';
import { defaultGenreColors, parseGenreColors, storageKey, type GenreColors } from './genre-colors.ts';

function readSaved(): GenreColors {
  try { return parseGenreColors(localStorage.getItem(storageKey)); } catch { return defaultGenreColors(); }
}

/** Shared by all plans in this browser. */
// readSaved also covers server builds and blocked storage, where even reading `localStorage` throws.
export const genreColors = writable<GenreColors>(readSaved());

/** Returns false when the browser blocks storage; colors still apply until the page closes. */
export function saveGenreColors(colors: GenreColors): boolean {
  genreColors.set(colors);
  try { localStorage.setItem(storageKey, JSON.stringify(colors)); return true; } catch { return false; }
}
