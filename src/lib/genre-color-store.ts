import { writable } from 'svelte/store';
import { defaultGenreColors, parseGenreColors, storageKey, type GenreColors } from './genre-colors.ts';

function readSaved(): GenreColors {
  try { return parseGenreColors(localStorage.getItem(storageKey)); } catch { return defaultGenreColors(); }
}

/** Shared by all plans in this browser. */
export const genreColors = writable<GenreColors>(typeof localStorage === 'undefined' ? defaultGenreColors() : readSaved());

/** Returns false when the browser blocks storage; colors still apply until the page closes. */
export function saveGenreColors(colors: GenreColors): boolean {
  genreColors.set(colors);
  try { localStorage.setItem(storageKey, JSON.stringify(colors)); return true; } catch { return false; }
}
