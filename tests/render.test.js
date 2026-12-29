// Checks what a result row actually SHOWS, for every company in the CSV.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseCSV } from '../js/csv.js';
import { companyRow } from '../js/render.js';
import { formatCapital, formatDate } from '../js/format.js';

// A tiny stand-in for the browser, so no library is needed.
globalThis.document = {
  createElement: () => ({ kids: [], append(...items) { this.kids.push(...items); } }),
};
const textOf = node => typeof node === 'string' ? node
  : (node.textContent ?? '') + node.kids.map(textOf).join(' ');

const companies = parseCSV(readFileSync(new URL('../data/companies.csv', import.meta.url), 'utf8'));

test('every row shows its real values, with nothing missing', () => {
  for (const company of companies) {
    const text = textOf(companyRow({ company, matchedOn: 'name' }, []));
    const expected = [company.company_number, company.state, company.status,
      formatDate(company.incorporated), formatCapital(company.paid_up_capital_inr)];
    for (const value of expected) assert.ok(text.includes(value), `${company.name}: ${value} missing`);
    assert.doesNotMatch(text, /undefined|NaN|Not available|Invalid Date/, company.name);
  }
});
