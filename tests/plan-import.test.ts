import test from 'node:test';
import assert from 'node:assert/strict';
import { readPlanImport } from '../src/lib/plan-import.ts';
import { documentFromNotes, documentModel } from '../src/lib/documents.ts';
import { notesText } from '../src/lib/export-text.ts';

const notes = '23:00\n(House)\nFirst --\nSecond (Club mix) ///\n(Hip hop) הפגזות\nשיר שלישי\n';

test('a Party Map JSON file imports as plans', () => {
  const json = JSON.stringify({ format: 'party-map', version: 1, plans: [{ name: 'Fashion bar', document: documentFromNotes(notes) }] });
  const result = readPlanImport(json);
  assert.equal(result.kind, 'json');
  if (result.kind !== 'json') return;
  assert.equal(result.plans[0].name, 'Fashion bar');
  assert.equal(documentModel(result.plans[0].document).tracks.length, 3);
});

test('notes text still imports, and bad input is refused', () => {
  const result = readPlanImport(notes);
  assert.equal(result.kind, 'notes');
  assert.throws(() => readPlanImport('   '), /Choose a plan file/);
  assert.throws(() => readPlanImport('{ not json'), /could not be read/);
  assert.throws(() => readPlanImport('{"format":"other"}'), /Party Map backup/);
  assert.throws(() => readPlanImport(JSON.stringify({ format: 'party-map', version: 1, plans: [{ name: 'Empty', document: { version: 1, events: [] } }] })), /no tracks/);
});

test('plan .txt export uses the notes format and imports back', () => {
  const tracks = documentModel(documentFromNotes(notes)).tracks;
  const text = notesText(tracks);
  assert.equal(text, '23:00\n(House)\nFirst --\nSecond (Club mix) ///\n(Hip hop)\nשיר שלישי הפגזות\n');
  const again = documentModel(documentFromNotes(text)).tracks;
  assert.deepEqual(again.map(t => [t.title, t.genre, t.isBanger, t.isToDownload, t.isMyIdea]), tracks.map(t => [t.title, t.genre, t.isBanger, t.isToDownload, t.isMyIdea]));
});
