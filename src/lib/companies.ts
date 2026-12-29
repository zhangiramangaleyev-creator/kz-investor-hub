import list from '../data/companies.json';
import ru from '../data/ru.json';
import kk from '../data/kk.json';
import { say, type Lang } from './lang';
import { formats, parseStatements, YEARS } from './statements.mjs';

const files = import.meta.glob('../data/statements/*.csv', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

export type { Lang };
const texts = { ru, kk } as Record<string, any>;
type Source = { label: string; publisher: string; url: string };
type Company = Omit<(typeof list)[number], 'sources'> & { sources: Record<string, Source>; currency?: string; yearEnd?: string; companyOnly?: boolean; website?: string; missing?: Record<string, string> };

// Looks up translated text. A gap stops the build instead of showing English on a translated page.
function find(lang: Lang, group: string, text: string) {
  const found = texts[lang][group][text];
  if (!found) throw new Error(`No text in ${lang}.json: ${group}, "${text}"`);
  return found as string;
}
// Each language marks the filings that are not in that language. English labels already say "(in Russian)" or "(in Kazakh)".
function filing(lang: Lang, s: Source) {
  const label = find(lang, 'sources', s.label);
  if (s.publisher === 'Financial reporting depository') return label;
  if (lang === 'ru') return label + (s.label.includes('(in ') || label.includes('(на ') ? '' : ' (на английском)');
  return label + (s.label.includes('(in Kazakh)') ? '' : s.label.includes('(in Russian)') ? ' (орыс тілінде)' : ' (ағылшын тілінде)');
}
function translate(lang: Lang, c: Company): Company {
  const own = texts[lang].companies[c.ticker];
  if (!own || own.notes.length !== c.notes.length) throw new Error(`${c.ticker}: name or notes missing in ${lang}.json`);
  const each = <T, U>(o: Record<string, T>, f: (v: T) => U) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v)]));
  return {
    ...c, ...own,
    alsoKnownAs: [c.name, c.legalName, ...c.alsoKnownAs],
    sector: find(lang, 'sectors', c.sector),
    headline: { ...c.headline, label: find(lang, 'labels', c.headline.label) },
    sources: each(c.sources, (s) => ({
      ...s,
      label: filing(lang, s),
      publisher: texts[lang].publishers[s.publisher] ?? s.publisher,
    })),
    missing: c.missing && each(c.missing, (m) => find(lang, 'missing', m)),
  };
}
// Names in quotes sort by their first letter.
const plain = (name: string) => name.replace(/[«»]/g, '');
const load = (lang: Lang) => (list as unknown as Company[])
  .map((c) => {
    const rows = parseStatements(files[`../data/statements/${c.ticker}.csv`]);
    const get = (key: string, year: number): number => rows.find((r: any) => r.key === key)?.values[year];
    // Newest first. Some companies have no report for some years; `missing` says why.
    const years = YEARS.filter((y) => String(y) in c.sources);
    if (lang !== 'en') rows.forEach((r: any) => (r.label = find(lang, 'labels', r.label)));
    return { ...(lang === 'en' ? c : translate(lang, c)), rows, get, years };
  })
  .sort((a, b) => plain(a.name).localeCompare(plain(b.name), lang));

const all = { en: load('en'), ru: load('ru'), kk: load('kk') };
export const companies = all.en;

// The year in the headings of the lists: the latest year for most companies.
// It moves to a new year by itself once more than half of them have reported.
const latest = companies.map((c) => c.years[0]).sort((a, b) => a - b);
export const listYear = latest[Math.floor((latest.length - 1) / 2)];

const base = import.meta.env.BASE_URL.replace(/\/$/, '');
export const file = (path = '') => `${base}/${path}`;

// Everything a page needs in one language. `t` picks between the English, Russian and Kazakh wording.
export function site(lang: Lang) {
  const link = (path = '') => file(lang === 'en' ? path : `${lang}/${path}`);
  const t = say(lang);
  const { yearName } = formats(lang);
  return {
    companies: all[lang], link, t,
    companyLink: (ticker: string) => link(`company/${ticker.toLowerCase()}.html`),
    // Marks a company in a list when its latest year is not the one in the heading.
    yearMark(c: { years: number[]; yearEnd?: string }) {
      const y = c.years[0];
      if (c.yearEnd) return t(`, year to ${yearName(c, y)}`, `, год по ${yearName(c, y)}`, `, ${yearName(c, y)}да аяқталған жыл`);
      return y === listYear ? '' : t(`, ${y} figures`, `, данные за ${y}`, `, ${y} жылғы деректер`);
    },
  };
}
