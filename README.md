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
| `2025`, `2024`, `2023` | Figures in the filing's own unit. Costs and payments are negative. Leave blank if not reported |

`unit` in `companies.json` says what the figures are in: `1000` for thousands of tenge, `1000000` for millions.

Companies that report in US dollars have `"currency": "USD"`. A company whose year ends on 31 March has `"yearEnd": "31 March"`: its year to March 2026 goes in the `2025` column.

If a company has no report for a year, leave that year blank in the CSV, leave it out of `sources`, and give the reason in `missing`, such as `"missing": { "2025": "No annual report found" }`.
