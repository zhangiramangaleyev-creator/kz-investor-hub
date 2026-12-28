// The Excel file behind the download button: one sheet per statement, plus the sources and notes.
import { companies } from '../../lib/companies';
import { YEARS, yearName } from '../../lib/statements.mjs';
import { STYLE as S, workbook } from '../../lib/xlsx.mjs';

export function getStaticPaths() {
  return companies.map((c) => ({ params: { ticker: c.ticker.toLowerCase() }, props: { ticker: c.ticker } }));
}

export function GET({ props }: { props: { ticker: string } }) {
  const c = companies.find((x) => x.ticker === props.ticker)!;
  const unit = `${c.currency === 'USD' ? 'US dollars' : 'Kazakhstani tenge'}${({ 1: '', 1000: ', thousands', 1000000: ', millions' } as Record<number, string>)[c.unit]}`;
  const yearEnd = c.yearEnd ?? '31 December';
  const head = (y: number) => (c.yearEnd ? yearName(c, y) : y);
  const statements = [
    ['income', 'Income statement', `Year ended ${yearEnd}`],
    ['balance', 'Balance sheet', `As at ${yearEnd}`],
    ['cashflow', 'Cash flow', `Year ended ${yearEnd}`],
  ].map(([id, name, period]) => ({
    name, widths: [58, ...c.years.map(() => 18)], freeze: 4,
    rows: [
      [[`${c.name} (${c.ticker}): ${name.toLowerCase()}`, S.title]],
      [[`${period}, ${c.companyOnly ? 'company only' : 'consolidated'}. ${unit}, except per share amounts.`]],
      [],
      [['Line', S.head], ...c.years.map((y) => [head(y), S.year])],
      ...c.rows.filter((r: any) => r.statement === id).map((r: any) => r.type === 'heading'
        ? [[r.label, S.bold]]
        : [[r.label, r.type === 'total' ? S.bold : S.plain],
           ...c.years.map((y) => [r.values[y], r.type === 'per_share' ? S.perShare : r.type === 'total' ? S.total : S.amount])]),
    ],
  }));
  const about = {
    name: 'Sources and notes', widths: [16, 90],
    rows: [
      [[`${c.legalName}`, S.title]], [],
      [['Sources', S.bold]],
      ...YEARS.flatMap((y) => {
        const src = (c.sources as any)[y];
        return src ? [[[head(y), S.wrap], [`${src.label}, ${src.publisher}`, S.wrap]], [[], [src.url, S.wrap]]] : [[[head(y), S.wrap], [c.missing?.[y], S.wrap]]];
      }),
      ...(c.notes.length ? [[], [['Notes', S.bold]], ...c.notes.map((n) => [[], [n, S.wrap]])] : []),
      [],
      [[], ['From KZ Investor Hub, a student project. For information only, not investment advice.', S.wrap]],
    ],
  };
  return new Response(new Uint8Array(workbook([...statements, about])), {
    headers: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
  });
}
