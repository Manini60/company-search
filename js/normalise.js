// Makes typed text and company names comparable.
const SHORT_FORMS = { pvt: 'private', ltd: 'limited' };

// These words appear in many names, so a search should not depend on them.
const OPTIONAL = new Set(['private', 'limited', 'llp', 'india']);

export function normalise(text) {
  return text
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .map(word => SHORT_FORMS[word] ?? word)
    .join(' ');
}

export function splitName(text) {
  const full = normalise(text);
  const words = full ? full.split(' ') : [];
  const core = words.filter(w => !OPTIONAL.has(w));
  const optional = words.filter(w => OPTIONAL.has(w));
  // If someone types only "india", search for that word itself.
  return core.length
    ? { full, core, optional, onlyOptional: false }
    : { full, core: words, optional: [], onlyOptional: true };
}
