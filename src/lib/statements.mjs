// Every year the site can show, newest first. A company shows the years it has a source for.
export const YEARS = [2026, 2025, 2024, 2023];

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

// A company with under KZT 1 billion in assets: billions and millions would mostly read as zeros.
export const isTiny = (totalAssets, unit) => Math.abs(totalAssets * unit) < 1e9;

// How figures are written in each language.
const WORDS = {
  en: {
    locale: 'en-US', change: (up, pct) => `${up ? 'Up' : 'Down'} ${pct}%`, march: (y) => `Mar ${y}`,
    units: { bn: 'KZT bn', million: 'KZT million', usd: 'US$ million' },
    amount: { bn: (v) => `KZT ${v} bn`, million: (v) => `KZT ${v} million`, usd: (v) => `US$${v} million` },
    table: { bn: 'KZT millions', million: 'KZT thousands', usd1000: 'US$ thousands', usd: 'US$ millions' },
    // The zero-width space lets the amount wrap after "US$" on phones.
    list: (v) => `US$\u200b${v}m`,
  },
  ru: {
    locale: 'ru-RU', change: (up, pct) => `${up ? 'Рост' : 'Снижение'} на ${pct}%`, march: (y) => `март ${y}`,
    units: { bn: 'млрд тенге', million: 'млн тенге', usd: 'млн долл. США' },
    amount: { bn: (v) => `${v} млрд тенге`, million: (v) => `${v} млн тенге`, usd: (v) => `${v} млн долл.` },
    table: { bn: 'млн тенге', million: 'тыс. тенге', usd1000: 'тыс. долларов США', usd: 'млн долларов США' },
    list: (v) => `${v} млн $`,
  },
  kk: {
    // Numbers are written as in Russian. Some browsers have no Kazakh number format of their own.
    locale: 'ru-RU', change: (up, pct) => `${pct}%-\u2060ға ${up ? 'өсті' : 'төмендеді'}`, march: (y) => `${y} ж. наурыз`,
    units: { bn: 'млрд теңге', million: 'млн теңге', usd: 'млн АҚШ доллары' },
    amount: { bn: (v) => `${v} млрд теңге`, million: (v) => `${v} млн теңге`, usd: (v) => `${v} млн доллар` },
    table: { bn: 'млн теңге', million: 'мың теңге', usd1000: 'мың АҚШ доллары', usd: 'млн АҚШ доллары' },
    list: (v) => `${v} млн $`,
  },
};

export function formats(lang = 'en') {
  const w = WORDS[lang];
  const fmt = (n, d = 0) => n.toLocaleString(w.locale, { minimumFractionDigits: d, maximumFractionDigits: d });

  // Accounting style: negatives in brackets, a dash for "not reported".
  function money(value, unit, divisor = 1e6, decimals = 0) {
    if (value == null) return '–';
    const text = fmt(Math.abs((value * unit) / divisor), decimals);
    return value < 0 && /[1-9]/.test(text) ? `(${text})` : text;
  }
  // Whole billions, with decimals for amounts that would otherwise round to 0 or 1.
  function billions(value, unit) {
    const size = Math.abs((value ?? 0) * unit) / 1e9;
    let decimals = 0;
    if (size) while (decimals < 4 && size < 0.95 / 10 ** decimals) decimals++;
    return money(value, unit, 1e9, decimals);
  }
  const millions = (value, unit) => money(value, unit, 1e6, value ? 1 : 0);

  // How one company's amounts are shown. `summary` is for tiles, charts and lists; `divisor` is for the full statements.
  function scale({ currency = 'KZT', unit }, totalAssets) {
    const usd = currency === 'USD';
    const key = usd ? 'usd' : isTiny(totalAssets, unit) ? 'million' : 'bn';
    const summary = (v) => (usd ? money : key === 'million' ? millions : billions)(v, unit);
    const divisor = (usd ? totalAssets * unit >= 1e9 : key === 'bn') ? 1e6 : 1e3;
    return { unit: w.units[key], table: w.table[usd && divisor === 1e3 ? 'usd1000' : key], divisor, summary, amount: (v) => w.amount[key](summary(v)) };
  }
  // A table cell in a list headed "billions of tenge": dollar amounts carry their own unit.
  function listAmount({ currency, unit }, value) {
    if (currency !== 'USD') return billions(value, unit);
    const text = w.list(money(Math.abs(value), unit));
    return value < 0 ? `(${text})` : text;
  }
  // Column heading for a year. A financial year ending 31 March 2026 sits in the 2025 column, because most of it falls in 2025.
  const yearName = (c, y) => (c.yearEnd ? w.march(y + 1) : String(y));
  const perShare = (v) => (v == null ? '–' : fmt(v, Number.isInteger(v) ? 0 : 2));
  const percent = (v) => (v == null ? '–' : v < 0 ? `(${fmt(-v, 1)}%)` : `${fmt(v, 1)}%`);

  function change(now, before) {
    if (now == null || before == null || before <= 0 || now < 0) return null;
    const pct = (now / before - 1) * 100;
    return { up: pct >= 0, text: w.change(pct >= 0, fmt(Math.abs(pct), 1)) };
  }
  return { units: w.units, money, billions, millions, scale, listAmount, yearName, perShare, percent, change };
}
