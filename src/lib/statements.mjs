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
export const billions = (value, unit) => money(value, unit, 1e9);
export const perShare = (v) => (v == null ? '–' : fmt(v, Number.isInteger(v) ? 0 : 2));

export function change(now, before) {
  if (now == null || before == null || before <= 0 || now < 0) return null;
  const pct = (now / before - 1) * 100;
  const text = `${fmt(Math.abs(pct), 1)}%`;
  return { up: pct >= 0, text: `${pct >= 0 ? 'Up' : 'Down'} ${text}` };
}
