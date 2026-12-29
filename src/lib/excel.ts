// The Excel file behind the download button: one sheet per statement, plus the sources and notes.
import { site, type Lang } from './companies';
import { YEARS, formats } from './statements.mjs';
import { STYLE as S, workbook } from './xlsx.mjs';

export function excel(lang: Lang, ticker: string) {
  const { companies, t } = site(lang);
  const { yearName } = formats(lang);
  const c = companies.find((x) => x.ticker === ticker)!;
  const unit = `${c.currency === 'USD' ? t('US dollars', 'Доллары США', 'АҚШ доллары') : t('Kazakhstani tenge', 'Казахстанские тенге', 'Қазақстан теңгесі')}${({ 1: '', 1000: t(', thousands', ', тысячи', ', мың'), 1000000: t(', millions', ', миллионы', ', миллион') } as Record<number, string>)[c.unit]}`;
  const yearEnd = t(c.yearEnd ?? '31 December', c.yearEnd ? '31 марта' : '31 декабря', c.yearEnd ? '31 наурыз' : '31 желтоқсан');
  const head = (y: number) => (c.yearEnd ? yearName(c, y) : y);
  const statements = [
    ['income', t('Income statement', 'Прибыли и убытки', 'Пайда мен залал'), t(`Year ended ${yearEnd}`, `За год, закончившийся ${yearEnd}`, `${yearEnd}да аяқталған жыл үшін`)],
    ['balance', t('Balance sheet', 'Баланс', 'Баланс'), t(`As at ${yearEnd}`, `На ${yearEnd}`, `${yearEnd}дағы жағдай бойынша`)],
    ['cashflow', t('Cash flow', 'Движение денежных средств', 'Ақша қозғалысы'), t(`Year ended ${yearEnd}`, `За год, закончившийся ${yearEnd}`, `${yearEnd}да аяқталған жыл үшін`)],
  ].map(([id, name, period]) => ({
    name, widths: [58, ...c.years.map(() => 18)], freeze: 4,
    rows: [
      [[`${c.name} (${c.ticker}): ${name.toLowerCase()}`, S.title]],
      [[`${period}, ${c.companyOnly ? t('company only', 'отдельная отчётность', 'жеке есептілік') : t('consolidated', 'консолидированная отчётность', 'шоғырландырылған есептілік')}. ${unit}${t(', except per share amounts', ', кроме прибыли на акцию', ', акцияға шаққандағы пайдадан басқа')}.`]],
      [],
      [[t('Line', 'Строка', 'Жол'), S.head], ...c.years.map((y) => [head(y), S.year])],
      ...c.rows.filter((r: any) => r.statement === id).map((r: any) => r.type === 'heading'
        ? [[r.label, S.bold]]
        : [[r.label, r.type === 'total' ? S.bold : S.plain],
           ...c.years.map((y) => [r.values[y], r.type === 'per_share' ? S.perShare : r.type === 'total' ? S.total : S.amount])]),
    ],
  }));
  const about = {
    name: t('Sources and notes', 'Источники и примечания', 'Дереккөздер мен ескертпелер'), widths: [16, 90],
    rows: [
      [[`${c.legalName}`, S.title]], [],
      [[t('Sources', 'Источники', 'Дереккөздер'), S.bold]],
      ...YEARS.filter((y) => c.sources[y] || c.missing?.[y]).flatMap((y) => {
        const src = (c.sources as any)[y];
        return src ? [[[head(y), S.wrap], [`${src.label}, ${src.publisher}`, S.wrap]], [[], [src.url, S.wrap]]] : [[[head(y), S.wrap], [c.missing?.[y], S.wrap]]];
      }),
      ...(c.notes.length ? [[], [[t('Notes', 'Примечания', 'Ескертпелер'), S.bold]], ...c.notes.map((n) => [[], [n, S.wrap]])] : []),
      [],
      [[], [t('From KZ Investor Hub, a student project. For information only, not investment advice.', 'KZ Investor Hub, студенческий проект. Только для информации, не является инвестиционной рекомендацией.', 'KZ Investor Hub, студенттік жоба. Тек ақпарат үшін, инвестициялық ұсыныс емес.'), S.wrap]],
    ],
  };
  return new Response(new Uint8Array(workbook([...statements, about])), {
    headers: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
  });
}
