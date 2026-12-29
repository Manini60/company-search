// Compares ONE typed word with ONE word of a company name.
// Lower number = better match. null = no match.
export const TIER = { EXACT: 0, PREFIX: 1, TYPO: 2, SHORTCUT: 3 };

// Number of mistakes between two words. A missing, extra or wrong letter,
// or two swapped neighbours, each count as one (Damerau-Levenshtein, OSA form).
export function editDistance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

export function allowedMistakes(word) {
  if (word.length <= 3) return 0;
  if (word.length <= 7) return 1;
  return 2;
}

const dropVowels = word => word.replace(/[aeiou]/g, '');

// "tsc" for "tcs": two neighbouring letters swapped.
function isNeighbourSwap(a, b) {
  return a.length === b.length && editDistance(a, b) === 1 &&
    [...a].sort().join('') === [...b].sort().join('');
}

export function matchWord(typed, word) {
  if (typed === word) return TIER.EXACT;
  if (typed.length >= 2 && word.startsWith(typed)) return TIER.PREFIX;
  if (editDistance(typed, word) <= allowedMistakes(typed)) return TIER.TYPO;
  if (typed.length === 3 && isNeighbourSwap(typed, word)) return TIER.SHORTCUT;
  // "trdng" for "trading": the person skipped every vowel.
  if (typed.length >= 4 && typed === dropVowels(word)) return TIER.SHORTCUT;
  return null;
}
