// Finds companies, then puts them in order.
import { splitName } from './normalise.js';
import { matchWord, editDistance, TIER } from './match.js';

export const MAX_QUERY = 100;

// True only when nothing matched as typed (half-typed words count as typed).
export function needsSpellingNote(results) {
  return results.length > 0 && results.every(r =>
    r.matchedOn === 'number' ? r.quality >= 2 : r.quality >= 3);
}

// Do the typed words match this name? Returns how well, or null.
function matchName(query, name) {
  const missing = query.optional.filter(w => !name.optional.includes(w)).length;
  if (query.full === name.full) return { quality: 0, missing: 0 };

  // A search like "india" or "private limited" has only optional words,
  // so those words must be searched too.
  const words = query.onlyOptional ? [...name.core, ...name.optional] : name.core;

  let worst = TIER.EXACT;
  for (const typed of query.core) {
    const tiers = words.map(w => matchWord(typed, w)).filter(t => t !== null);
    if (!tiers.length) { worst = null; break; }
    worst = Math.max(worst, Math.min(...tiers));
  }
  // quality 0 is kept for the full exact name, so word tiers start at 1.
  if (worst !== null) return { quality: worst + 1, missing };

  // Spacing mistakes: "blue peak" or "bluepeaktrading".
  const typed = query.core.join('');
  if (typed.length >= 5 && name.core.join('').startsWith(typed)) {
    return { quality: TIER.TYPO + 1, missing };
  }
  return null;
}

// Prepare each company once, so typing stays fast.
export function buildIndex(companies) {
  return companies.map(company => ({
    company,
    name: splitName(company.name),
    oldName: company.old_name ? splitName(company.old_name) : null,
    number: company.company_number.toUpperCase(),
  }));
}

function looksLikeNumber(text) {
  const t = text.replace(/[\s-]/g, '').toUpperCase();
  const mostlyNumber = t.length >= 16 && /^[A-Z0-9]+$/.test(t) && t.replace(/\D/g, '').length >= 10;
  return mostlyNumber || /^\d{5,}$/.test(t) || /^[LU]\d[A-Z0-9]*$/.test(t) ? t : null;
}

function matchNumber(typed, number) {
  if (typed === number) return { quality: 0, missing: 0 };
  if (typed.length >= 5 && number.includes(typed)) return { quality: 1, missing: 0 };
  // One mistake is forgiven, only when nearly the whole number was typed.
  if (typed.length >= 20 && editDistance(typed, number) <= 1) return { quality: 2, missing: 0 };
  return null;
}

const isActive = c => c.status === 'Active';

// Agreed order. Each line is used only when the lines above are tied.
function compare(a, b) {
  return a.quality - b.quality
    || a.missing - b.missing
    || (a.matchedOn === 'old_name') - (b.matchedOn === 'old_name')
    || isActive(b.company) - isActive(a.company)
    || b.company.incorporated.localeCompare(a.company.incorporated)
    || a.company.company_number.localeCompare(b.company.company_number);
}

export function search(index, text, { state = '', group = '' } = {}) {
  const raw = text.trim();
  if (!raw) return { state: 'empty', results: [], hiddenByFilters: 0 };

  // Never cut the text silently: tell the page it is too long.
  if (raw.length > MAX_QUERY) return { state: 'too-long', results: [], hiddenByFilters: 0 };

  const number = looksLikeNumber(raw);
  const query = splitName(raw);
  if (!number && query.full.replace(/ /g, '').length < 2) {
    return { state: 'too-short', results: [], hiddenByFilters: 0 };
  }

  const found = [];
  for (const entry of index) {
    let best = null;
    if (number) {
      const m = matchNumber(number, entry.number);
      if (m) best = { ...m, matchedOn: 'number' };
    } else {
      const current = matchName(query, entry.name);
      if (current) best = { ...current, matchedOn: 'name' };
      const old = entry.oldName && matchName(query, entry.oldName);
      if (old && (!best || old.quality < best.quality)) best = { ...old, matchedOn: 'old_name' };
    }
    if (best) found.push({ company: entry.company, ...best });
  }

  const results = found
    .filter(r => !state || r.company.state === state)
    .filter(r => !group || isActive(r.company) === (group === 'Active'))
    .sort(compare);

  return {
    state: results.length ? 'ok' : 'none',
    results,
    hiddenByFilters: found.length - results.length,
  };
}
