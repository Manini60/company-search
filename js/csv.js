// Turns CSV text into a list of objects, one per company.
export function parseCSV(text) {
  const rows = [];
  let row = [], value = '', quoted = false;
  const clean = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');

  for (let i = 0; i < clean.length; i++) {
    const c = clean[i];
    if (quoted) {
      if (c === '"' && clean[i + 1] === '"') { value += '"'; i++; }
      else if (c === '"') quoted = false;
      else value += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(value); value = ''; }
    else if (c === '\n') { row.push(value); rows.push(row); row = []; value = ''; }
    else value += c;
  }
  if (value || row.length) { row.push(value); rows.push(row); }

  const [header, ...body] = rows;
  return body.map(r => Object.fromEntries(header.map((key, i) => [key, r[i] ?? ''])));
}
