# KZ Investor Hub

Student project: financial statements of companies listed on the Kazakhstan Stock Exchange (KASE), with a link to every source filing.

## Run it

Needs [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
npm run dev
```

`npm run check` checks the figures. `npm run build` checks them, then writes the finished site to `dist/`.

## Add a company

1. Add an entry to `src/data/companies.json`.
2. Add its figures as `src/data/statements/TICKER.csv`. You can edit these files in Excel or Google Sheets (save as CSV, UTF-8).
3. Add the Russian and Kazakh name, description and notes under `companies` in `src/data/ru.json` and `src/data/kk.json`, and any new line names under `labels`.
4. Run `npm run build`. The pages, search and tables update by themselves, in all three languages. The build stops if a translation is missing.

## Add a new year of reports

The site is ready for 2026. Add companies one at a time as they report, in any order. For each one:

1. Add a `2026` column to its file in `src/data/statements/`, with the figures from the new filing.
2. Add `2026` to its `sources` in `src/data/companies.json`, with a link to the filing.
3. Compare the filing's 2025 figures with the ones on the site. If the company changed them, use the new ones and change the 2025 source to `Comparative figures in the 2026 statements`.
4. Reread its notes, in all three languages. Some mention the latest year.
5. Run `npm run build`. It checks the figures and lists the companies still to come.

Until a company reports, its page simply ends at 2025. The home page and the companies list stay on 2025 and mark early reporters with "2026 figures". They move to 2026 by themselves once more than half of the companies have reported.

If a company never publishes a 2026 report, give the reason in `missing` (see below).

For 2027, add the year to `YEARS` in `src/lib/statements.mjs`. From then on, every company needs a 2026 report or a reason. Names of new filings, such as `Audited consolidated statements for 2027`, go under `sources` in `ru.json` and `kk.json`.

## Languages

Pages are written once in `src/views/`, with the English, Russian and Kazakh wording side by side: `t('Companies', 'Компании', 'Компаниялар')`. English pages keep their addresses, Russian ones are under `/ru/` and Kazakh ones under `/kk/`.

### Columns in a statement file

| Column | Meaning |
|---|---|
| `statement` | `income`, `balance` or `cashflow` |
| `type` | `heading`, `item`, `total` or `per_share` |
| `key` | Fixed name for lines the site uses, such as `revenue`, `net_income`, `total_assets`. Copy these from an existing file |
| `label` | What visitors see |
| `sum_of` | For totals: `above` (all items since the last heading) or keys to add, such as `total_liabilities+total_equity` |
| `2026`, `2025`, `2024`, `2023` | Figures in the filing's own unit. Costs and payments are negative. Leave blank if not reported |

`unit` in `companies.json` says what the figures are in: `1000` for thousands of tenge, `1000000` for millions.

Companies that report in US dollars have `"currency": "USD"`. A company whose year ends on 31 March has `"yearEnd": "31 March"`: its year to March 2026 goes in the `2025` column.

If a company has no report for a year, leave that year blank in the CSV, leave it out of `sources`, and give the reason in `missing`, such as `"missing": { "2025": "No annual report found" }`. The newest year needs no reason, because the report may not be out yet.
