// Builds one result row. Uses textContent only, so typed text is never run as code.
import { normalise } from './normalise.js';
import { matchWord } from './match.js';
import { formatDate, formatCapital, companyType } from './format.js';

export function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

// Colours the words of a name that matched what was typed.
function highlight(text, typed) {
  return text.split(' ').map((word, i) => {
    const hit = typed.some(t => matchWord(t, normalise(word).replace(/ /g, '')) !== null);
    return el('span', {}, i ? ' ' : '', hit ? el('mark', { textContent: word }) : word);
  });
}

export function companyRow({ company: c, matchedOn }, typed) {
  const type = companyType(c.company_number);
  const summary = el('summary', {},
    el('span', { className: 'name' }, ...highlight(c.name, typed)),
    el('span', { className: `pill ${c.status.toLowerCase().replace(/ /g, '-')}`, textContent: c.status }));
  if (c.old_name) {
    const label = matchedOn === 'old_name' ? 'Matched on former name: ' : 'Formerly ';
    summary.append(el('span', { className: 'former' }, label, ...highlight(c.old_name, typed)));
  }
  summary.append(el('span', { className: 'meta',
    textContent: [c.company_number, type, c.state, `Incorporated ${formatDate(c.incorporated)}`].join(' · ') }));

  summary.append(el('span', { className: 'toggle' }));

  const facts = [['Paid-up capital', formatCapital(c.paid_up_capital_inr)], ['Status', c.status], ['Company type', type],
    ['State', c.state], ['Incorporated', formatDate(c.incorporated)], ['Company number', c.company_number],
    ['Former name', c.old_name || 'None on record']];
  const copy = el('button', { type: 'button', className: 'button copy', textContent: 'Copy company number' });
  copy.onclick = async () => {
    try { await navigator.clipboard.writeText(c.company_number); copy.textContent = 'Copied'; }
    catch { copy.textContent = 'Could not copy'; }
  };
  return el('li', {}, el('details', {}, summary,
    el('dl', {}, ...facts.map(([k, v]) => el('div', {}, el('dt', { textContent: k }), el('dd', { textContent: v })))), copy));
}
