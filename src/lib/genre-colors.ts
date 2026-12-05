/** The six fixed colors. The first one, 'hip', is the red group that also drives In/Out arrows. */
export const genreColorIds = ['hip', 'cyan', 'yellow', 'green', 'purple', 'orange'] as const;
export type GenreColorId = typeof genreColorIds[number];
export type GenreColors = Record<GenreColorId, string[]>;

export const genreColorNames: Record<GenreColorId, string> = {
  hip: 'Red group', cyan: 'Cyan', yellow: 'Yellow', green: 'Green', purple: 'Purple', orange: 'Orange',
};
export const genreColorVar: Record<GenreColorId, string> = {
  hip: 'var(--hip)', cyan: 'var(--cyan)', yellow: 'var(--genre-yellow)',
  green: 'var(--genre-green)', purple: 'var(--genre-purple)', orange: 'var(--genre-orange)',
};

/** Genres not placed in any group use this color. */
export const otherColor: GenreColorId = 'cyan';
export const storageKey = 'party-map-genre-colors';

/** Word genres ignore spaces and hyphens (Hip hop = hip-hop = HipHop). Number genres keep them, so "1 00" is not "100". */
export function genreKey(genre: string) {
  const key = genre.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
  return /\d/.test(key) ? key.replace(/\s+/g, ' ') : key.replace(/[-\s]/g, '');
}

export function defaultGenreColors(): GenreColors {
  return { hip: ['Hip hop', '100', 'Dancehall'], cyan: [], yellow: [], green: [], purple: [], orange: [] };
}

/** Which color a genre gets. Unknown genres fall back to the "other" color. */
export function genreColorId(genre: string, colors: GenreColors): GenreColorId {
  const key = genreKey(genre);
  for (const id of genreColorIds) if (colors[id].some(g => genreKey(g) === key)) return id;
  return otherColor;
}
export const isRedGroup = (genre: string, colors: GenreColors) => genreColorId(genre, colors) === 'hip';
export const genreColor = (genre: string, colors: GenreColors) => genreColorVar[genreColorId(genre, colors)];

/** Put a genre in one color only: it is removed from every other color first. */
export function assignGenre(colors: GenreColors, genre: string, id: GenreColorId): GenreColors {
  const clean = genre.trim();
  if (!clean) return colors;
  const next = removeGenre(colors, clean);
  next[id] = [...next[id], clean];
  return next;
}
export function removeGenre(colors: GenreColors, genre: string): GenreColors {
  const key = genreKey(genre);
  const next = defaultGenreColors();
  for (const id of genreColorIds) next[id] = colors[id].filter(g => genreKey(g) !== key);
  return next;
}

/** Saved data is untrusted: keep only known colors, short text and one color per genre. */
export function parseGenreColors(raw: string | null): GenreColors {
  if (!raw) return defaultGenreColors();
  const saved = JSON.parse(raw) as Record<string, unknown>;
  if (!saved || typeof saved !== 'object') throw new Error('Invalid genre colors.');
  let colors: GenreColors = { hip: [], cyan: [], yellow: [], green: [], purple: [], orange: [] };
  for (const id of genreColorIds) {
    const list = saved[id];
    if (!Array.isArray(list)) continue;
    for (const g of list.slice(0, 200)) if (typeof g === 'string' && g.trim() && g.length <= 120) colors = assignGenre(colors, g, id);
  }
  return colors;
}
