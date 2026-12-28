import { companies } from '../../../lib/companies';
import { excel } from '../../../lib/excel';
export const getStaticPaths = () => companies.map((c) => ({ params: { ticker: c.ticker.toLowerCase() }, props: { ticker: c.ticker } }));
export const GET = ({ props }: { props: { ticker: string } }) => excel('kk', props.ticker);
