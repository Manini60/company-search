// Turns raw CSV values into the way FileSure writes them.
export const formatDate = iso => new Date(iso).toLocaleDateString('en-GB',
  { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export function formatCapital(value) {
  const n = Number(value);
  if (value === '' || Number.isNaN(n)) return 'Not available';
  if (n >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`;
  if (n >= 1e5) return `₹${(n / 1e5).toFixed(2)} L`;
  return `₹${n.toLocaleString('en-IN')}`;
}

// The company number says whether it is private (PTC) or public (PLC).
export const companyType = number =>
  number.includes('PTC') ? 'Private company' : number.includes('PLC') ? 'Public company' : 'Company';
