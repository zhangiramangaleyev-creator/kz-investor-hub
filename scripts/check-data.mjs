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
  const rows = parseStatements(readFileSync(new URL(`statements/${c.ticker}.csv`, dir), 'utf8'));
  // Filings round each line, so a sum may be off by a unit or two.
  const same = (a, b, what) => {
    checks++;
    if (!(Math.abs(a - b) <= 3)) errors.push(`${c.ticker} ${what}: expected ${a}, found ${b}`);
  };
  for (const y of YEARS) {
    if (!c.sources[y]) {
      // A year without a report needs an explanation, and must not carry figures.
      checks++;
      if (!c.missing?.[y]) errors.push(`${c.ticker} ${y}: no source link and no reason given`);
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
