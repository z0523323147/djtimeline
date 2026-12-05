import test from 'node:test';
import assert from 'node:assert/strict';
import { assignGenre, defaultGenreColors, genreColorId, isRedGroup, parseGenreColors, removeGenre } from '../src/lib/genre-colors.ts';
import { color, hipChanges, overviewRuns } from '../src/lib/timeline.ts';
import { documentModel, type PlanDocument } from '../src/lib/documents.ts';

const song = (n: number, start: number, genre: string) => ({
  uid: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`, kind: 'song' as const, title: 'Track ' + n, originalTitle: 'Track ' + n,
  isBanger: false, isToDownload: false, isMyIdea: false, timing: { start, end: start + 2, genre },
});

test('default red group holds Hip hop, 100 and Dancehall in any spelling', () => {
  const colors = defaultGenreColors();
  for (const g of ['Hip hop', 'HIP-HOP', 'hiphop', '100', 'Dancehall', 'dance hall']) assert.equal(isRedGroup(g, colors), true, g);
  for (const g of ['House', '1 00', 'Afro tech', 'Dance']) assert.equal(isRedGroup(g, colors), false, g);
  assert.equal(color('Dancehall'), color('Hip hop'));
});

test('a genre lives in one color; unknown genres use the other color', () => {
  let colors = assignGenre(defaultGenreColors(), 'House', 'yellow');
  colors = assignGenre(colors, 'house', 'green');
  assert.equal(genreColorId('House', colors), 'green');
  assert.deepEqual(colors.yellow, []);
  colors = assignGenre(colors, 'Dancehall', 'purple');
  assert.equal(isRedGroup('Dancehall', colors), false);
  assert.equal(genreColorId('Techno', colors), 'cyan');
  assert.equal(genreColorId('House', removeGenre(colors, 'HOUSE')), 'cyan');
});

test('saved colors are validated and bad data falls back safely', () => {
  assert.deepEqual(parseGenreColors(null), defaultGenreColors());
  const parsed = parseGenreColors(JSON.stringify({ hip: ['Hip hop', 5, '', 'x'.repeat(121)], yellow: ['House', 'hip-hop'], evil: ['Latin'] }));
  assert.deepEqual(parsed.hip, []);
  assert.deepEqual(parsed.yellow, ['House', 'hip-hop']);
  assert.equal(genreColorId('Latin', parsed), 'cyan');
  assert.throws(() => parseGenreColors('not json'));
});

test('In/Out arrows and merged overview runs follow the red group', () => {
  const doc: PlanDocument = { version: 2, events: [song(1, 60, 'Dancehall'), song(2, 62, 'Hip hop'), song(3, 64, 'House'), song(4, 66, 'Latin')] };
  const model = documentModel(doc);
  assert.deepEqual(hipChanges(model).map(c => c.label), ['In 01:00', 'Out 01:04']);
  assert.deepEqual(overviewRuns(model).map(r => [r.start, r.end]), [[60, 64], [64, 68]]);
  const custom = assignGenre(assignGenre(defaultGenreColors(), 'Latin', 'hip'), 'House', 'yellow');
  assert.deepEqual(hipChanges(model, custom).map(c => c.label), ['In 01:00', 'Out 01:04', 'In 01:06', 'Out 01:08']);
  assert.deepEqual(overviewRuns(model, custom).map(r => [r.start, r.end]), [[60, 64], [64, 66], [66, 68]]);
});
