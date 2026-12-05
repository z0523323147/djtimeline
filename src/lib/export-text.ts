import type { Track } from './parser.ts';
import type { Filters } from './search.ts';

/** One track name per line: no times, genres or markers. */
export function titlesText(tracks: readonly Track[]): string {
  const lines = tracks.map(t => t.title.trim()).filter(Boolean);
  return lines.join('\n') + (lines.length ? '\n' : '');
}

/** What the track list currently shows: filtered tracks, all tracks, or the selected section. */
export function viewTracks(tracks: readonly Track[], selectedSection: number | undefined, allTracks: boolean, active: boolean, matchesFilters: (t: Track) => boolean): Track[] {
  if (active) return tracks.filter(matchesFilters);
  if (allTracks || selectedSection === undefined) return [...tracks];
  return tracks.filter(t => t.sectionId === selectedSection);
}

/** Short words describing the view, used in the preview and the file name. */
export function viewLabel(filters: Filters, active: boolean, allTracks: boolean, sectionGenre: string | undefined): string[] {
  if (!active) return [allTracks || !sectionGenre ? 'All tracks' : sectionGenre];
  return [filters.genre, filters.isBanger ? 'Peaks' : '', filters.isToDownload ? 'Downloads' : '', filters.isMyIdea ? 'Ideas' : '', filters.query.trim() ? '"' + filters.query.trim() + '"' : ''].filter(Boolean);
}

export function textFileName(planName: string, label: string[]): string {
  const name = [planName, ...label].join(' – ').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
  return (name || 'party-map') .slice(0, 150) + '.txt';
}
