// Connects the page to the search logic.
import { parseCSV } from './csv.js';
import { buildIndex, search, needsSpellingNote, MAX_QUERY } from './search.js';
import { normalise } from './normalise.js';
import { el, companyRow } from './render.js';

const $ = id => document.getElementById(id);
const PAGE = 20;
const params = new URLSearchParams(location.search);
const view = { q: params.get('q') ?? '', state: params.get('state') ?? '', status: params.get('status') ?? '', shown: PAGE };
let index = [];

const button = (text, onclick, props = {}) => el('button', { type: 'button', textContent: text, onclick, ...props });
const say = (title, ...rest) => $('message').replaceChildren(el('strong', { textContent: title }), ...rest);

// Keeps the search in the address, so a result page can be shared.
function saveAddress() {
  const p = new URLSearchParams();
  for (const key of ['q', 'state', 'status']) if (view[key]) p.set(key, view[key]);
  history.replaceState(null, '', p.size ? `?${p}` : location.pathname);
}

function setQuery(q) {
  view.q = $('q').value = q;
  view.shown = PAGE;
  update();
}

function clearFilters() {
  view.state = view.status = $('state').value = '';
  update();
}

function showLimit() {
  const n = view.q.trim().length;
  $('limit').hidden = n < MAX_QUERY - 20;
  $('limit').classList.toggle('over', n > MAX_QUERY);
  $('limit').textContent = n > MAX_QUERY
    ? `${n}/${MAX_QUERY} characters. Please remove ${n - MAX_QUERY} to search.`
    : `${n}/${MAX_QUERY} characters`;
}

function update() {
  saveAddress();
  showLimit();
  let found = search(index, view.q);
  // Filters also work on their own: list the companies even with no search text.
  if (found.state === 'empty' && (view.state || view.status)) {
    const all = index.map(({ company }) => ({ company, matchedOn: 'name', quality: 0 }))
      .sort((a, b) => (b.company.status === 'Active') - (a.company.status === 'Active')
        || b.company.incorporated.localeCompare(a.company.incorporated));
    found = { state: 'browse', results: all };
  }
  const inState = found.results.filter(r => !view.state || r.company.state === view.state);
  const active = inState.filter(r => r.company.status === 'Active');
  const groups = { '': inState, Active: active, Inactive: inState.filter(r => r.company.status !== 'Active') };
  const results = groups[view.status] ?? inState;

  $('status').replaceChildren(...Object.entries(groups).map(([key, rows]) => button(
    (key || 'All') + (found.results.length ? ` ${rows.length}` : ''),
    () => { view.status = key; view.shown = PAGE; update(); },
    { ariaPressed: String(view.status === key) })));
  $('clear').hidden = !view.q;
  $('examples').hidden = Boolean(view.q.trim());

  const typed = normalise(view.q).split(' ').filter(Boolean);
  $('list').replaceChildren(...results.slice(0, view.shown).map(r => companyRow(r, typed)));
  $('more').hidden = results.length <= view.shown;

  const hidden = found.results.length - results.length;
  const hiddenNote = hidden
    ? [el('span', {}, `${hidden} hidden by filters. `, button('Clear filters', clearFilters))] : [];

  if (found.state === 'empty') say(`Search ${index.length} companies`, 'Enter a name, former name or company number.');
  else if (found.state === 'too-short') say('Keep typing', 'Type at least 2 characters.');
  else if (found.state === 'too-long') say('That search is too long', `Use up to ${MAX_QUERY} characters. One distinctive word is often enough.`);
  else if (!found.results.length) say('No companies found', 'Check the spelling or try one distinctive word. For a number, try just its last six digits.');
  else if (!results.length) say('No matches with these filters', ...hiddenNote);
  else {
    const note = needsSpellingNote(found.results)
      ? [el('span', { className: 'note', textContent: found.results[0].matchedOn === 'number'
        ? 'No exact number match. This number is one character different, so check it carefully.'
        : 'No exact match. Showing close spellings.' })] : [];
    say(`${results.length} ${results.length === 1 ? 'company' : 'companies'}`,
      found.state === 'browse' ? 'Active first, then newest.' : 'Best match first. For equal matches: Active, then newest.', ...note, ...hiddenNote);
  }
}

async function start() {
  try {
    const response = await fetch('data/companies.csv');
    if (!response.ok) throw new Error(response.status);
    const companies = parseCSV(await response.text());
    index = buildIndex(companies);

    const states = [...new Set(companies.map(c => c.state))].sort();
    $('state').append(...states.map(s => el('option', { value: s, textContent: s })));
    $('state').value = view.state;
    $('examples').append(...['Kaveriya Trading', 'Everline Foods', companies[0].company_number]
      .map(q => button(q, () => setQuery(q))));

    $('q').value = view.q;
    $('q').oninput = e => { view.q = e.target.value; view.shown = PAGE; update(); };
    $('state').onchange = e => { view.state = e.target.value; view.shown = PAGE; update(); };
    // Results update while typing; the button also jumps down to them.
    $('form').onsubmit = e => {
      e.preventDefault();
      update();
      if (!view.q.trim()) return $('q').focus();
      $('q').blur();
      $('message').scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    $('clear').onclick = () => { setQuery(''); $('q').focus(); };
    $('more').onclick = () => { view.shown += PAGE; update(); };
    update();
  } catch {
    say('The company list did not load', 'Check your connection. ', button('Try again', () => location.reload()));
  }
}
start();
