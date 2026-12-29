// Checks every company's figures: subtotals add up, the balance sheet balances,
// and the three statements agree with each other. Run with: npm run check
import { readFileSync, readdirSync } from 'node:fs';
import { parseStatements, YEARS } from '../src/lib/statements.mjs';

const dir = new URL('../src/data/', import.meta.url);
const companies = JSON.parse(readFileSync(new URL('companies.json', dir)));
const files = readdirSync(new URL('statements/', dir)).filter((f) => f.endsWith('.csv'));
const errors = [];
let checks = 0;

for (const f of files)
  if (!companies.some((c) => `${c.ticker}.csv` === f)) errors.push(`${f}: no matching entry in companies.json`);

for (const c of companies) {
  const csv = readFileSync(new URL(`statements/${c.ticker}.csv`, dir), 'utf8');
  const rows = parseStatements(csv);
  // Filings round each line, so a sum may be off by a unit or two.
  const same = (a, b, what) => {
    checks++;
    if (!(Math.abs(a - b) <= 3)) errors.push(`${c.ticker} ${what}: expected ${a}, found ${b}`);
  };
  // A year the site does not know would otherwise be left out without a word.
  checks++;
  const known = ['statement', 'type', 'key', 'label', 'sum_of', ...YEARS.map(String)];
  for (const col of csv.replace(/^\uFEFF/, '').split(/\r?\n/)[0].split(','))
    if (!known.includes(col.trim())) errors.push(`${c.ticker}.csv: unknown column "${col}"`);
  for (const y of Object.keys({ ...c.sources, ...c.missing }))
    if (!YEARS.includes(Number(y))) errors.push(`${c.ticker}: unknown year ${y} in companies.json`);
  for (const y of YEARS) {
    if (!c.sources[y]) {
      // A year without a report needs an explanation, and must not carry figures.
      // The newest year needs none: the report may not be out yet.
      checks++;
      if (y !== YEARS[0] && !c.missing?.[y]) errors.push(`${c.ticker} ${y}: no source link and no reason given`);
      if (rows.some((r) => r.values[y] != null)) errors.push(`${c.ticker} ${y}: figures without a source`);
      continue;
    }
    const byKey = Object.fromEntries(rows.filter((r) => r.key).map((r) => [r.key, r.values[y]]));
    for (const st of ['income', 'balance', 'cashflow']) {
      let sum = 0;
      for (const r of rows.filter((r) => r.statement === st)) {
        const v = r.values[y];
        if (r.type === 'heading') sum = 0;
        else if (r.type === 'item') sum += v ?? 0;
        else if (r.type === 'total') {
          const want = r.sumOf === 'above' ? sum : r.sumOf.split('+').reduce((s, k) => s + byKey[k], 0);
          same(want, v, `${y} ${r.label}`);
        }
      }
    }
    same(byKey.total_assets, byKey.total_liabilities_equity, `${y} balance sheet balances`);
    same(byKey.net_income, byKey.ni_owners + byKey.ni_nci, `${y} net income split`);
    same(byKey.cash, byKey.cash_end, `${y} cash in balance sheet vs cash flow`);
    if (byKey[c.headline.key] == null) errors.push(`${c.ticker} ${y}: headline figure missing`);
    if (!c.sources[y]?.url) errors.push(`${c.ticker} ${y}: no source link`);
    const prev = rows.find((r) => r.key === 'cash_end').values[y - 1];
    if (prev != null) same(prev, byKey.cash_begin, `${y} opening cash vs ${y - 1} closing cash`);
  }
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`${companies.length} companies, ${checks} checks passed`);
const waiting = companies.filter((c) => !c.sources[YEARS[0]]).map((c) => c.ticker);
console.log(`${YEARS[0]} reports: ${companies.length - waiting.length} added, ${waiting.length} to come${waiting.length && waiting.length < companies.length ? `: ${waiting.join(', ')}` : ''}`);
