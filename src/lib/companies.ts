import list from '../data/companies.json';
import ru from '../data/ru.json';
import { parseStatements, YEARS } from './statements.mjs';

const files = import.meta.glob('../data/statements/*.csv', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

export type Lang = 'en' | 'ru';
type Source = { label: string; publisher: string; url: string };
type Company = Omit<(typeof list)[number], 'sources'> & { sources: Record<string, Source>; currency?: string; yearEnd?: string; companyOnly?: boolean; website?: string; missing?: Record<string, string> };

// Looks up Russian text. A gap stops the build instead of showing English on a Russian page.
function russian(group: string, text: string) {
  const found = (ru as any)[group][text];
  if (!found) throw new Error(`No Russian text in ru.json: ${group}, "${text}"`);
  return found as string;
}
function translate(c: Company): Company {
  const own = (ru.companies as any)[c.ticker];
  if (!own || own.notes.length !== c.notes.length) throw new Error(`${c.ticker}: name or notes missing in ru.json`);
  const each = <T, U>(o: Record<string, T>, f: (v: T) => U) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v)]));
  return {
    ...c, ...own,
    alsoKnownAs: [c.name, c.legalName, ...c.alsoKnownAs],
    sector: russian('sectors', c.sector),
    headline: { ...c.headline, label: russian('labels', c.headline.label) },
    sources: each(c.sources, (s) => ({
      ...s,
      // English pages mark filings in other languages; Russian pages mark the English ones.
      label: russian('sources', s.label) + (s.label.includes('(in ') || s.publisher === 'Financial reporting depository' || russian('sources', s.label).includes('(на ') ? '' : ' (на английском)'),
      publisher: (ru.publishers as any)[s.publisher] ?? s.publisher,
    })),
    missing: c.missing && each(c.missing, (m) => russian('missing', m)),
  };
}
const load = (lang: Lang) => (list as unknown as Company[])
  .map((c) => {
    const rows = parseStatements(files[`../data/statements/${c.ticker}.csv`]);
    const get = (key: string, year: number): number => rows.find((r: any) => r.key === key)?.values[year];
    // Newest first. Some companies have no report for some years; `missing` says why.
    const years = YEARS.filter((y) => String(y) in c.sources);
    if (lang === 'ru') rows.forEach((r: any) => (r.label = russian('labels', r.label)));
    return { ...(lang === 'ru' ? translate(c) : c), rows, get, years };
  })
  .sort((a, b) => a.name.localeCompare(b.name, lang));

const all = { en: load('en'), ru: load('ru') };
export const companies = all.en;

const base = import.meta.env.BASE_URL.replace(/\/$/, '');
export const file = (path = '') => `${base}/${path}`;

// Everything a page needs in one language. `t` picks between the English and the Russian wording.
export function site(lang: Lang) {
  const link = (path = '') => file(lang === 'ru' ? `ru/${path}` : path);
  return {
    companies: all[lang], link,
    companyLink: (ticker: string) => link(`company/${ticker.toLowerCase()}.html`),
    t: <T,>(en: T, russianText: T) => (lang === 'ru' ? russianText : en),
  };
}
