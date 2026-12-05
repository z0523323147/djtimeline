import test from 'node:test';
import assert from 'node:assert/strict';
import { documentModel, type PlanDocument } from '../src/lib/documents.ts';
import { parseNotes } from '../src/lib/parser.ts';
import { emptyFilters, matches } from '../src/lib/search.ts';
import { notesText, textFileName, viewLabel, viewTracks } from '../src/lib/export-text.ts';

const song = (n: number, start: number, genre: string, flags: Partial<{ isBanger: boolean; isToDownload: boolean; isMyIdea: boolean }> = {}, end = start + 2) => ({
  uid: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`, kind: 'song' as const, title: 'Track ' + n, originalTitle: 'Track ' + n,
  isBanger: false, isToDownload: false, isMyIdea: false, ...flags, timing: { start, end, genre },
});
const doc: PlanDocument = { version: 2, events: [
  song(1, 1380, 'House', { isToDownload: true }), song(2, 1382, 'House'), song(3, 1384, 'Hip hop', { isBanger: true, isMyIdea: true }),
  song(4, 1440, 'House', { isToDownload: true }),
] };

test('authored tracks export time jumps, genre changes and markers', () => {
  assert.equal(notesText(documentModel(doc).tracks), '23:00\n(House)\nTrack 1 --\nTrack 2\n(Hip hop)\nTrack 3 הפגזות ///\n00:00\n(House)\nTrack 4 --\n');
});

test('the export follows filters, the selected section or all tracks', () => {
  const model = documentModel(doc);
  const filters = { ...emptyFilters(), genre: 'House', isToDownload: true };
  const filtered = viewTracks(model.tracks, 0, false, true, t => matches(t, filters));
  assert.deepEqual(filtered.map(t => t.title), ['Track 1', 'Track 4']);
  assert.equal(notesText(filtered), '23:00\n(House)\nTrack 1 --\n00:00\nTrack 4 --\n');
  assert.deepEqual(viewTracks(model.tracks, 1, false, false, () => true).map(t => t.title), ['Track 3']);
  assert.equal(viewTracks(model.tracks, 1, true, false, () => true).length, 4);
  assert.deepEqual(viewLabel(filters, true, false, 'Hip hop'), ['House', 'Downloads']);
  assert.deepEqual(viewLabel(emptyFilters(), false, false, 'Hip hop'), ['Hip hop']);
  assert.equal(textFileName('Fashion bar: 4/12', ['House', 'Downloads']), 'Fashion bar 4 12 – House – Downloads.txt');
});

test('exported text imports back with the same titles, genres and flags', () => {
  const original = documentModel(doc).tracks;
  const again = parseNotes(notesText(original)).tracks;
  assert.deepEqual(again.map(t => [t.title, t.genre, t.isBanger, t.isToDownload, t.isMyIdea]), original.map(t => [t.title, t.genre, t.isBanger, t.isToDownload, t.isMyIdea]));
  assert.deepEqual(again.map(t => t.time), ['23:00', '23:00', '23:00', '00:00']);
});

test('imported notes keep their source time lines', () => {
  const notes = '12:30\n(Afro tech)\nFirst ---\nSecond ///\n1:50\n(Hip hop) הפגזות\nThird\n';
  const model = parseNotes(notes);
  assert.equal(notesText(model.tracks), '12:30\n(Afro tech)\nFirst --\nSecond ///\n1:50\n(Hip hop)\nThird הפגזות\n');
});
