export const YEARS = [2025, 2024, 2023];

// Labels may contain commas inside double quotes, as spreadsheets save them.
function splitLine(line) {
  return [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((m) =>
    (m[1] ?? m[2] ?? '').replaceAll('""', '"').trim()
  );
}

export function parseStatements(csv) {
  const [head, ...lines] = csv.replace(/^\uFEFF/, '').trim().split(/\r?\n/);
  const cols = splitLine(head);
  return lines.map((line) => {
    const cells = splitLine(line);
    const get = (c) => cells[cols.indexOf(c)] ?? '';
    return {
      statement: get('statement'),
      type: get('type'),
      key: get('key'),
      label: get('label'),
      sumOf: get('sum_of'),
      values: Object.fromEntries(YEARS.map((y) => [y, get(String(y)) === '' ? null : Number(get(String(y)))])),
    };
  });
}

const fmt = (n, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

// Accounting style: negatives in brackets, a dash for "not reported".
export function money(value, unit, divisor = 1e6, decimals = 0) {
  if (value == null) return '–';
  const text = fmt(Math.abs((value * unit) / divisor), decimals);
  return value < 0 && Number(text.replaceAll(',', '')) !== 0 ? `(${text})` : text;
}
// Whole billions, with decimals for amounts that would otherwise round to 0 or 1.
export function billions(value, unit) {
  const size = Math.abs((value ?? 0) * unit) / 1e9;
  let decimals = 0;
  if (size) while (decimals < 4 && size < 0.95 / 10 ** decimals) decimals++;
  return money(value, unit, 1e9, decimals);
}
// A company with under KZT 1 billion in assets: billions and millions would mostly read as zeros.
export const isTiny = (totalAssets, unit) => Math.abs(totalAssets * unit) < 1e9;
export const millions = (value, unit) => money(value, unit, 1e6, value ? 1 : 0);

// How one company's amounts are shown. `summary` is for tiles, charts and lists; `divisor` is for the full statements.
export function scale({ currency = 'KZT', unit }, totalAssets) {
  if (currency === 'USD') {
    const big = totalAssets * unit >= 1e9;
    return { sign: 'US$', size: 'million', divisor: big ? 1e6 : 1e3, summary: (v) => money(v, unit) };
  }
  const tiny = isTiny(totalAssets, unit);
  return { sign: 'KZT', size: tiny ? 'million' : 'bn', divisor: tiny ? 1e3 : 1e6, summary: (v) => (tiny ? millions : billions)(v, unit) };
}
// A table cell in a list headed "billions of tenge": dollar amounts carry their own unit.
export function listAmount({ currency, unit }, value) {
  if (currency !== 'USD') return billions(value, unit);
  // The zero-width space lets the amount wrap after "US$" on phones.
  const text = `US$\u200b${money(Math.abs(value), unit)}m`;
  return value < 0 ? `(${text})` : text;
}
// Column heading for a year. A financial year ending 31 March 2026 sits in the 2025 column, because most of it falls in 2025.
export const yearName = (c, y) => (c.yearEnd === '31 March' ? `Mar ${y + 1}` : String(y));
export const perShare = (v) => (v == null ? '–' : fmt(v, Number.isInteger(v) ? 0 : 2));

export function change(now, before) {
  if (now == null || before == null || before <= 0 || now < 0) return null;
  const pct = (now / before - 1) * 100;
  const text = `${fmt(Math.abs(pct), 1)}%`;
  return { up: pct >= 0, text: `${pct >= 0 ? 'Up' : 'Down'} ${text}` };
}
