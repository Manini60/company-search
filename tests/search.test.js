import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseCSV } from '../js/csv.js';
import { buildIndex, search, needsSpellingNote } from '../js/search.js';

const companies = parseCSV(readFileSync(new URL('../data/companies.csv', import.meta.url), 'utf8'));
const index = buildIndex(companies);
const names = q => search(index, q).results.map(r => r.company.name);

test('loads all 600 companies', () => assert.equal(companies.length, 600));

for (const q of ['Kaveriya Trading', 'Kaveria Tradng', 'kaveriya trdng', 'KAVERIYA TRADING PVT LTD']) {
  test(`finds Kaveriya Trading from "${q}"`, () => {
    assert.ok(names(q)[0].startsWith('Kaveriya Trading'), names(q)[0]);
  });
}

test('identical names: Active first, then newest', () => {
  const rows = search(index, 'Kaveriya Trading Private Limited').results.filter(r => r.quality === 0);
  assert.deepEqual(
    rows.map(r => [r.company.status === 'Active', r.company.incorporated.slice(0, 4)]),
    [[true, '2024'], [true, '1993'], [false, '2019'], [false, '2011'], [false, '1985']]);
});

test('old name is found and labelled', () => {
  const r = search(index, 'Everline Foods').results;
  assert.ok(r.some(x => x.matchedOn === 'old_name'));
});

test('company number: full, last six digits, one wrong digit', () => {
  const n = companies[0].company_number;
  const wrong = n.slice(0, -1) + ((Number(n.at(-1)) + 1) % 10);
  for (const q of [n, n.toLowerCase(), n.slice(-6), wrong]) {
    assert.equal(search(index, q).results[0]?.company.company_number, n, q);
  }
});

test('swapped letters in a three-letter name (made-up TCS)', () => {
  const small = buildIndex([{ company_number: 'X1', name: 'TCS Limited', old_name: '', status: 'Active', state: 'Delhi', incorporated: '2000-01-01' }]);
  assert.equal(search(small, 'TSC').results.length, 1);
  assert.equal(search(small, 'TCX').results.length, 0);
});

test('empty, short, nonsense and very long input', () => {
  assert.equal(search(index, '   ').state, 'empty');
  assert.equal(search(index, 'a').state, 'too-short');
  assert.equal(search(index, 'qqqqzzzz').state, 'none');
  assert.equal(search(index, 'x'.repeat(5000)).state, 'too-long');
});

test('filters narrow results and count what they hide', () => {
  const all = search(index, 'Kaveriya Trading').results.length;
  const r = search(index, 'Kaveriya Trading', { state: 'Karnataka', group: 'Active' });
  assert.ok(r.results.every(x => x.company.state === 'Karnataka' && x.company.status === 'Active'));
  assert.equal(r.results.length + r.hiddenByFilters, all);
});

// Stress check: drop one letter from the longest word of every company name.
test('every company survives a one-letter typo', () => {
  const lost = companies.filter(c => {
    const word = c.name.replace(/[()]/g, '').split(' ')
      .filter(w => !/^(private|limited|india)$/i.test(w))
      .sort((a, b) => b.length - a.length)[0];
    const q = c.name.replace(word, word.slice(0, 2) + word.slice(3));
    return !search(index, q).results.some(r => r.company.company_number === c.company_number);
  });
  assert.equal(lost.length, 0, lost.slice(0, 3).map(c => c.name).join(', '));
});

test('a search made only of common words still finds companies', () => {
  assert.ok(search(index, 'private limited').results.length > 0);
  assert.ok(search(index, 'india').results.every(r => /india/i.test(r.company.name + r.company.old_name)));
});

test('spelling note appears only when nothing matches as typed', () => {
  const note = q => needsSpellingNote(search(index, q).results);
  assert.equal(note('Kaveriya Trading'), false);
  assert.equal(note('kaver'), false);
  assert.equal(note('Kaveria Tradng'), true);
});

test('every company has a readable paid-up capital', async () => {
  const { formatCapital } = await import('../js/format.js');
  assert.ok(companies.every(c => formatCapital(c.paid_up_capital_inr).startsWith('₹')));
});

test('one wrong character anywhere in a company number is forgiven, two are not', () => {
  const first = q => search(index, q).results[0]?.company.name;
  assert.equal(first('X63241UP2023PTC100000'), 'Chandika Textiles Private Limited');
  assert.equal(first('U63241UP2023PTC100500'), 'Chandika Textiles Private Limited');
  assert.equal(first('U63241UP2023PTC105500'), undefined);
});
