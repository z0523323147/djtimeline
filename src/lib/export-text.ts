import { formatTime } from './documents.ts';
import type { Track } from './parser.ts';
import type { Filters } from './search.ts';

const peakMarker = 'הפגזות';

/**
 * Writes tracks in the original notes format so the text can be imported back:
 * a time line when the time jumps, a (Genre) line when the genre changes,
 * then titles with peak / download (--) / idea (///) markers.
 */
export function notesText(tracks: readonly Track[]): string {
  const lines: string[] = [];
  let previous: Track | undefined;
  for (const track of tracks) {
    const time = timeLine(track, previous);
    if (time) lines.push(time);
    if (!previous || previous.genre.trim().toLocaleLowerCase() !== track.genre.trim().toLocaleLowerCase()) lines.push('(' + track.genre.trim() + ')');
    lines.push([track.title.trim(), track.isBanger ? peakMarker : '', track.isToDownload ? '--' : '', track.isMyIdea ? '///' : ''].filter(Boolean).join(' '));
    previous = track;
  }
  return lines.join('\n') + (lines.length ? '\n' : '');
}

/** Authored tracks get their own start when it doesn't follow on; imported tracks keep their source time line. */
function timeLine(track: Track, previous: Track | undefined): string {
  if (track.time === 'Unscheduled') return '';
  if (track.authored) return !previous || previous.end !== track.start ? formatTime(track.start) : '';
  return !previous || previous.blockId !== track.blockId ? track.time : '';
}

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
