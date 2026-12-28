// The Excel file behind the download button: one sheet per statement, plus the sources and notes.
import { site, type Lang } from './companies';
import { YEARS, formats } from './statements.mjs';
import { STYLE as S, workbook } from './xlsx.mjs';

export function excel(lang: Lang, ticker: string) {
  const { companies, t } = site(lang);
  const { yearName } = formats(lang);
  const c = companies.find((x) => x.ticker === ticker)!;
  const unit = `${c.currency === 'USD' ? t('US dollars', 'Доллары США') : t('Kazakhstani tenge', 'Казахстанские тенге')}${({ 1: '', 1000: t(', thousands', ', тысячи'), 1000000: t(', millions', ', миллионы') } as Record<number, string>)[c.unit]}`;
  const yearEnd = t(c.yearEnd ?? '31 December', c.yearEnd ? '31 марта' : '31 декабря');
  const head = (y: number) => (c.yearEnd ? yearName(c, y) : y);
  const statements = [
    ['income', t('Income statement', 'Прибыли и убытки'), t(`Year ended ${yearEnd}`, `За год, закончившийся ${yearEnd}`)],
    ['balance', t('Balance sheet', 'Баланс'), t(`As at ${yearEnd}`, `На ${yearEnd}`)],
    ['cashflow', t('Cash flow', 'Движение денежных средств'), t(`Year ended ${yearEnd}`, `За год, закончившийся ${yearEnd}`)],
  ].map(([id, name, period]) => ({
    name, widths: [58, ...c.years.map(() => 18)], freeze: 4,
    rows: [
      [[`${c.name} (${c.ticker}): ${name.toLowerCase()}`, S.title]],
      [[`${period}, ${c.companyOnly ? t('company only', 'отдельная отчётность') : t('consolidated', 'консолидированная отчётность')}. ${unit}${t(', except per share amounts', ', кроме прибыли на акцию')}.`]],
      [],
      [[t('Line', 'Строка'), S.head], ...c.years.map((y) => [head(y), S.year])],
      ...c.rows.filter((r: any) => r.statement === id).map((r: any) => r.type === 'heading'
        ? [[r.label, S.bold]]
        : [[r.label, r.type === 'total' ? S.bold : S.plain],
           ...c.years.map((y) => [r.values[y], r.type === 'per_share' ? S.perShare : r.type === 'total' ? S.total : S.amount])]),
    ],
  }));
  const about = {
    name: t('Sources and notes', 'Источники и примечания'), widths: [16, 90],
    rows: [
      [[`${c.legalName}`, S.title]], [],
      [[t('Sources', 'Источники'), S.bold]],
      ...YEARS.flatMap((y) => {
        const src = (c.sources as any)[y];
        return src ? [[[head(y), S.wrap], [`${src.label}, ${src.publisher}`, S.wrap]], [[], [src.url, S.wrap]]] : [[[head(y), S.wrap], [c.missing?.[y], S.wrap]]];
      }),
      ...(c.notes.length ? [[], [[t('Notes', 'Примечания'), S.bold]], ...c.notes.map((n) => [[], [n, S.wrap]])] : []),
      [],
      [[], [t('From KZ Investor Hub, a student project. For information only, not investment advice.', 'KZ Investor Hub, студенческий проект. Только для информации, не является инвестиционной рекомендацией.'), S.wrap]],
    ],
  };
  return new Response(new Uint8Array(workbook([...statements, about])), {
    headers: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
  });
}
