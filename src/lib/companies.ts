import list from '../data/companies.json';
import { parseStatements, YEARS } from './statements.mjs';

const files = import.meta.glob('../data/statements/*.csv', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

type Company = (typeof list)[number] & { currency?: string; yearEnd?: string; missing?: Record<string, string> };
export const companies = (list as Company[])
  .map((c) => {
    const rows = parseStatements(files[`../data/statements/${c.ticker}.csv`]);
    const get = (key: string, year: number): number => rows.find((r: any) => r.key === key)?.values[year];
    // Newest first. Some companies have no report for some years; `missing` says why.
    const years = YEARS.filter((y) => y in c.sources);
    return { ...c, rows, get, years };
  })
  .sort((a, b) => a.name.localeCompare(b.name));

const base = import.meta.env.BASE_URL.replace(/\/$/, '');
export const link = (path = '') => `${base}/${path}`;
export const companyLink = (ticker: string) => link(`company/${ticker.toLowerCase()}.html`);
