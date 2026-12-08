import test from 'node:test';
import assert from 'node:assert/strict';
import { documentModel, type PlanDocument } from '../src/lib/documents.ts';
import { parseNotes } from '../src/lib/parser.ts';
import { emptyFilters, matches } from '../src/lib/search.ts';
import { titlesText, textFileName, viewLabel, viewTracks } from '../src/lib/export-text.ts';

const song = (n: number, start: number, genre: string, flags: Partial<{ isBanger: boolean; isToDownload: boolean; isMyIdea: boolean }> = {}, end = start + 2) => ({
  uid: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`, kind: 'song' as const, title: 'Track ' + n, originalTitle: 'Track ' + n,
  isBanger: false, isToDownload: false, isMyIdea: false, ...flags, timing: { start, end, genre },
});
const doc: PlanDocument = { version: 2, events: [
  song(1, 1380, 'House', { isToDownload: true }), song(2, 1382, 'House'), song(3, 1384, 'Hip hop', { isBanger: true, isMyIdea: true }),
  song(4, 1440, 'House', { isToDownload: true }),
] };

test('export text lists track names only, without times, genres or markers', () => {
  assert.equal(titlesText(documentModel(doc).tracks), 'Track 1\nTrack 2\nTrack 3\nTrack 4\n');
  assert.equal(titlesText([]), '');
  const notes = parseNotes('12:30\n(Afro tech)\nFirst (Club mix) ---\nSecond ///\n(Hip hop) הפגזות\nשיר שלישי\n');
  assert.equal(titlesText(notes.tracks), 'First (Club mix)\nSecond\nשיר שלישי\n');
});

test('the export follows filters, the selected section or all tracks', () => {
  const model = documentModel(doc);
  const filters = { ...emptyFilters(), genre: 'House', isToDownload: true };
  const filtered = viewTracks(model.tracks, 0, false, true, t => matches(t, filters));
  assert.equal(titlesText(filtered), 'Track 1\nTrack 4\n');
  assert.deepEqual(viewTracks(model.tracks, 1, false, false, () => true).map(t => t.title), ['Track 3']);
  assert.equal(viewTracks(model.tracks, 1, true, false, () => true).length, 4);
  assert.deepEqual(viewLabel(filters, true, false, 'Hip hop'), ['House', 'Downloads']);
  assert.deepEqual(viewLabel(emptyFilters(), false, false, 'Hip hop'), ['Hip hop']);
  assert.equal(textFileName('Fashion bar: 4/12', ['House', 'Downloads']), 'Fashion bar 4 12 – House – Downloads.txt');
});
